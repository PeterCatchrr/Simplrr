import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { InspirationItem } from "@/types";
import inspirationData from "@/data/inspiration.json";

function getDailyIndex(listLength: number): number {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return dayOfYear % listLength;
}

export function InspirationCard() {
  const { colors, accent, isDark } = useTheme();
  const { profile } = useData();
  const mode = profile?.inspirationMode ?? "quote";
  const [item, setItem] = useState<InspirationItem | null>(null);

  useEffect(() => {
    const list = mode === "quote" ? inspirationData.quotes : inspirationData.bible_verses;
    if (!list || list.length === 0) return;
    const index = getDailyIndex(list.length);
    setItem(list[index] as InspirationItem);
  }, [mode]);

  if (!item) return null;

  const label = mode === "verse" ? "Verse of the Day" : "Quote of the Day";
  const icon = mode === "verse" ? "book-open" : "sunrise";
  const labelAccent = isDark ? "#5B9FE3" : accent;

  return (
    <View style={[styles.card, {
      backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.9)",
      borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)",
      shadowColor: isDark ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.06)",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 12,
      elevation: 3,
    }]}>
      <View style={styles.header}>
        <View style={[styles.iconDot, { backgroundColor: labelAccent + "18" }]}>
          <Feather name={icon as any} size={13} color={labelAccent} />
        </View>
        <Text style={[styles.label, { color: labelAccent }]}>{label}</Text>
      </View>
      <Text style={[styles.quoteText, { color: colors.text }]}>
        {`\u201C${item.text}\u201D`}
      </Text>
      {item.reference && (
        <Text style={[styles.reference, { color: colors.textSecondary }]}>
          {item.reference}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  iconDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  quoteText: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "Outfit_400Regular",
    fontStyle: "italic",
    letterSpacing: -0.15,
  },
  reference: {
    fontSize: 11,
    fontFamily: "Outfit_500Medium",
    textAlign: "right",
    marginTop: 6,
    letterSpacing: -0.1,
  },
});
