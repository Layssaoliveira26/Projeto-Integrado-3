import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { CameraView } from "expo-camera";
import {
  ChevronLeft,
  Camera,
  SwitchCamera,
  FlipHorizontal2,
} from "lucide-react-native";
import { cores, fontes, rem, moderateScale } from "../styles/theme";

export default function CameraCaptura({
  titulo = "Capturar foto",
  subtitulo = "",
  onVoltar,
  cameraRef,
  facing = "back",
  onAlternarCamera,
  fotoCapturadaUri = null,
  capturando = false,
  confirmando = false,
  onCapturar,
  onTentarNovamente,
  onConfirmar,
  onEspelhar,
  espelhando = false,
  textoBotaoPrimario = "Registrar",
  textoBotaoSecundario = "Tentar novamente",
  mostrarGrade = false,
  overlayFoto = null,
  cardStyle,
  containerStyle,
  desabilitarAcoes = false,
}) {
  const temFoto = Boolean(fotoCapturadaUri);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={onVoltar}
          activeOpacity={0.7}
          accessibilityLabel="Voltar"
        >
          <ChevronLeft color={cores.azulEscuro} size={moderateScale(28)} />
          <View style={styles.headerTextos}>
            <Text style={styles.headerTitle}>{titulo}</Text>
            {Boolean(subtitulo) && (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {subtitulo}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {!temFoto && onAlternarCamera ? (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={onAlternarCamera}
            activeOpacity={0.75}
            accessibilityLabel="Alternar câmera"
          >
            <SwitchCamera color={cores.azulEscuro} size={moderateScale(22)} />
          </TouchableOpacity>
        ) : temFoto && onEspelhar ? (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={onEspelhar}
            disabled={espelhando}
            activeOpacity={0.75}
            accessibilityLabel="Inverter orientação horizontal"
          >
            {espelhando ? (
              <ActivityIndicator color={cores.azulPetroleo} size="small" />
            ) : (
              <FlipHorizontal2 color={cores.azulEscuro} size={moderateScale(22)} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.cameraCard,
            cardStyle,
            temFoto && styles.cameraCardCaptured,
          ]}
        >
          {temFoto ? (
            <View style={styles.photoWrapper}>
              <Image
                source={{ uri: fotoCapturadaUri }}
                style={styles.fullImage}
                resizeMode="cover"
              />
              {overlayFoto}
            </View>
          ) : (
            <View style={styles.fullCamera}>
              <CameraView
                ref={cameraRef}
                style={styles.fullCamera}
                facing={facing}
              />
              {mostrarGrade && (
                <View style={styles.gridOverlay} pointerEvents="none">
                  <View style={styles.gridRow}>
                    <View style={styles.gridCell} />
                    <View style={[styles.gridCell, styles.gridBorderLeftRight]} />
                    <View style={styles.gridCell} />
                  </View>
                  <View style={[styles.gridRow, styles.gridBorderTopBottom]}>
                    <View style={styles.gridCell} />
                    <View style={[styles.gridCell, styles.gridBorderLeftRight]} />
                    <View style={styles.gridCell} />
                  </View>
                  <View style={styles.gridRow}>
                    <View style={styles.gridCell} />
                    <View style={[styles.gridCell, styles.gridBorderLeftRight]} />
                    <View style={styles.gridCell} />
                  </View>
                </View>
              )}
            </View>
          )}

          <TouchableOpacity
            style={styles.floatingCameraButton}
            onPress={temFoto ? undefined : onCapturar}
            activeOpacity={temFoto ? 1 : 0.8}
            disabled={capturando || temFoto}
            accessibilityLabel="Capturar foto"
          >
            {capturando ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Camera color="#FFFFFF" size={moderateScale(28)} />
            )}
          </TouchableOpacity>
        </View>

        {temFoto && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={onTentarNovamente}
              activeOpacity={0.8}
              disabled={desabilitarAcoes || confirmando || espelhando}
            >
              <Text style={styles.secondaryButtonText}>
                {textoBotaoSecundario}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onConfirmar}
              activeOpacity={0.8}
              disabled={desabilitarAcoes || confirmando || espelhando}
            >
              {confirmando ? (
                <ActivityIndicator color={cores.azulEscuro} size="small" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {textoBotaoPrimario}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: cores.fundoTela,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(16),
    paddingTop: moderateScale(10),
    paddingBottom: moderateScale(10),
  },
  headerButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(8),
  },
  headerTextos: {
    flex: 1,
    marginRight: moderateScale(12),
  },
  headerTitle: {
    color: cores.azulEscuro,
    fontSize: rem(1.2),
    fontFamily: fontes.negrito,
  },
  headerSubtitle: {
    color: cores.textoSecundario,
    fontSize: rem(0.8),
    fontFamily: fontes.regular,
    marginTop: moderateScale(2),
  },
  headerActionBtn: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(20),
    backgroundColor: cores.fundoBanner,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: moderateScale(20),
    paddingTop: moderateScale(10),
    paddingBottom: moderateScale(20),
  },
  cameraCard: {
    flex: 1,
    width: "100%",
    minHeight: moderateScale(300),
    maxHeight: moderateScale(520),
    borderRadius: moderateScale(20),
    position: "relative",
    backgroundColor: "#000000",
    marginBottom: moderateScale(28),
  },
  cameraCardCaptured: {
    borderWidth: 2,
    borderColor: cores.verdeAgua,
  },
  fullCamera: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderRadius: moderateScale(20),
    overflow: "hidden",
  },
  photoWrapper: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderRadius: moderateScale(18),
    overflow: "hidden",
    position: "relative",
  },
  fullImage: {
    width: "100%",
    height: "100%",
  },
  gridOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gridRow: {
    flex: 1,
    flexDirection: "row",
  },
  gridCell: {
    flex: 1,
  },
  gridBorderLeftRight: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "rgba(0, 229, 188, 0.4)",
  },
  gridBorderTopBottom: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(0, 229, 188, 0.4)",
  },
  floatingCameraButton: {
    position: "absolute",
    bottom: moderateScale(-26),
    alignSelf: "center",
    width: moderateScale(60),
    height: moderateScale(60),
    borderRadius: moderateScale(30),
    backgroundColor: cores.verdeAgua,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    zIndex: 10,
  },
  actionsContainer: {
    marginTop: moderateScale(10),
    gap: moderateScale(12),
  },
  primaryButton: {
    width: "100%",
    height: moderateScale(48),
    borderRadius: moderateScale(14),
    backgroundColor: cores.verdeAgua,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonText: {
    color: cores.azulEscuro,
    fontSize: rem(0.95),
    fontFamily: fontes.negrito,
  },
  secondaryButton: {
    width: "100%",
    height: moderateScale(48),
    borderRadius: moderateScale(14),
    backgroundColor: cores.fundoCard,
    borderWidth: 1,
    borderColor: cores.borda,
    justifyContent: "center",
    alignItems: "center",
  },
  secondaryButtonText: {
    color: cores.azulPetroleo,
    fontSize: rem(0.95),
    fontFamily: fontes.semiNegrito,
  },
});
