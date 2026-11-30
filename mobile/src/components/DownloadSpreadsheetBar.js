import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Download, Info } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";

import {
  cores,
  fontes,
  gradianteDistribuicaoDownload,
  moderateScale,
  rem,
} from "../styles/theme";
import ModalAviso from "./ModalAviso";
import ModalFeedback from "./ModalFeedback";
import SpreadsheetInfoModal from "./SpreadsheetInfoModal";
import useFeedbackAcao from "../hooks/useFeedbackAcao";
import { baixarModeloPlanilha } from "../services/api";

export default function DownloadSpreadsheetBar({ compact = false }) {
  const { feedback, executar } = useFeedbackAcao();
  const [avisoErro, setAvisoErro] = useState(false);
  const [infoVisivel, setInfoVisivel] = useState(false);

  const handleDownload = async () => {
    if (feedback.visible) return;
    await executar(
      "downloadModeloPlanilha",
      () => baixarModeloPlanilha({ mostrarAlertas: false }),
      {
        aoFalhar: (erro) => {
          if (erro?.code === "DOWNLOAD_CANCELADO") return;
          setAvisoErro(true);
        },
      },
    );
  };

  return (
    <>
      <View style={[styles.linha, compact && styles.linhaCompacta]}>
        <View
          style={[
            styles.sombraDownload,
            compact && styles.sombraDownloadCompacta,
          ]}
        >
          <Pressable
            style={({ pressed }) => [
              styles.botaoDownload,
              compact && styles.botaoDownloadCompacto,
              Platform.OS === "web" && { cursor: "pointer" },
              pressed && styles.botaoPressionado,
            ]}
            onPress={handleDownload}
            disabled={feedback.visible}
            accessibilityRole="button"
            accessibilityLabel="Baixar planilha"
            accessibilityState={{ disabled: feedback.visible }}
          >
            <LinearGradient
              colors={[cores.ciano, cores.verdeAgua, cores.verdeClaro]}
              locations={gradianteDistribuicaoDownload}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.gradiente}
            >
              <Text
                style={[
                  styles.textoDownload,
                  compact && styles.textoDownloadCompacto,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                Baixar planilha
              </Text>
              {feedback.visible && feedback.estado === "loading" ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Download
                  size={moderateScale(compact ? 18 : 26)}
                  color="#FFFFFF"
                  strokeWidth={2.6}
                />
              )}
            </LinearGradient>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.botaoInfo,
            compact && styles.botaoInfoCompacto,
            pressed && styles.botaoInfoPressionado,
          ]}
          onPress={() => setInfoVisivel(true)}
          accessibilityRole="button"
          accessibilityLabel="Informações sobre a planilha Metria"
        >
          <Info
            size={moderateScale(compact ? 20 : 25)}
            color={cores.textoSecundario}
            strokeWidth={2.5}
          />
        </Pressable>
      </View>

      <SpreadsheetInfoModal
        visible={infoVisivel}
        onClose={() => setInfoVisivel(false)}
      />
      <ModalFeedback {...feedback} />
      <ModalAviso
        visible={avisoErro}
        titulo="Erro no download"
        mensagem="Não foi possível concluir o download do modelo no momento. Tente novamente."
        onFechar={() => setAvisoErro(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginHorizontal: moderateScale(20),
    marginTop: moderateScale(22),
    marginBottom: moderateScale(8),
    gap: moderateScale(10),
  },
  linhaCompacta: {
    marginHorizontal: 0,
    marginTop: 0,
    marginBottom: 0,
    gap: moderateScale(8),
  },
  sombraDownload: {
    width: moderateScale(190),
    height: moderateScale(54),
    borderRadius: moderateScale(13),
    shadowColor: "#1FD6C0",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 6,
    elevation: 4,
  },
  sombraDownloadCompacta: {
    width: moderateScale(144),
    height: moderateScale(40),
    borderRadius: moderateScale(10),
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  botaoDownload: {
    width: "100%",
    height: "100%",
    borderRadius: moderateScale(13),
    overflow: "hidden",
  },
  botaoDownloadCompacto: {
    borderRadius: moderateScale(10),
  },
  gradiente: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(18),
  },
  textoDownload: {
    flex: 1,
    marginRight: moderateScale(8),
    color: "#FFFFFF",
    fontFamily: fontes.semiNegrito,
    fontSize: rem(0.9),
    marginLeft: moderateScale(6),
  },
  textoDownloadCompacto: {
    marginLeft: 0,
    marginRight: moderateScale(4),
    fontSize: rem(0.75),
  },
  botaoInfo: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  botaoInfoCompacto: {
    alignItems: "flex-start",
  },
  botaoInfoPressionado: {
    opacity: 0.7,
  },
  botaoPressionado: {
    opacity: 0.88,
  },
});
