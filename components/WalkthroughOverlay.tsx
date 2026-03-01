import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "@/hooks/useTheme";
import Colors from "@/constants/colors";

interface WalkthroughStep {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  body: string;
}

const STEPS: WalkthroughStep[] = [
  {
    id: "today",
    icon: "star",
    iconColor: "#FFC734",
    title: "Today",
    body: "Your daily command center. Tasks due today appear here. Star any task to mark it as a priority.",
  },
  {
    id: "lists",
    icon: "list",
    iconColor: Colors.accent,
    title: "Lists",
    body: "Organize tasks into lists. Tap the + button to create a new list, or use the Inbox for quick capture.",
  },
  {
    id: "braindump",
    icon: "flash",
    iconColor: "#FF9500",
    title: "Brain Dump",
    body: "Quickly jot down ideas and tasks here, for sorting later or to do someday!",
  },
  {
    id: "setup",
    icon: "rocket",
    iconColor: "#7159FF",
    title: "How would you like to start?",
    body: "Load some sample tasks to explore, or start with a clean board and set things up your way.",
  },
];

const STORAGE_KEY = "@simplrr_walkthrough_done";

export function useWalkthrough() {
  const [showWalkthrough, setShowWalkthrough] = useState(false);

  useEffect(() => {
    (async () => {
      const done = await AsyncStorage.getItem(STORAGE_KEY);
      const syncEmail = await AsyncStorage.getItem("@simplrr_sync_email");
      if (!done && !syncEmail) {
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
  onLoadDemoData,
}: {
  onDismiss: (choseCleanBoard: boolean) => void;
  onLoadDemoData: () => Promise<void>;
}) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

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
  const isSetupStep = current.id === "setup";
  const isRegularStep = !isSetupStep;

  const animateOut = (callback: () => void) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(callback);
  };

  const goNext = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    animateOut(() => {
      if (step < STEPS.length - 1) {
        setStep((s) => s + 1);
      } else {
        onDismiss(false);
      }
    });
  };

  const handleDemoData = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setLoading(true);
    await onLoadDemoData();
    setLoading(false);
    animateOut(() => onDismiss(false));
  };

  const handleCleanBoard = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    animateOut(() => onDismiss(true));
  };

  const handleSkip = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onDismiss(false);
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
              borderColor: current.iconColor,
              transform: [{ scale: iconScale }, { rotate: spin }],
            },
          ]}
        >
          <Ionicons name={current.icon} size={34} color={current.iconColor} />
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

        {isSetupStep ? (
          <View style={styles.choiceRow}>
            <Pressable
              onPress={handleDemoData}
              style={[styles.choiceButton, { backgroundColor: Colors.accent }]}
              disabled={loading}
            >
              <Ionicons name="flask" size={20} color="#fff" />
              <Text style={styles.choiceText}>{loading ? "Loading..." : "Demo Data"}</Text>
            </Pressable>
            <Pressable
              onPress={handleCleanBoard}
              style={[
                styles.choiceButton,
                {
                  backgroundColor: "transparent",
                  borderWidth: 1.5,
                  borderColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.12)",
                },
              ]}
            >
              <Ionicons name="sparkles" size={20} color={colors.text} />
              <Text style={[styles.choiceText, { color: colors.text }]}>Clean Board</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={goNext} style={[styles.nextButton, { backgroundColor: Colors.accent }]}>
            <Text style={styles.nextText}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </Pressable>
        )}
      </Animated.View>

      <View style={[styles.bottomPad, { height: bottomInset + 20 }]} />
    </View>
  );
}

export function FabTooltip({
  bottomOffset,
  onDismiss,
  onTapFab,
}: {
  bottomOffset: number;
  onDismiss: () => void;
  onTapFab: () => void;
}) {
  const { colors, isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: -6, duration: 600, useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      ])
    ).start();

    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => onDismiss());
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  const tooltipBottom = bottomOffset + 66;

  return (
    <View style={tooltipStyles.overlay} pointerEvents="box-none">
      <Pressable
        style={[tooltipStyles.fabHitArea, { bottom: bottomOffset - 4 }]}
        onPress={onTapFab}
      >
        <Animated.View
          style={[
            tooltipStyles.pulseRing,
            {
              opacity: fadeAnim,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      </Pressable>
      <Pressable
        style={[tooltipStyles.tooltipHitArea, { bottom: bottomOffset + 62 }]}
        onPress={onTapFab}
      >
        <Animated.View
          style={[
            tooltipStyles.tooltip,
            {
              backgroundColor: isDark ? "rgba(30,30,30,0.95)" : "rgba(255,255,255,0.95)",
              opacity: fadeAnim,
              transform: [{ translateY: bounceAnim }],
            },
          ]}
        >
          <Text style={[tooltipStyles.tooltipText, { color: colors.text }]}>Start here</Text>
          <Ionicons name="arrow-down" size={16} color={Colors.accent} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const tooltipStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9998,
  },
  fabHitArea: {
    position: "absolute",
    right: 10,
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
  },
  tooltipHitArea: {
    position: "absolute",
    right: 6,
  },
  pulseRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: Colors.accent,
  },
  tooltip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  tooltipText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
});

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
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
    borderWidth: 2.5,
  },
  title: {
    fontSize: 24,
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
  choiceRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  choiceButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
  },
  choiceText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
  },
  bottomPad: {},
});
