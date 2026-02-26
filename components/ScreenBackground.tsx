import React from "react";
import { View, Image, StyleSheet } from "react-native";
import { useTheme } from "@/hooks/useTheme";

const bgImage = require("@/assets/images/bg-landscape.png");

export function ScreenBackground({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Image source={bgImage} style={styles.bgImage} resizeMode="cover" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.06,
  },
});
