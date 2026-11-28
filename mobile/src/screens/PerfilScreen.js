import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ChevronLeft,
  SquarePen,
  Camera,
  SwitchCamera,
  Image as ImageIcon,
  Eye,
  EyeOff,
  WifiOff,
  X,
  Check,
  RotateCcw,
  FlipHorizontal2,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NetInfo from "@react-native-community/netinfo";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

import { useAuth } from "../context/AuthContext";
import ModalConfirmarSenhaPerfil from "../components/ModalConfirmarSenhaPerfil";
import ModalSucessoPerfil from "../components/ModalSucessoPerfil";
import ModalAviso from "../components/ModalAviso";
import { ESTILOS_COMPARTILHADOS_MODAL } from "../components/ModalFeedback";
import {
  cores,
  fontes,
  shadows,
  rem,
  moderateScale,
  useKeyboardPadding,
  useKeyboardScroll,
} from "../styles/theme";

const AVATAR_PADRAO = require("../utils/img/avatar.png");

export default function PerfilScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef(null);
  const keyboardPadding = useKeyboardPadding(moderateScale(36), moderateScale(120));
  const { scrollToInput, onScroll } = useKeyboardScroll(scrollViewRef);
  const { usuario, atualizarDadosUsuario } = useAuth();

  const [modoEdicao, setModoEdicao] = useState(false);
  const [nome, setNome] = useState(usuario?.nome || "");
  const [email, setEmail] = useState(usuario?.email || "");
  const [novaSenha, setNovaSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [fotoSelecionadaUri, setFotoSelecionadaUri] = useState(null);

  const [online, setOnline] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [modalFotoVisivel, setModalFotoVisivel] = useState(false);
  const [modalCameraVisivel, setModalCameraVisivel] = useState(false);
  const [cameraFacing, setCameraFacing] = useState("front");
  const [capturandoFoto, setCapturandoFoto] = useState(false);
  const [fotoCapturadaUri, setFotoCapturadaUri] = useState(null);
  const [espelhandoPreview, setEspelhandoPreview] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const [modalSenhaVisivel, setModalSenhaVisivel] = useState(false);
  const [erroModalSenha, setErroModalSenha] = useState("");
  const [modalSucesso, setModalSucesso] = useState({
    visivel: false,
    titulo: "Sucesso",
    mensagem: "",
  });
  const [modalAviso, setModalAviso] = useState(null);

  const abrirModalAviso = (titulo, mensagem) => {
    setModalAviso({ titulo, mensagem });
  };

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    NetInfo.fetch().then((state) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!modoEdicao && usuario) {
      setNome(usuario.nome || "");
      setEmail(usuario.email || "");
      setNovaSenha("");
      setFotoSelecionadaUri(null);
    }
  }, [usuario, modoEdicao]);

  const avatarSource = fotoSelecionadaUri
    ? { uri: fotoSelecionadaUri }
    : usuario?.foto_local
    ? { uri: usuario.foto_local }
    : usuario?.foto_url
    ? { uri: usuario.foto_url }
    : AVATAR_PADRAO;

  const primeiroNome = (nome || usuario?.nome || "Usuário").trim().split(" ")[0];

  const abrirModalSucesso = (titulo, mensagem) => {
    setModalSucesso({
      visivel: true,
      titulo,
      mensagem,
    });
  };

  const processarImagemEscolhida = async (uri) => {
    try {
      const manipulada = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 512 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      if (modoEdicao) {
        setFotoSelecionadaUri(manipulada.uri);
        return;
      }

      setFotoSelecionadaUri(manipulada.uri);
      setSalvando(true);

      const resultado = await atualizarDadosUsuario({
        nome: (usuario?.nome || nome || "").trim(),
        email: (usuario?.email || "").trim().toLowerCase(),
        fotoLocalUri: manipulada.uri,
      });

      setFotoSelecionadaUri(null);

      if (resultado?.sincronizado) {
        abrirModalSucesso("Sucesso", "Foto de perfil atualizada com sucesso!");
      } else {
        abrirModalSucesso(
          "Salvo offline",
          "Foto salva no dispositivo e enfileirada para sincronização assim que houver internet."
        );
      }
    } catch (error) {
      abrirModalAviso("Erro", error.message || "Não foi possível atualizar a foto de perfil.");
    } finally {
      setSalvando(false);
    }
  };

  const selecionarFoto = async (origem) => {
    setModalFotoVisivel(false);
    try {
      if (origem === "camera") {
        let concedida = Boolean(cameraPermission?.granted);
        if (!concedida) {
          const perm = await requestCameraPermission();
          concedida = Boolean(perm?.granted);
        }
        if (!concedida) {
          abrirModalAviso(
            "Permissão necessária",
            "Autorize o acesso à câmera nas configurações do aparelho para tirar uma foto."
          );
          return;
        }

        if (Platform.OS !== "web") {
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        setFotoCapturadaUri(null);
        setCameraFacing("front");
        setModalCameraVisivel(true);
        return;
      }

      if (Platform.OS !== "web") {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        abrirModalAviso(
          "Permissão necessária",
          "Autorize o acesso à galeria para escolher uma foto."
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        legacy: false,
        defaultTab: "photos",
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        await processarImagemEscolhida(res.assets[0].uri);
      }
    } catch (error) {
      console.error("[PerfilScreen] Erro ao selecionar foto:", error);
      abrirModalAviso("Erro", "Não foi possível selecionar a imagem.");
    }
  };

  const capturarFotoPerfil = async () => {
    if (!cameraRef.current || capturandoFoto) return;
    setCapturandoFoto(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.9,
        base64: false,
      });
      if (!photo?.uri) {
        return;
      }

      // 1. Normaliza orientação EXIF e corrige espelhamento automático da câmera frontal (selfie)
      const acoesIniciais =
        cameraFacing === "front"
          ? [{ flip: ImageManipulator.FlipType.Horizontal }]
          : [];
      const normalizada = await ImageManipulator.manipulateAsync(
        photo.uri,
        acoesIniciais,
        { compress: 0.92, format: ImageManipulator.SaveFormat.JPEG }
      );

      // 2. Recorte central 1:1 para enquadrar como foto de perfil
      let uriFinal = normalizada.uri;
      if (normalizada?.width && normalizada?.height) {
        const lado = Math.min(normalizada.width, normalizada.height);
        const originX = Math.max(0, Math.floor((normalizada.width - lado) / 2));
        const originY = Math.max(0, Math.floor((normalizada.height - lado) / 2));
        const recortada = await ImageManipulator.manipulateAsync(
          normalizada.uri,
          [
            { crop: { originX, originY, width: lado, height: lado } },
            { resize: { width: 512 } },
          ],
          { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG }
        );
        if (recortada?.uri) {
          uriFinal = recortada.uri;
        }
      }

      setFotoCapturadaUri(uriFinal);
    } catch (error) {
      console.error("[PerfilScreen] Erro ao capturar foto de perfil:", error);
      setModalCameraVisivel(false);
      setFotoCapturadaUri(null);
      abrirModalAviso("Erro", "Não foi possível capturar a foto. Tente novamente.");
    } finally {
      setCapturandoFoto(false);
    }
  };

  const espelharFotoCapturada = async () => {
    if (!fotoCapturadaUri || espelhandoPreview) return;
    setEspelhandoPreview(true);
    try {
      const invertida = await ImageManipulator.manipulateAsync(
        fotoCapturadaUri,
        [{ flip: ImageManipulator.FlipType.Horizontal }],
        { compress: 0.88, format: ImageManipulator.SaveFormat.JPEG }
      );
      if (invertida?.uri) {
        setFotoCapturadaUri(invertida.uri);
      }
    } catch (error) {
      console.error("[PerfilScreen] Erro ao espelhar prévia:", error);
    } finally {
      setEspelhandoPreview(false);
    }
  };

  const confirmarFotoCapturada = async () => {
    if (!fotoCapturadaUri) return;
    const uriConfirmada = fotoCapturadaUri;
    setModalCameraVisivel(false);
    setFotoCapturadaUri(null);
    await processarImagemEscolhida(uriConfirmada);
  };

  const iniciarEdicao = () => {
    setModoEdicao(true);
  };

  const validarCamposAntesDeSalvar = () => {
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (!nomeLimpo) {
      abrirModalAviso("Campo obrigatório", "O nome não pode ficar em branco.");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailLimpo)) {
      abrirModalAviso("E-mail inválido", "Informe um endereço de e-mail válido.");
      return false;
    }

    if (novaSenha && novaSenha.length < 8) {
      abrirModalAviso("Senha inválida", "A nova senha deve conter no mínimo 8 caracteres.");
      return false;
    }

    const alterouEmail = emailLimpo !== (usuario?.email || "").trim().toLowerCase();
    const alterouSenha = Boolean(novaSenha && novaSenha.length > 0);

    if ((alterouEmail || alterouSenha) && !online) {
      abrirModalAviso(
        "Sem conexão",
        "Você está offline. Conecte-se à internet para alterar e-mail ou senha."
      );
      return false;
    }

    return true;
  };

  const executarSalvamento = async (senhaAtual = undefined) => {
    try {
      setSalvando(true);
      setErroModalSenha("");

      const resultado = await atualizarDadosUsuario({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        novaSenha: novaSenha || undefined,
        senhaAtual,
        fotoLocalUri: fotoSelecionadaUri || undefined,
      });

      setModalSenhaVisivel(false);
      setModoEdicao(false);
      setNovaSenha("");
      setFotoSelecionadaUri(null);

      if (resultado?.sincronizado) {
        abrirModalSucesso("Sucesso", "Suas informações foram atualizadas!");
      } else {
        abrirModalSucesso(
          "Salvo offline",
          "Alterações salvas no dispositivo e enfileiradas para sincronização assim que houver internet."
        );
      }
    } catch (error) {
      if (modalSenhaVisivel) {
        setErroModalSenha(error.message || "Não foi possível confirmar a alteração.");
      } else {
        abrirModalAviso("Erro", error.message || "Não foi possível atualizar o perfil.");
      }
    } finally {
      setSalvando(false);
    }
  };

  const handleBotaoPrincipal = () => {
    if (!modoEdicao) {
      iniciarEdicao();
      return;
    }

    if (!validarCamposAntesDeSalvar()) return;

    const emailLimpo = email.trim().toLowerCase();
    const alterouEmail = emailLimpo !== (usuario?.email || "").trim().toLowerCase();
    const alterouSenha = Boolean(novaSenha && novaSenha.length > 0);

    if (alterouEmail || alterouSenha) {
      setErroModalSenha("");
      setModalSenhaVisivel(true);
    } else {
      executarSalvamento();
    }
  };

  return (
    <LinearGradient
      colors={[cores.azulPetroleo, cores.azulEsverdeado, cores.ciano]}
      locations={[0, 0.55, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.gradiente}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
        <ScrollView
          ref={scrollViewRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, moderateScale(20)) + moderateScale(12),
              paddingBottom: keyboardPadding,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation?.goBack?.()}
              activeOpacity={0.75}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <ChevronLeft color="#FFFFFF" size={moderateScale(28)} strokeWidth={2.5} />
            </TouchableOpacity>
            <Text style={styles.headerTitulo}>Perfil</Text>
          </View>

          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={() => setModalFotoVisivel(true)}
              activeOpacity={0.85}
            >
              <Image source={avatarSource} style={styles.avatarImagem} />
              <View style={styles.avatarEditBadge}>
                <SquarePen color="#FFFFFF" size={moderateScale(18)} strokeWidth={2.3} />
              </View>
            </TouchableOpacity>

            <Text style={styles.nomeDestaque} numberOfLines={1}>
              {primeiroNome}
            </Text>
          </View>

          <View style={styles.card}>
            {!online && (
              <View style={styles.offlineBanner}>
                <WifiOff size={moderateScale(15)} color={cores.azulPetroleo} />
                <Text style={styles.offlineBannerTexto}>
                  Modo offline: você pode editar nome e foto. E-mail e senha exigem internet.
                </Text>
              </View>
            )}

            <View style={styles.campoGrupo}>
              <Text style={styles.label}>Nome:</Text>
              <TextInput
                style={[styles.input, modoEdicao && styles.inputEditavel]}
                value={nome}
                onChangeText={setNome}
                editable={modoEdicao && !salvando}
                placeholder="Seu nome completo"
                placeholderTextColor={cores.textoSecundario}
                onFocus={(e) => scrollToInput(e, 140)}
              />
            </View>

            <View style={styles.campoGrupo}>
              <Text style={styles.label}>E-mail:</Text>
              <TextInput
                style={[
                  styles.input,
                  modoEdicao && online && styles.inputEditavel,
                  modoEdicao && !online && styles.inputBloqueadoOffline,
                ]}
                value={email}
                onChangeText={setEmail}
                editable={modoEdicao && online && !salvando}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="seuemail@exemplo.com"
                placeholderTextColor={cores.textoSecundario}
                onFocus={(e) => scrollToInput(e, 220)}
              />
            </View>

            <View style={styles.campoGrupo}>
              <Text style={styles.label}>Senha:</Text>
              <View
                style={[
                  styles.senhaInputContainer,
                  modoEdicao && online && styles.inputEditavel,
                  modoEdicao && !online && styles.inputBloqueadoOffline,
                ]}
              >
                <TextInput
                  style={styles.senhaInput}
                  value={modoEdicao ? novaSenha : "••••••••"}
                  onChangeText={setNovaSenha}
                  editable={modoEdicao && online && !salvando}
                  secureTextEntry={modoEdicao ? !mostrarSenha : true}
                  placeholder={
                    modoEdicao
                      ? online
                        ? "Nova senha (mín. 8 caracteres)"
                        : "Indisponível offline"
                      : "••••••••"
                  }
                  placeholderTextColor={cores.textoSecundario}
                  onFocus={(e) => scrollToInput(e, "end", 48)}
                />
                {modoEdicao && online && (
                  <TouchableOpacity
                    onPress={() => setMostrarSenha((prev) => !prev)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    {mostrarSenha ? (
                      <EyeOff size={moderateScale(19)} color={cores.azulPetroleo} />
                    ) : (
                      <Eye size={moderateScale(19)} color={cores.azulPetroleo} />
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={styles.botaoPrincipalWrapper}
              onPress={handleBotaoPrincipal}
              disabled={salvando}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[cores.ciano, cores.verdeAgua, cores.verdeClaro]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.botaoPrincipal}
              >
                {salvando && !modalSenhaVisivel ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Text style={styles.botaoPrincipalTexto}>
                      {modoEdicao ? "Salvar alterações" : "Alterar informações"}
                    </Text>
                    <SquarePen color="#FFFFFF" size={moderateScale(18)} strokeWidth={2.2} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {modoEdicao && (
              <TouchableOpacity
                style={styles.botaoCancelarEdicao}
                onPress={() => setModoEdicao(false)}
                disabled={salvando}
                activeOpacity={0.75}
              >
                <Text style={styles.botaoCancelarEdicaoTexto}>Cancelar</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={modalFotoVisivel}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setModalFotoVisivel(false)}
      >
        <View style={ESTILOS_COMPARTILHADOS_MODAL.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setModalFotoVisivel(false)}
          />
          <View style={ESTILOS_COMPARTILHADOS_MODAL.card}>
            <View style={ESTILOS_COMPARTILHADOS_MODAL.faixaTopo} />
            <View style={styles.modalFotoConteudo}>
              <View style={styles.modalFotoHeader}>
                <Text style={styles.modalFotoTitulo}>Alterar foto de perfil</Text>
                <TouchableOpacity onPress={() => setModalFotoVisivel(false)}>
                  <X size={moderateScale(20)} color="#1E3A5F" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.modalFotoOpcao, { marginBottom: moderateScale(12) }]}
                onPress={() => selecionarFoto("camera")}
                activeOpacity={0.8}
              >
                <View style={styles.modalFotoIcone}>
                  <Camera size={moderateScale(20)} color={cores.azulPetroleo} />
                </View>
                <Text style={styles.modalFotoOpcaoTexto}>Tirar foto com a câmera</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalFotoOpcao}
                onPress={() => selecionarFoto("galeria")}
                activeOpacity={0.8}
              >
                <View style={styles.modalFotoIcone}>
                  <ImageIcon size={moderateScale(20)} color={cores.azulPetroleo} />
                </View>
                <Text style={styles.modalFotoOpcaoTexto}>Escolher da galeria</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={modalCameraVisivel}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {
          if (!capturandoFoto) {
            setFotoCapturadaUri(null);
            setModalCameraVisivel(false);
          }
        }}
      >
        <View
          style={[
            styles.cameraModalContainer,
            {
              paddingTop: Math.max(insets.top, moderateScale(20)) + moderateScale(8),
              paddingBottom: Math.max(insets.bottom, moderateScale(20)) + moderateScale(12),
            },
          ]}
        >
          {fotoCapturadaUri ? (
            <>
              <View style={styles.cameraHeaderBar}>
                <TouchableOpacity
                  style={styles.cameraHeaderBtn}
                  onPress={() => {
                    setFotoCapturadaUri(null);
                    setModalCameraVisivel(false);
                  }}
                  accessibilityLabel="Cancelar foto"
                >
                  <X color={cores.azulEscuro} size={moderateScale(24)} />
                </TouchableOpacity>

                <Text style={styles.cameraHeaderTitulo}>Confirmar foto</Text>

                <TouchableOpacity
                  style={styles.cameraHeaderBtn}
                  onPress={espelharFotoCapturada}
                  disabled={espelhandoPreview}
                  accessibilityLabel="Inverter orientação horizontal"
                >
                  {espelhandoPreview ? (
                    <ActivityIndicator color={cores.azulPetroleo} size="small" />
                  ) : (
                    <FlipHorizontal2 color={cores.azulEscuro} size={moderateScale(22)} />
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.previewCenter}>
                <View style={styles.previewAvatarFrame}>
                  <Image
                    source={{ uri: fotoCapturadaUri }}
                    style={styles.previewAvatarImagem}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.previewSubtitulo}>
                  Assim ficará sua foto de perfil
                </Text>
              </View>

              <View style={styles.previewBottomBar}>
                <TouchableOpacity
                  style={styles.previewBtnSecundario}
                  onPress={() => setFotoCapturadaUri(null)}
                  activeOpacity={0.8}
                  accessibilityLabel="Tirar outra foto"
                >
                  <RotateCcw color={cores.azulEscuro} size={moderateScale(18)} />
                  <Text style={styles.previewBtnSecundarioTexto}>Tirar outra</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.previewBtnPrimario}
                  onPress={confirmarFotoCapturada}
                  activeOpacity={0.85}
                  accessibilityLabel="Usar esta foto como foto de perfil"
                >
                  <Check color="#FFFFFF" size={moderateScale(19)} strokeWidth={2.6} />
                  <Text style={styles.previewBtnPrimarioTexto}>Usar foto</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={styles.cameraHeaderBar}>
                <TouchableOpacity
                  style={styles.cameraHeaderBtn}
                  onPress={() => {
                    if (!capturandoFoto) {
                      setFotoCapturadaUri(null);
                      setModalCameraVisivel(false);
                    }
                  }}
                  accessibilityLabel="Fechar câmera"
                >
                  <X color={cores.azulEscuro} size={moderateScale(24)} />
                </TouchableOpacity>

                <Text style={styles.cameraHeaderTitulo}>Foto de perfil</Text>

                <TouchableOpacity
                  style={styles.cameraHeaderBtn}
                  onPress={() =>
                    setCameraFacing((prev) => (prev === "front" ? "back" : "front"))
                  }
                  accessibilityLabel="Alternar câmera"
                >
                  <SwitchCamera color={cores.azulEscuro} size={moderateScale(22)} />
                </TouchableOpacity>
              </View>

              <View style={styles.cameraCardWrapper}>
                <View style={styles.cameraCard}>
                  <View style={styles.fullCamera}>
                    <CameraView
                      ref={cameraRef}
                      style={styles.fullCamera}
                      facing={cameraFacing}
                    />
                    <View style={styles.cameraGuideOverlay} pointerEvents="none">
                      <View style={styles.cameraGuideCircle} />
                      <Text style={styles.cameraGuideText}>
                        Centralize seu rosto
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.cameraControlsBar}>
                <TouchableOpacity
                  style={styles.cameraCaptureBtn}
                  onPress={capturarFotoPerfil}
                  disabled={capturandoFoto}
                  activeOpacity={0.85}
                  accessibilityLabel="Tirar foto"
                >
                  {capturandoFoto ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Camera color="#FFFFFF" size={moderateScale(28)} />
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </Modal>

      <ModalConfirmarSenhaPerfil
        visivel={modalSenhaVisivel}
        carregando={salvando}
        erroExterno={erroModalSenha}
        onConfirmar={(senhaAtual) => executarSalvamento(senhaAtual)}
        onCancelar={() => {
          if (!salvando) setModalSenhaVisivel(false);
        }}
      />

      <ModalSucessoPerfil
        visivel={modalSucesso.visivel}
        titulo={modalSucesso.titulo}
        mensagem={modalSucesso.mensagem}
        onFechar={() =>
          setModalSucesso((prev) => ({ ...prev, visivel: false }))
        }
      />

      <ModalAviso
        visible={Boolean(modalAviso)}
        titulo={modalAviso?.titulo}
        mensagem={modalAviso?.mensagem}
        onFechar={() => setModalAviso(null)}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradiente: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: moderateScale(22),
    paddingBottom: moderateScale(36),
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: moderateScale(20),
  },
  backButton: {
    marginRight: moderateScale(8),
    marginLeft: -moderateScale(4),
  },
  headerTitulo: {
    fontFamily: fontes.negrito,
    fontSize: rem(1.35),
    color: "#FFFFFF",
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: moderateScale(22),
  },
  avatarContainer: {
    position: "relative",
    width: moderateScale(116),
    height: moderateScale(116),
    marginBottom: moderateScale(10),
  },
  avatarImagem: {
    width: "100%",
    height: "100%",
    borderRadius: moderateScale(58),
    backgroundColor: "#F6D5D5",
  },
  avatarEditBadge: {
    position: "absolute",
    bottom: moderateScale(2),
    right: moderateScale(2),
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(10),
    backgroundColor: "rgba(13, 101, 121, 0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  nomeDestaque: {
    fontFamily: fontes.negrito,
    fontSize: rem(1.35),
    color: "#FFFFFF",
  },
  card: {
    backgroundColor: cores.fundoCard,
    borderRadius: moderateScale(28),
    paddingHorizontal: moderateScale(22),
    paddingVertical: moderateScale(26),
    ...shadows.padrao,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(8),
    backgroundColor: cores.fundoBanner,
    borderRadius: moderateScale(12),
    paddingHorizontal: moderateScale(12),
    paddingVertical: moderateScale(10),
    marginBottom: moderateScale(16),
  },
  offlineBannerTexto: {
    flex: 1,
    fontFamily: fontes.media,
    fontSize: rem(0.75),
    color: cores.azulPetroleo,
    lineHeight: moderateScale(16),
  },
  campoGrupo: {
    marginBottom: moderateScale(16),
  },
  label: {
    fontFamily: fontes.negrito,
    fontSize: rem(0.88),
    color: cores.titulo,
    marginBottom: moderateScale(6),
  },
  input: {
    height: moderateScale(46),
    backgroundColor: cores.fundoInput,
    borderRadius: moderateScale(12),
    paddingHorizontal: moderateScale(14),
    fontFamily: fontes.semiNegrito,
    fontSize: rem(0.88),
    color: cores.rotulo,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  inputEditavel: {
    backgroundColor: "#E4F6F1",
    borderColor: cores.verdeAgua,
  },
  inputBloqueadoOffline: {
    opacity: 0.65,
  },
  senhaInputContainer: {
    height: moderateScale(46),
    backgroundColor: cores.fundoInput,
    borderRadius: moderateScale(12),
    paddingHorizontal: moderateScale(14),
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  senhaInput: {
    flex: 1,
    fontFamily: fontes.semiNegrito,
    fontSize: rem(0.88),
    color: cores.rotulo,
    paddingVertical: 0,
    marginRight: moderateScale(8),
  },
  botaoPrincipalWrapper: {
    marginTop: moderateScale(10),
  },
  botaoPrincipal: {
    height: moderateScale(48),
    borderRadius: moderateScale(14),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: moderateScale(8),
  },
  botaoPrincipalTexto: {
    fontFamily: fontes.negrito,
    fontSize: rem(0.95),
    color: "#FFFFFF",
  },
  botaoCancelarEdicao: {
    marginTop: moderateScale(10),
    height: moderateScale(40),
    borderRadius: moderateScale(12),
    justifyContent: "center",
    alignItems: "center",
  },
  botaoCancelarEdicaoTexto: {
    fontFamily: fontes.semiNegrito,
    fontSize: rem(0.85),
    color: cores.textoSecundario,
  },
  modalFotoConteudo: {
    paddingVertical: moderateScale(22),
    paddingHorizontal: moderateScale(20),
  },
  modalFotoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: moderateScale(18),
  },
  modalFotoTitulo: {
    fontFamily: fontes.negrito,
    fontSize: moderateScale(18),
    color: "#1E3A5F",
  },
  modalFotoOpcao: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: moderateScale(12),
    paddingHorizontal: moderateScale(12),
    borderRadius: moderateScale(12),
    backgroundColor: "#FFFFFF",
    gap: moderateScale(12),
  },
  modalFotoIcone: {
    width: moderateScale(38),
    height: moderateScale(38),
    borderRadius: moderateScale(19),
    backgroundColor: cores.fundoBanner,
    justifyContent: "center",
    alignItems: "center",
  },
  modalFotoOpcaoTexto: {
    fontFamily: fontes.semiNegrito,
    fontSize: rem(0.88),
    color: cores.titulo,
  },
  cameraModalContainer: {
    flex: 1,
    backgroundColor: cores.fundoTela,
  },
  cameraHeaderBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: moderateScale(20),
    paddingBottom: moderateScale(12),
  },
  cameraHeaderBtn: {
    width: moderateScale(42),
    height: moderateScale(42),
    borderRadius: moderateScale(21),
    backgroundColor: cores.fundoBanner,
    justifyContent: "center",
    alignItems: "center",
  },
  cameraHeaderTitulo: {
    fontFamily: fontes.negrito,
    fontSize: rem(1.1),
    color: cores.azulEscuro,
  },
  cameraCardWrapper: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: moderateScale(20),
    paddingVertical: moderateScale(8),
  },
  cameraCard: {
    flex: 1,
    width: "100%",
    minHeight: moderateScale(300),
    maxHeight: moderateScale(520),
    borderRadius: moderateScale(20),
    position: "relative",
    backgroundColor: "#000000",
  },
  fullCamera: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderRadius: moderateScale(20),
    overflow: "hidden",
  },
  cameraGuideOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  cameraGuideCircle: {
    width: moderateScale(240),
    height: moderateScale(240),
    borderRadius: moderateScale(120),
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.8)",
    backgroundColor: "transparent",
  },
  cameraGuideText: {
    marginTop: moderateScale(14),
    fontFamily: fontes.media,
    fontSize: rem(0.84),
    color: "#FFFFFF",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    paddingHorizontal: moderateScale(14),
    paddingVertical: moderateScale(6),
    borderRadius: moderateScale(16),
    overflow: "hidden",
  },
  cameraControlsBar: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: moderateScale(16),
    paddingBottom: moderateScale(8),
  },
  cameraCaptureBtn: {
    width: moderateScale(68),
    height: moderateScale(68),
    borderRadius: moderateScale(34),
    backgroundColor: cores.azulPetroleo,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: cores.verdeAgua,
    ...shadows.padrao,
  },
  previewCenter: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: moderateScale(24),
  },
  previewAvatarFrame: {
    width: moderateScale(250),
    height: moderateScale(250),
    borderRadius: moderateScale(125),
    overflow: "hidden",
    borderWidth: 3,
    borderColor: cores.verdeAgua,
    backgroundColor: "#E2E8F0",
    ...shadows.padrao,
  },
  previewAvatarImagem: {
    width: "100%",
    height: "100%",
  },
  previewSubtitulo: {
    marginTop: moderateScale(18),
    fontFamily: fontes.media,
    fontSize: rem(0.9),
    color: cores.azulEscuro,
    textAlign: "center",
  },
  previewBottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(20),
    paddingTop: moderateScale(12),
    gap: moderateScale(12),
  },
  previewBtnSecundario: {
    flex: 1,
    height: moderateScale(50),
    borderRadius: moderateScale(14),
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: moderateScale(8),
  },
  previewBtnSecundarioTexto: {
    fontFamily: fontes.semiNegrito,
    fontSize: rem(0.92),
    color: cores.azulEscuro,
  },
  previewBtnPrimario: {
    flex: 1,
    height: moderateScale(50),
    borderRadius: moderateScale(14),
    backgroundColor: cores.azulPetroleo,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: moderateScale(8),
  },
  previewBtnPrimarioTexto: {
    fontFamily: fontes.negrito,
    fontSize: rem(0.92),
    color: "#FFFFFF",
  },
});