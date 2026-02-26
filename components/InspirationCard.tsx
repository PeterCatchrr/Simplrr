import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { InspirationItem } from "@/types";
import inspirationData from "@/data/inspiration.json";

export function InspirationCard() {
  const { colors, isDark } = useTheme();
  const { profile } = useData();
  const defaultMode = profile?.inspirationMode ?? "quote";
  const [mode, setMode] = useState<"quote" | "verse">(defaultMode);
  const [item, setItem] = useState<InspirationItem | null>(null);

  useEffect(() => {
    if (profile?.inspirationMode) {
      setMode(profile.inspirationMode);
    }
  }, [profile?.inspirationMode]);

  const getRandomItem = useCallback((type: "quote" | "verse") => {
    const list = type === "quote" ? inspirationData.quotes : inspirationData.bible_verses;
    const randomIndex = Math.floor(Math.random() * list.length);
    setItem(list[randomIndex] as InspirationItem);
  }, []);

  useEffect(() => {
    getRandomItem(mode);
  }, [mode, getRandomItem]);

  const handleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    getRandomItem(mode);
  };

  const handleModeChange = (newMode: "quote" | "verse") => {
    Haptics.selectionAsync();
    setMode(newMode);
  };

  return (
    <LinearGradient
      colors={["#0760FB", "#7159FF"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.header}>
        <View style={styles.segmentedControl}>
          <Pressable
            onPress={() => handleModeChange("quote")}
            style={[
              styles.segment,
              mode === "quote" && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: mode === "quote" ? "#0760FB" : "rgba(255,255,255,0.7)" },
                mode === "quote" && styles.segmentTextActive,
              ]}
            >
              Quote
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleModeChange("verse")}
            style={[
              styles.segment,
              mode === "verse" && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: mode === "verse" ? "#0760FB" : "rgba(255,255,255,0.7)" },
                mode === "verse" && styles.segmentTextActive,
              ]}
            >
              Bible Verse
            </Text>
          </Pressable>
        </View>
        <Pressable onPress={handleRefresh} hitSlop={10}>
          <Feather name="refresh-cw" size={18} color="rgba(255,255,255,0.8)" />
        </Pressable>
      </View>

      {item && (
        <View style={styles.body}>
          <Text style={styles.quoteText}>
            {`\u201C${item.text}\u201D`}
          </Text>
          {item.reference && (
            <Text style={styles.reference}>
              {item.reference}
            </Text>
          )}
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 16,
    marginTop: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  segmentedControl: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 3,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  segment: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
  },
  segmentActive: {
    backgroundColor: "#FFFFFF",
  },
  segmentText: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
  },
  segmentTextActive: {
    fontFamily: "Outfit_600SemiBold",
  },
  body: {
    gap: 8,
  },
  quoteText: {
    fontSize: 15,
    lineHeight: 23,
    fontFamily: "Outfit_400Regular",
    fontStyle: "italic",
    color: "#FFFFFF",
  },
  reference: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    textAlign: "right",
    color: "rgba(255,255,255,0.85)",
  },
});
