import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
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
  const { colors, accent } = useTheme();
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

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={styles.header}>
        <Feather name={icon as any} size={14} color={accent} />
        <Text style={[styles.label, { color: accent }]}>{label}</Text>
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
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  quoteText: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: "Outfit_400Regular",
    fontStyle: "italic",
  },
  reference: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    textAlign: "right",
    marginTop: 6,
  },
});
