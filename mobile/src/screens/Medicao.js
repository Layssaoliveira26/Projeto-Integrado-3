import React, { useMemo, useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  cores,
  fontes,
  gradianteDistribuicaoDownload,
  useKeyboardPadding,
  useKeyboardScroll,
} from "../styles/theme";
import ModalAviso from "../components/ModalAviso";
import ModalFeedback from "../components/ModalFeedback";
import SyncStatusBanner from "../components/SyncStatusBanner";
import useFeedbackAcao from "../hooks/useFeedbackAcao";
import { obterDadosMedicao, registrarMedicao } from "../services/medicaoService";
import {
  ehUnidadeInteira,
  padronizarUnidadeMedida,
} from "../utils/unidadesMedida";

const normalizarUnidade = (unidade) => {
  if (!unidade || typeof unidade !== "string") return "default";
  if (ehUnidadeInteira(unidade)) return "un";
  const canonica = padronizarUnidadeMedida(unidade, "default");
  if (["m", "cm", "mm", "km"].includes(canonica)) return "m";
  if (["m²", "cm²", "mm²", "km²", "ha"].includes(canonica)) return "m²";
  if (["m³", "cm³", "dm³", "L"].includes(canonica)) return "m³";
  if (["kg", "g"].includes(canonica)) return "kg";
  if (canonica === "t") return "t";
  return "default";
};

const UNIT_CONFIG = {
  un: { step: 1, decimals: 0, isInteger: true },
  m: { step: 0.1, decimals: 2, isInteger: false },
  "m²": { step: 0.1, decimals: 2, isInteger: false },
  "m³": { step: 0.1, decimals: 2, isInteger: false },
  kg: { step: 0.01, decimals: 2, isInteger: false },
  t: { step: 0.001, decimals: 3, isInteger: false },
  default: { step: 0.1, decimals: 2, isInteger: false },
};

const contarCasasDecimais = (valor) => {
  if (valor === null || valor === undefined || valor === "") return 0;
  const num = Number(valor);
  if (!Number.isFinite(num)) return 0;
  const texto = num.toFixed(4).replace(/0+$/, "");
  const partes = texto.split(".");
  return partes[1] ? partes[1].length : 0;
};

const getUnitConfig = (unidade, qtdPrevista = 0, qtdAnterior = 0) => {
  const chave = normalizarUnidade(unidade);
  const base = UNIT_CONFIG[chave] ?? UNIT_CONFIG.default;
  if (base.isInteger) return base;
  const casasNecessarias = Math.min(
    4,
    Math.max(
      base.decimals,
      contarCasasDecimais(qtdPrevista),
      contarCasasDecimais(qtdAnterior),
    ),
  );
  if (casasNecessarias === base.decimals) return base;
  return {
    ...base,
    decimals: casasNecessarias,
  };
};

const calcularSaldoMaximoPermitido = (
  quantidadePrevista,
  acumuladoAnterior,
  decimals,
) => {
  if (!quantidadePrevista || quantidadePrevista <= 0) return 999999999;
  const fator = Math.pow(10, decimals);
  const restExato = Number((quantidadePrevista - acumuladoAnterior).toFixed(4));
  if (restExato <= 0) return 0;
  const truncado = Math.floor((restExato + 1e-9) * fator) / fator;
  return Math.max(0, Number(truncado.toFixed(decimals)));
};

const aplicarMascaraQuantidade = (texto, config) => {
  if (!texto) return "";
  let valor = texto.replace(",", ".");
  if (config.isInteger) {
    return valor.replace(/\D/g, "");
  }

  valor = valor.replace(/[^0-9.]/g, "");
  const partes = valor.split(".");
  if (partes.length > 2) {
    valor = `${partes[0]}.${partes.slice(1).join("")}`;
  }

  if (valor.includes(".")) {
    const [inteiro, decimal] = valor.split(".");
    const decimalLimitado = decimal.slice(0, config.decimals);
    return `${inteiro}.${decimalLimitado}`;
  }
  return valor;
};

const formatBRL = (value) =>
  `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatQty = (value, decimals) => {
  if (value === undefined || value === null || isNaN(Number(value))) {
    return decimals === 0 ? "0" : Number(0).toFixed(decimals);
  }
  return Number(value).toFixed(decimals);
};

function MetricCard({ label, value }) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

export default function MedicaoScreen({ navigation, route }) {
  const servicoId = route?.params?.servicoId;
  const cicloId = route?.params?.cicloId;
  const encerradoParam = Boolean(route?.params?.encerrado);
  const [cicloSomenteLeitura, setCicloSomenteLeitura] = useState(false);
  const encerrado = encerradoParam || cicloSomenteLeitura;

  const [servico, setServico] = useState({
    id: "",
    codigo: "—",
    descricao:
      !servicoId || !cicloId
        ? "Serviço ou ciclo não informado."
        : "Carregando serviço...",
    origem: "—",
    unidadeMedida: "un",
    valorUnidade: 0,
    valorTotalContratado: 0,
    quantidadePrevista: 0,
  });
  
  const [medicaoId, setMedicaoId] = useState(null);
  const [acumuladoAnterior, setAcumuladoAnterior] = useState(0);

  const unitConfig = useMemo(
    () =>
      getUnitConfig(
        servico.unidadeMedida,
        servico.quantidadePrevista,
        acumuladoAnterior,
      ),
    [servico.unidadeMedida, servico.quantidadePrevista, acumuladoAnterior]
  );
  const { step, decimals, isInteger } = unitConfig;

  const [quantidade, setQuantidade] = useState(0);
  const [textoQuantidade, setTextoQuantidade] = useState(
    formatQty(0, unitConfig.decimals)
  );
  const [avisoModal, setAvisoModal] = useState({
    visivel: false,
    titulo: "",
    mensagem: "",
  });
  const { feedback, executar } = useFeedbackAcao();

  const exibirAviso = useCallback((titulo, mensagem) => {
    Keyboard.dismiss();
    setAvisoModal({
      visivel: true,
      titulo,
      mensagem,
    });
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      if (!servicoId || !cicloId) {
        setCicloSomenteLeitura(true);
        return;
      }

      try {
        const dados = await obterDadosMedicao(servicoId, cicloId);
        if (!ativo || !dados) return;

        if (
          dados.ciclo?.status === "encerrado" ||
          (dados.ciclo?.obra_status && dados.ciclo.obra_status !== "ativa")
        ) {
          setCicloSomenteLeitura(true);
        }

        let unidadeAtual = "m³";
        const qtdPrevistaCarregada = parseFloat(
          dados.servico?.quantidade_orcada || 0,
        );
        const qtdAnterior = parseFloat(
          dados.acumulado_anterior?.quantidade_acumulada_anterior || 0,
        );

        if (dados.servico) {
          unidadeAtual = padronizarUnidadeMedida(
            dados.servico.unidade_medida || "un",
          );
          setServico({
            id: dados.servico.id,
            codigo: dados.servico.codigo_servico || "—",
            descricao: dados.servico.descricao,
            origem: dados.servico.fonte_origem || dados.servico.origem || "SEINFRA",
            unidadeMedida: unidadeAtual,
            valorUnidade: parseFloat(dados.servico.preco_unitario || 0),
            valorTotalContratado: parseFloat(dados.servico.preco_total || 0),
            quantidadePrevista: qtdPrevistaCarregada,
          });
        }

        const cfg = getUnitConfig(
          unidadeAtual,
          qtdPrevistaCarregada,
          qtdAnterior,
        );
        setAcumuladoAnterior(qtdAnterior);

        if (dados.medicao_atual) {
          setMedicaoId(dados.medicao_atual.id);
          let qtdAtual = parseFloat(
            dados.medicao_atual.quantidade_medida_periodo || 0,
          );
          const maxP = calcularSaldoMaximoPermitido(
            qtdPrevistaCarregada,
            qtdAnterior,
            cfg.decimals,
          );
          if (qtdPrevistaCarregada > 0 && qtdAtual > maxP) {
            qtdAtual = maxP;
          }
          setQuantidade(qtdAtual);
          setTextoQuantidade(formatQty(qtdAtual, cfg.decimals));
        } else {
          setQuantidade(0);
          setTextoQuantidade(formatQty(0, cfg.decimals));
        }
      } catch (error) {
        console.error("Erro ao carregar dados da medição:", error);
        if (ativo) {
          setServico((atual) => ({
            ...atual,
            descricao:
              atual.id
                ? atual.descricao
                : "Não foi possível carregar os dados deste serviço.",
          }));
        }
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [servicoId, cicloId]);

  const maxPermitido = useMemo(
    () =>
      calcularSaldoMaximoPermitido(
        servico.quantidadePrevista,
        acumuladoAnterior,
        decimals,
      ),
    [servico.quantidadePrevista, acumuladoAnterior, decimals],
  );

  const acumuladoAtual = useMemo(
    () => acumuladoAnterior + quantidade,
    [acumuladoAnterior, quantidade],
  );
  const saldo = useMemo(
    () => {
      const rest = servico.quantidadePrevista - acumuladoAtual;
      return Math.max(0, Number(rest.toFixed(decimals)));
    },
    [servico.quantidadePrevista, acumuladoAtual, decimals],
  );
  const valorExecutadoPeriodo = useMemo(
    () => quantidade * servico.valorUnidade,
    [quantidade, servico.valorUnidade],
  );

  const handleChangeTexto = useCallback(
    (novoTexto) => {
      const textoFormatado = aplicarMascaraQuantidade(novoTexto, unitConfig);
      setTextoQuantidade(textoFormatado);

      const valorNumerico = parseFloat(textoFormatado);
      const val = isNaN(valorNumerico) ? 0 : valorNumerico;

      if (servico.quantidadePrevista > 0 && val > maxPermitido) {
        setQuantidade(maxPermitido);
        setTextoQuantidade(formatQty(maxPermitido, decimals));
        exibirAviso(
          "Limite de 100% atingido",
          `A medição não pode ultrapassar 100% da quantidade orçada. O saldo máximo disponível é ${formatQty(maxPermitido, decimals)} ${servico.unidadeMedida}.`
        );
        return;
      }

      setQuantidade(val);
    },
    [unitConfig, servico.quantidadePrevista, maxPermitido, decimals, servico.unidadeMedida, exibirAviso]
  );

  const handleBlur = useCallback(() => {
    let finalQtd = quantidade;
    if (servico.quantidadePrevista > 0 && finalQtd > maxPermitido) {
      finalQtd = maxPermitido;
      setQuantidade(maxPermitido);
    }
    setTextoQuantidade(formatQty(finalQtd, decimals));
  }, [quantidade, decimals, servico.quantidadePrevista, maxPermitido]);

  const handleDecrement = useCallback(() => {
    setQuantidade((current) => {
      const next = Math.max(0, Number((current - step).toFixed(decimals)));
      setTextoQuantidade(formatQty(next, decimals));
      return next;
    });
  }, [step, decimals]);

  const handleIncrement = useCallback(() => {
    setQuantidade((current) => {
      const next = Number((current + step).toFixed(decimals));
      if (servico.quantidadePrevista > 0 && next > maxPermitido) {
        setTextoQuantidade(formatQty(maxPermitido, decimals));
        return maxPermitido;
      }
      setTextoQuantidade(formatQty(next, decimals));
      return next;
    });
  }, [step, decimals, servico.quantidadePrevista, maxPermitido]);

  const handleRegistrar = useCallback(async () => {
    if (!servicoId || !cicloId) {
      exibirAviso("Erro!", "Faltam parâmetros para registrar a medição.");
      return;
    }

    if (
      servico.quantidadePrevista > 0 &&
      Number((quantidade + acumuladoAnterior).toFixed(decimals)) >
        Number(servico.quantidadePrevista.toFixed(decimals))
    ) {
      exibirAviso(
        "Limite excedido",
        `O registro não pode ultrapassar 100% do serviço orçado. O saldo máximo permitido é ${formatQty(maxPermitido, decimals)} ${servico.unidadeMedida}.`
      );
      return;
    }

    await executar(
      "atualizarMedicao",
      () =>
        registrarMedicao({
          id: medicaoId,
          cicloId,
          servicoId,
          quantidadeMedidaPeriodo: quantidade,
        }),
      {
        aoConcluir: (resposta) => {
          if (resposta?.id) setMedicaoId(resposta.id);
          if (resposta?.quantidade_acumulada_anterior !== undefined) {
            setAcumuladoAnterior(
              parseFloat(resposta.quantidade_acumulada_anterior),
            );
          }
          navigation?.goBack?.();
        },
        aoFalhar: (error) => {
          console.error("Erro ao registrar medição:", error);
          exibirAviso(
            "Erro na medição",
            error?.message || "Não foi possível registrar a medição.",
          );
        },
      },
    );
  }, [
    servicoId,
    cicloId,
    medicaoId,
    quantidade,
    acumuladoAnterior,
    servico.quantidadePrevista,
    servico.unidadeMedida,
    maxPermitido,
    decimals,
    navigation,
    exibirAviso,
    executar,
  ]);

  const scrollViewRef = useRef(null);
  const keyboardPadding = useKeyboardPadding(32, 120);
  const { scrollToInput, onScroll } = useKeyboardScroll(scrollViewRef);

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : StatusBar.currentHeight || 0}
      >
        <ScrollView
          ref={scrollViewRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: keyboardPadding },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation?.goBack?.()} hitSlop={8}>
              <Ionicons name="chevron-back" size={28} color={cores.textoEscuro} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Medição</Text>
          </View>

          <SyncStatusBanner compact />

        {!encerrado && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Registre a medida executada do serviço no ciclo atual.
            </Text>
          </View>
        )}

        <View style={styles.servicoCard}>
          <Text style={styles.servicoCodLabel}>
            Cód. {servico.codigo && servico.codigo !== "—" ? servico.codigo : ""}
          </Text>
          <Text style={styles.servicoDescricao}>{servico.descricao}</Text>
          <Text style={styles.servicoRodape}>
            {servico.origem} - Unidade de medida: {servico.unidadeMedida} -
            Valor unidade: {formatBRL(servico.valorUnidade)} - Total:{" "}
            {servico.valorTotalContratado.toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard label="Previsto" value={`${formatQty(servico.quantidadePrevista, decimals)} ${servico.unidadeMedida}`} />
          <MetricCard label="Acumulado" value={`${formatQty(acumuladoAtual, decimals)} ${servico.unidadeMedida}`} />
          <MetricCard label="Saldo" value={`${formatQty(saldo, decimals)} ${servico.unidadeMedida}`} />
          <MetricCard label="Executado" value={formatBRL(valorExecutadoPeriodo)} />
        </View>

        {!encerrado && (
          <>
            <Text style={styles.inputLabel}>Quantidade executada nesse ciclo:</Text>

            <View style={styles.inputRow}>
              <TouchableOpacity
                style={[styles.stepBtn, quantidade <= 0 && styles.stepBtnDisabled]}
                onPress={handleDecrement}
                hitSlop={8}
                disabled={quantidade <= 0}
              >
                <Feather
                  name="minus"
                  size={20}
                  color={quantidade <= 0 ? "#B7C0C8" : cores.azulPetroleo}
                />
              </TouchableOpacity>

              <TextInput
                style={styles.inputValue}
                value={textoQuantidade}
                onChangeText={handleChangeTexto}
                onBlur={handleBlur}
                editable={maxPermitido > 0 || quantidade > 0}
                onFocus={(e) => scrollToInput(e, "end", 48)}
                keyboardType={isInteger ? "number-pad" : "decimal-pad"}
                selectTextOnFocus
                textAlign="center"
              />

              <TouchableOpacity
                style={[
                  styles.stepBtn,
                  servico.quantidadePrevista > 0 &&
                    quantidade >= maxPermitido &&
                    styles.stepBtnDisabled,
                ]}
                onPress={handleIncrement}
                hitSlop={8}
                disabled={
                  servico.quantidadePrevista > 0 && quantidade >= maxPermitido
                }
              >
                <Feather
                  name="plus"
                  size={20}
                  color={
                    servico.quantidadePrevista > 0 &&
                    quantidade >= maxPermitido
                      ? "#B7C0C8"
                      : cores.azulPetroleo
                  }
                />
              </TouchableOpacity>
            </View>

            {servico.quantidadePrevista > 0 && maxPermitido <= 0 ? (
              <Text style={styles.limiteAlertaTexto}>
                Este serviço já atingiu 100% da medição prevista no orçamento.
              </Text>
            ) : servico.quantidadePrevista > 0 ? (
              <Text style={styles.limiteInfoTexto}>
                Disponível para medir: até {formatQty(maxPermitido, decimals)}{" "}
                {servico.unidadeMedida} (100% da meta)
              </Text>
            ) : null}

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  feedback.visible && styles.actionBtnDisabled,
                  ((quantidade <= 0 && !medicaoId) ||
                    (servico.quantidadePrevista > 0 &&
                      quantidade > maxPermitido)) &&
                    styles.actionBtnDisabled,
                ]}
                onPress={handleRegistrar}
                disabled={
                  feedback.visible ||
                  (quantidade <= 0 && !medicaoId) ||
                  (servico.quantidadePrevista > 0 && quantidade > maxPermitido)
                }
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={[cores.ciano, cores.verdeAgua, cores.verdeClaro]}
                  locations={gradianteDistribuicaoDownload}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.gradiente}
                />
                <Text style={styles.actionBtnLabel}>Registrar</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
        </ScrollView>
      </KeyboardAvoidingView>

      <ModalFeedback {...feedback} />
      <ModalAviso
        visible={avisoModal.visivel}
        titulo={avisoModal.titulo}
        mensagem={avisoModal.mensagem}
        onFechar={() =>
          setAvisoModal((atual) => ({ ...atual, visivel: false }))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: cores.fundoCard,
  },
  scrollContent: {
    padding: 24,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 24) + 12 : 24,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: cores.textoEscuro,
    marginLeft: 15,
  },
  banner: {
    backgroundColor: cores.fundoBanner,
    borderRadius: 16,
    padding: 18,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  bannerText: {
    color: cores.azulPetroleo,
    fontSize: 14,
    fontFamily: fontes.media,
    lineHeight: 20,
  },
  servicoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 22,
    marginBottom: 16,
    elevation: 3,
  },
  servicoCodLabel: {
    fontSize: 12,
    fontFamily: fontes.media,
    color: cores.azulPetroleo,
    marginBottom: 4,
  },
  servicoDescricao: {
    fontSize: 18,
    fontWeight: "800",
    color: cores.textoEscuro,
    textTransform: "uppercase",
    lineHeight: 21,
  },
  servicoRodape: {
    fontSize: 12,
    color: cores.azulPetroleo,
    fontFamily: fontes.media,
    marginTop: 10,
    lineHeight: 16,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  metricCard: {
    width: "48%",
    backgroundColor: cores.fundoCardMetric,
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  metricLabel: {
    fontSize: 14,
    fontFamily: fontes.semiNegrito,
    color: cores.textoEscuro,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: "800",
    color: cores.azulPetroleo,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: cores.textoEscuro,
    marginBottom: 12,
    marginLeft: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: cores.fundoBanner,
    borderRadius: 15,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginBottom: 16,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: cores.azulPetroleo,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  inputValue: {
    fontSize: 16,
    fontWeight: "700",
    color: cores.azulPetroleo,
    minWidth: 80,
    paddingVertical: 0,
    textAlign: "center",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 18,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  gradiente: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  actionBtnDisabled: {
    backgroundColor: "#B7C0C8",
  },
  actionBtnLabel: {
    color: "#FFFFFF",
    fontFamily: fontes.semiNegrito,
    fontSize: 15,
    paddingVertical: 14,
    zIndex: 1,
  },
  stepBtnDisabled: {
    borderColor: "#B7C0C8",
    opacity: 0.6,
  },
  limiteAlertaTexto: {
    fontSize: 13,
    fontWeight: "600",
    color: "#B3261E",
    textAlign: "center",
    marginTop: -6,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  limiteInfoTexto: {
    fontSize: 12,
    color: cores.azulPetroleo,
    textAlign: "center",
    marginTop: -6,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
});