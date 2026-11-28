import React from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";

import {
  cores,
  bordas,
  fontes,
  shadows,
  gardianteDistribuicaoHeader,
  rem,
  moderateScale,
} from "../styles/theme";

const AVATAR_PADRAO = require("../utils/img/avatar.png");
const LOGO_METRIA = require("../../assets/metria-logo.png");

export default function HomeHeader({ onLogout, onPressPerfil }) {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();

  const avatarSource = usuario?.foto_local
    ? { uri: usuario.foto_local }
    : usuario?.foto_url
    ? { uri: usuario.foto_url }
    : AVATAR_PADRAO;

  return (
    <LinearGradient
      colors={[cores.azulPetroleo, cores.azulEsverdeado]}
      locations={gardianteDistribuicaoHeader}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, moderateScale(14)) + moderateScale(10) },
      ]}
    >
      <View style={styles.marca}>
        <View style={styles.logoBadge}>
          <Image
            source={LOGO_METRIA}
            style={styles.logoIcone}
            resizeMode="contain"
            accessibilityLabel="Logo do Metria"
          />
        </View>
        <Text style={styles.logo}>Metria</Text>
      </View>

      <View style={styles.areaAcoes}>
        {onLogout ? (
          <TouchableOpacity
            style={styles.botaoLogout}
            onPress={onLogout}
            activeOpacity={0.8}
            accessibilityLabel="Sair da conta"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name="log-out-outline"
              size={moderateScale(26)}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={onPressPerfil}
          activeOpacity={0.8}
          accessibilityLabel="Acessar perfil"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Image source={avatarSource} style={styles.avatar} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: moderateScale(20),
    paddingBottom: moderateScale(16),
    borderBottomLeftRadius: moderateScale(bordas.header),
    borderBottomRightRadius: moderateScale(bordas.header),
    ...shadows.padrao,
  },
  marca: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoBadge: {
    width: moderateScale(30),
    height: moderateScale(30),
    borderRadius: moderateScale(9),
    backgroundColor: cores.fundoTela,
    alignItems: "center",
    justifyContent: "center",
    marginRight: moderateScale(10),
    padding: moderateScale(3),
  },
  logoIcone: {
    width: "100%",
    height: "100%",
  },
  logo: {
    fontFamily: fontes.semiNegrito,
    fontSize: rem(1.2),
    color: "#FFFFFF",
    paddingTop: moderateScale(3),
  },
  areaAcoes: {
    flexDirection: "row",
    alignItems: "center",
  },
  botaoLogout: {
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(16),
    alignItems: "center",
    justifyContent: "center",
    marginRight: moderateScale(8),
  },
  avatar: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: moderateScale(17),
  },
});
