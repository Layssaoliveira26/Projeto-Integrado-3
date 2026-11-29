import React from "react";
import { Image, StyleSheet } from "react-native";

const LOGO_METRIA = require("../../assets/metria-logo.png");

export default function Logo({
  tamanho = 105,
  style,
  accessibilityLabel = "Logo do Metria",
}) {
  return (
    <Image
      source={LOGO_METRIA}
      resizeMode="contain"
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.logo,
        { width: tamanho, height: tamanho },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    marginBottom: 20,
  },
});
