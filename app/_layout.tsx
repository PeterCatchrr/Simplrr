import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useCallback } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from "@expo-google-fonts/outfit";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { DataProvider, useData } from "@/contexts/DataContext";
import { ThemeProvider, useTheme } from "@/hooks/useTheme";

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { colors, accent, isDark } = useTheme();
  const { profile, isLoading } = useData();

  useEffect(() => {
    if (!isLoading && (!profile || !profile.hasCompletedOnboarding)) {
      router.replace("/onboarding");
    }
  }, [isLoading, profile]);

  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: isDark ? "rgba(22,22,26,0.88)" : "rgba(248,248,252,0.88)" },
        headerTintColor: accent,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: "Outfit_600SemiBold", color: colors.text },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false, presentation: "fullScreenModal", gestureEnabled: false }} />
      <Stack.Screen name="project/[id]" options={{ title: "List", headerBackTitle: "Lists" }} />
      <Stack.Screen name="task/[id]" options={{ title: "", headerBackTitle: "Back" }} />
      <Stack.Screen name="smart-list/[type]" options={{ title: "", headerBackTitle: "Lists" }} />
      <Stack.Screen name="brain-dump" options={{ title: "", headerBackTitle: "Back" }} />
      <Stack.Screen name="calendar" options={{ title: "Calendar", headerBackTitle: "Lists" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  const onLayoutReady = useCallback(async () => {
    if (fontsLoaded || fontError) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    onLayoutReady();
  }, [onLayoutReady]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <DataProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <RootLayoutNav />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </DataProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
