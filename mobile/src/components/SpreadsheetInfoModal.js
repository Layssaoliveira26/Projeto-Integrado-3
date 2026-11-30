import React, { useEffect, useId, useRef } from "react";
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
import { Info } from "lucide-react-native";

import {
  fontes,
  gradienteCores,
  gradienteDistribuicaoCompleta,
  moderateScale,
} from "../styles/theme";

export default function SpreadsheetInfoModal({ visible, onClose }) {
  const opacidade = useRef(new Animated.Value(0)).current;
  const escala = useRef(new Animated.Value(0.94)).current;
  const gradienteId = `spreadsheetInfo${useId().replace(/:/g, "")}`;

  useEffect(() => {
    if (!visible) return undefined;

    opacidade.setValue(0);
    escala.setValue(0.94);
    const animacao = Animated.parallel([
      Animated.timing(opacidade, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(escala, {
        toValue: 1,
        speed: 20,
        bounciness: 3,
        useNativeDriver: true,
      }),
    ]);
    animacao.start();

    return () => animacao.stop();
  }, [escala, opacidade, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Fechar informações da planilha"
        />
        <Animated.View
          accessibilityViewIsModal
          importantForAccessibility="yes"
          accessibilityRole="summary"
          accessibilityLabel="Planilha Metria"
          style={[
            styles.card,
            { opacity: opacidade, transform: [{ scale: escala }] },
          ]}
        >
          <View style={styles.faixaTopo} />
          <ScrollView
            style={styles.conteudoRolavel}
            contentContainerStyle={styles.conteudo}
            showsVerticalScrollIndicator={false}
          >
            <View
              accessible
              accessibilityLabel="Informação"
              style={styles.iconeInfo}
            >
              <Info
                color={`url(#${gradienteId})`}
                size={moderateScale(54)}
                strokeWidth={2.2}
              >
                <Defs>
                  <LinearGradient
                    id={gradienteId}
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    {gradienteCores.map((cor, indice) => (
                      <Stop
                        key={`${cor}-${indice}`}
                        offset={`${gradienteDistribuicaoCompleta[indice] * 100}%`}
                        stopColor={cor}
                      />
                    ))}
                  </LinearGradient>
                </Defs>
              </Info>
            </View>

            <Text
              style={styles.titulo}
              accessibilityRole="header"
              accessibilityLabel="Planilha Metria"
            >
              Planilha Metria
            </Text>
            <Text style={styles.mensagem}>
              Para realizar o mapeamento automático dos dados orçamentários da
              obra, é necessário o uso de nosso modelo padrão de planilha.{"\n"}
              <Text style={styles.mensagemNegrito}>
                Baixe o modelo, preencha os dados e importe a planilha para
                mapear.
              </Text>
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.botaoCerto,
                pressed && styles.botaoCertoPressionado,
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Certo"
            >
              <Text style={styles.textoBotao}>Certo</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: moderateScale(20),
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  card: {
    width: "100%",
    maxWidth: moderateScale(360),
    maxHeight: "90%",
    borderRadius: moderateScale(22),
    overflow: "hidden",
    backgroundColor: "#F5F3EF",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  faixaTopo: {
    height: moderateScale(9),
    backgroundColor: "#81EF99",
  },
  conteudo: {
    alignItems: "center",
    paddingHorizontal: moderateScale(24),
    paddingTop: moderateScale(24),
    paddingBottom: moderateScale(26),
  },
  conteudoRolavel: {
    flexShrink: 1,
  },
  iconeInfo: {
    marginBottom: moderateScale(10),
  },
  titulo: {
    marginBottom: moderateScale(8),
    color: "#1E3A5F",
    fontFamily: fontes.negrito,
    fontSize: moderateScale(23),
    textAlign: "center",
  },
  mensagem: {
    color: "#0E5F73",
    fontFamily: fontes.regular,
    fontSize: moderateScale(14),
    lineHeight: moderateScale(21),
    textAlign: "center",
  },
  mensagemNegrito: {
    fontFamily: fontes.semiNegrito,
  },
  botaoCerto: {
    width: "100%",
    minHeight: moderateScale(52),
    marginTop: moderateScale(24),
    alignItems: "center",
    justifyContent: "center",
    borderRadius: moderateScale(12),
    backgroundColor: "#0E6377",
  },
  textoBotao: {
    color: "#FFFFFF",
    fontFamily: fontes.semiNegrito,
    fontSize: moderateScale(16),
  },
  botaoCertoPressionado: {
    opacity: 0.85,
  },
});
