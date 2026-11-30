import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

const LOGO_METRIA = require("../../assets/metria-logo.png");

export default function Logo({
  tamanho = 105,
  style,
  flutuar = false,
  accessibilityLabel = "Logo do Metria",
}) {
  const deslocamentoVertical = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!flutuar) return undefined;

    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(deslocamentoVertical, {
          toValue: -6,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(deslocamentoVertical, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    animacao.start();

    return () => animacao.stop();
  }, [deslocamentoVertical, flutuar]);

  return (
    <Animated.Image
      source={LOGO_METRIA}
      resizeMode="contain"
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.logo,
        { width: tamanho, height: tamanho },
        style,
        { transform: [{ translateY: deslocamentoVertical }] },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    marginBottom: 20,
  },
});
