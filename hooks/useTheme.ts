import { useColorScheme } from "react-native";
import Colors from "@/constants/colors";

export function useTheme() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = isDark ? Colors.dark : Colors.light;
  return { isDark, colors, accent: Colors.accent, accentLight: Colors.accentLight, accentDark: Colors.accentDark, star: colors.star, secondary: colors.secondary, success: colors.success, destructive: colors.destructive };
}
