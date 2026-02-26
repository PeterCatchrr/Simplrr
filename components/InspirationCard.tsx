import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { InspirationItem } from "@/types";
import inspirationData from "@/data/inspiration.json";

interface InspirationCardProps {
  defaultMode?: "quote" | "verse";
}

export function InspirationCard({ defaultMode = "quote" }: InspirationCardProps) {
  const { colors, accent, accentLight, isDark } = useTheme();
  const [mode, setMode] = useState<"quote" | "verse">(defaultMode);
  const [item, setItem] = useState<InspirationItem | null>(null);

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
    <View style={[styles.card, { backgroundColor: isDark ? colors.surface : accentLight }]}>
      <View style={styles.header}>
        <View style={[styles.segmentedControl, { backgroundColor: isDark ? colors.surfaceSecondary : "#fff" }]}>
          <Pressable
            onPress={() => handleModeChange("quote")}
            style={[
              styles.segment,
              mode === "quote" && { backgroundColor: accent },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: mode === "quote" ? "#fff" : colors.textSecondary },
              ]}
            >
              Quote
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleModeChange("verse")}
            style={[
              styles.segment,
              mode === "verse" && { backgroundColor: accent },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: mode === "verse" ? "#fff" : colors.textSecondary },
              ]}
            >
              Bible Verse
            </Text>
          </Pressable>
        </View>
        <Pressable onPress={handleRefresh} hitSlop={10}>
          <Feather name="refresh-cw" size={18} color={accent} />
        </Pressable>
      </View>

      {item && (
        <View style={styles.body}>
          <Text style={[styles.quoteText, { color: colors.text }]}>
            {`"${item.text}"`}
          </Text>
          {item.reference && (
            <Text style={[styles.reference, { color: accent }]}>
              {item.reference}
            </Text>
          )}
        </View>
      )}
    </View>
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
  },
  segment: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "600",
  },
  body: {
    gap: 8,
  },
  quoteText: {
    fontSize: 15,
    lineHeight: 23,
    fontStyle: "italic",
  },
  reference: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "right",
  },
});
