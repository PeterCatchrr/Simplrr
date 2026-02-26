import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Colors from "@/constants/colors";

const THEME_KEY = "@simplrr_theme";

interface ThemeContextValue {
  isDark: boolean;
  colors: typeof Colors.light;
  accent: string;
  accentLight: string;
  accentDark: string;
  star: string;
  secondary: string;
  success: string;
  destructive: string;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    try {
      AsyncStorage.getItem(THEME_KEY).then((val) => {
        if (val === "dark") setIsDark(true);
      }).catch(() => {});
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        AsyncStorage.setItem(THEME_KEY, next ? "dark" : "light").catch(() => {});
      } catch {}
      return next;
    });
  }, []);

  const colors = isDark ? Colors.dark : Colors.light;

  const value: ThemeContextValue = {
    isDark,
    colors,
    accent: Colors.accent,
    accentLight: Colors.accentLight,
    accentDark: Colors.accentDark,
    star: colors.star,
    secondary: colors.secondary,
    success: colors.success,
    destructive: colors.destructive,
    toggleTheme,
  };

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    const colors = Colors.light;
    return {
      isDark: false,
      colors,
      accent: Colors.accent,
      accentLight: Colors.accentLight,
      accentDark: Colors.accentDark,
      star: colors.star,
      secondary: colors.secondary,
      success: colors.success,
      destructive: colors.destructive,
      toggleTheme: () => {},
    };
  }
  return context;
}
