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
  ocean: require("@/assets/images/bg-ocean.jpg"),
};

export const BG_SOLID_COLORS: Record<string, { light: string; dark: string }> = {
  "pale-blue": { light: "#D4E4F7", dark: "#1A2233" },
  "pale-green": { light: "#D2EBDA", dark: "#1A2B1E" },
  "pale-pink": { light: "#F2D8DE", dark: "#2B1A20" },
};

export const APP_BG_OPTIONS = [
  { key: "mountain", label: "Mountain" },
  { key: "ocean", label: "Ocean" },
  { key: "snow", label: "Snow" },
  { key: "forest", label: "Forest" },
  { key: "aerial", label: "Aerial" },
  { key: "cirques", label: "Cirques" },
  { key: "pinstripe", label: "Pinstripe" },
  { key: "pale-blue", label: "Blue" },
  { key: "pale-green", label: "Green" },
  { key: "pale-pink", label: "Pink" },
  { key: "none", label: "None" },
];

export function isSolidBg(key: string): boolean {
  return key in BG_SOLID_COLORS;
}

export function getAppBgImage(key: string | null | undefined) {
  if (!key || key === "none") return BG_IMAGES.mountain;
  return BG_IMAGES[key] || BG_IMAGES.mountain;
}

const DEFAULT_OPACITY = 0.4;

export function ScreenBackground({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  const { getSetting, settingsVersion } = useData();
  const [bgKey, setBgKey] = React.useState<string>("mountain");
  const [bgOpacity, setBgOpacity] = React.useState<number>(DEFAULT_OPACITY);

  React.useEffect(() => {
    getSetting("appBackground").then((v) => {
      setBgKey(v || "mountain");
    });
    getSetting("bgOpacity").then((v) => {
      setBgOpacity(v ? parseFloat(v) : DEFAULT_OPACITY);
    });
  }, [getSetting, settingsVersion]);

  const solidColor = BG_SOLID_COLORS[bgKey];
  const showImage = !solidColor && bgKey !== "none";

  return (
    <View style={[styles.container, {
      backgroundColor: solidColor
        ? (isDark ? solidColor.dark : solidColor.light)
        : colors.background,
    }]}>
      {showImage && (
        <Image
          source={getAppBgImage(bgKey)}
          style={[styles.bgImage, { opacity: bgOpacity }]}
          resizeMode="cover"
        />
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
  },
});
