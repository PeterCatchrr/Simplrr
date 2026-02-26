import React from "react";
import { View, Image, StyleSheet } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";

const BG_IMAGES: Record<string, any> = {
  snow: require("@/assets/images/bg-snow.jpg"),
  forest: require("@/assets/images/bg-forest.jpg"),
  mountain: require("@/assets/images/bg-mountain.jpg"),
  aerial: require("@/assets/images/bg-aerial.jpg"),
  cirques: require("@/assets/images/bg-cirques.jpg"),
  pinstripe: require("@/assets/images/bg-pinstripe.jpg"),
};

export const APP_BG_OPTIONS = [
  { key: "snow", label: "Snow" },
  { key: "forest", label: "Forest" },
  { key: "mountain", label: "Mountain" },
  { key: "aerial", label: "Aerial" },
  { key: "cirques", label: "Cirques" },
  { key: "pinstripe", label: "Pinstripe" },
  { key: "none", label: "None" },
];

export function getAppBgImage(key: string | null | undefined) {
  if (!key || key === "none") return BG_IMAGES.snow;
  return BG_IMAGES[key] || BG_IMAGES.snow;
}

export function ScreenBackground({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const { getSetting, settingsVersion } = useData();
  const [bgKey, setBgKey] = React.useState<string>("snow");

  React.useEffect(() => {
    getSetting("appBackground").then((v) => {
      if (v) setBgKey(v);
      else setBgKey("snow");
    });
  }, [getSetting, settingsVersion]);

  const showImage = bgKey !== "none";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {showImage && (
        <Image source={getAppBgImage(bgKey)} style={styles.bgImage} resizeMode="cover" />
      )}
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
    opacity: 0.25,
  },
});
