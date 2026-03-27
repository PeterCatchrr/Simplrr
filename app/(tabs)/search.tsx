import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Task } from "@/types";

export default function SearchScreen() {
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { tasks, projects, tags } = useData();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return tasks.filter((t) => {
      if (t.title.toLowerCase().includes(q)) return true;
      if (t.notes && t.notes.toLowerCase().includes(q)) return true;
      if (t.tags && t.tags.length > 0) {
        const taskTags = tags.filter((tag) => t.tags.includes(tag.id));
        if (taskTags.some((tag) => tag.name.toLowerCase().includes(q))) return true;
      }
      return false;
    });
  }, [query, tasks, tags]);

  const groupedResults = useMemo(() => {
    const groups: { title: string; data: Task[] }[] = [];
    const byProject: Record<string, Task[]> = {};

    results.forEach((task) => {
      const key = task.projectId || "__inbox__";
      if (!byProject[key]) byProject[key] = [];
      byProject[key].push(task);
    });

    Object.entries(byProject).forEach(([key, taskList]) => {
      const project = key === "__inbox__" ? null : projects.find((p) => p.id === key);
      groups.push({
        title: project ? project.name : "Inbox",
        data: taskList,
      });
    });

    return groups;
  }, [results, projects]);

  const handleTaskPress = useCallback((task: Task) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/task/[id]", params: { id: task.id } });
  }, []);

  const formatDueDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return "Today";
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const allItems = groupedResults.flatMap((group) => [
    { type: "header" as const, title: group.title, id: `header-${group.title}`, task: null as Task | null },
    ...group.data.map((task) => ({ type: "task" as const, title: "", task, id: task.id })),
  ]);

  return (
    <ScreenBackground>
      <View style={[styles.searchHeader, { paddingTop: topInset + 16 }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.surface }]}>
          <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Find anything..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {query.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="search" size={56} color={colors.surfaceSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Search tasks, notes, and tags</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Find anything across all your lists
          </Text>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.surfaceSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No results</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Try a different search term
          </Text>
        </View>
      ) : (
        <FlatList
          data={allItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 84 : 100 }}
          renderItem={({ item }) => {
            if (item.type === "header") {
              return (
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{item.title}</Text>
                </View>
              );
            }
            const task = item.task!;
            const isCompleted = !!task.completedAt;
            return (
              <Pressable
                style={[styles.resultRow, { backgroundColor: colors.background }]}
                onPress={() => handleTaskPress(task)}
              >
                <View
                  style={[
                    styles.resultCheck,
                    {
                      borderColor: isCompleted ? accent : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"),
                      backgroundColor: isCompleted ? accent : "transparent",
                    },
                  ]}
                >
                  {isCompleted && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
                <View style={styles.resultContent}>
                  <Text
                    style={[
                      styles.resultTitle,
                      {
                        color: isCompleted ? colors.textSecondary : colors.text,
                        textDecorationLine: isCompleted ? "line-through" : "none",
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {task.title}
                  </Text>
                  {task.dueDate && (
                    <Text style={[styles.resultMeta, { color: colors.textSecondary }]}>
                      {formatDueDate(task.dueDate)}
                    </Text>
                  )}
                </View>
                <Feather name="chevron-right" size={16} color={colors.textSecondary} />
              </Pressable>
            );
          }}
        />
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchHeader: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    height: 48,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    marginTop: 12,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Outfit_700Bold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  resultCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    letterSpacing: -0.2,
  },
  resultMeta: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    marginTop: 2,
  },
});
