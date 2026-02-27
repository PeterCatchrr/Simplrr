import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Dimensions,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "@/hooks/useTheme";
import Colors from "@/constants/colors";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

interface WalkthroughStep {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  body: string;
  position: "top" | "center" | "bottom";
}

const STEPS: WalkthroughStep[] = [
  {
    icon: "star",
    iconColor: "#FFC734",
    title: "Today",
    body: "Your daily command center. Tasks due today appear here. Star any task to mark it as a priority.",
    position: "center",
  },
  {
    icon: "list",
    iconColor: Colors.accent,
    title: "Lists",
    body: "Organize tasks into lists. Tap the + button to create a new list, or use the Inbox for quick capture.",
    position: "center",
  },
  {
    icon: "flash",
    iconColor: "#FF9500",
    title: "Brain Dump",
    body: "Quickly jot down tasks one after another. They go straight to your Inbox for sorting later.",
    position: "center",
  },
  {
    icon: "checkmark-circle",
    iconColor: "#34C759",
    title: "You're all set!",
    body: "Start adding tasks and stay focused. You can load sample data anytime from Profile settings.",
    position: "center",
  },
];

const STORAGE_KEY = "@simplrr_walkthrough_done";

export function useWalkthrough() {
  const [showWalkthrough, setShowWalkthrough] = useState(false);

  useEffect(() => {
    (async () => {
      const done = await AsyncStorage.getItem(STORAGE_KEY);
      if (!done) {
        setShowWalkthrough(true);
      }
    })();
  }, []);

  const dismiss = async () => {
    setShowWalkthrough(false);
    await AsyncStorage.setItem(STORAGE_KEY, "true");
  };

  const reset = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setShowWalkthrough(true);
  };

  return { showWalkthrough, dismiss, reset };
}

export default function WalkthroughOverlay({
  onDismiss,
}: {
  onDismiss: () => void;
}) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const iconScale = useRef(new Animated.Value(0.3)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    iconScale.setValue(0.3);
    iconRotate.setValue(0);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 15,
        stiffness: 120,
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        damping: 10,
        stiffness: 100,
        useNativeDriver: true,
      }),
      Animated.timing(iconRotate, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  useEffect(() => {
    animateIn();
  }, [step]);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const goNext = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      if (isLast) {
        onDismiss();
      } else {
        setStep((s) => s + 1);
      }
    });
  };

  const handleSkip = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onDismiss();
  };

  const spin = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.skipArea} onPress={handleSkip}>
        <View
          style={[
            styles.skipButton,
            { top: topInset + 12, backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)" },
          ]}
        >
          <Text style={[styles.skipText, { color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.5)" }]}>
            Skip
          </Text>
        </View>
      </Pressable>

      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? "rgba(30,30,30,0.97)" : "rgba(255,255,255,0.97)",
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.iconCircle,
            {
              backgroundColor: current.iconColor + "18",
              transform: [{ scale: iconScale }, { rotate: spin }],
            },
          ]}
        >
          <Ionicons name={current.icon} size={40} color={current.iconColor} />
        </Animated.View>

        <Text style={[styles.title, { color: colors.text }]}>{current.title}</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>{current.body}</Text>

        <View style={styles.progressRow}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressDot,
                {
                  backgroundColor: i <= step ? Colors.accent : (isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)"),
                  width: i === step ? 20 : 8,
                },
              ]}
            />
          ))}
        </View>

        <Pressable onPress={goNext} style={[styles.nextButton, { backgroundColor: Colors.accent }]}>
          <Text style={styles.nextText}>{isLast ? "Get Started" : "Next"}</Text>
          {!isLast && <Ionicons name="arrow-forward" size={18} color="#fff" />}
        </Pressable>
      </Animated.View>

      <View style={[styles.bottomPad, { height: bottomInset + 20 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
  },
  skipArea: {
    position: "absolute",
    top: 0,
    right: 16,
    zIndex: 10,
  },
  skipButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  skipText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },
  card: {
    marginHorizontal: 28,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    maxWidth: 380,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontFamily: "Outfit_700Bold",
    textAlign: "center",
    marginBottom: 10,
  },
  body: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  progressRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 24,
    alignItems: "center",
  },
  progressDot: {
    height: 6,
    borderRadius: 3,
  },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
    width: "100%",
  },
  nextText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
  },
  bottomPad: {},
});
