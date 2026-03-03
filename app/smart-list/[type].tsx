import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { QuickAddInput } from "@/components/QuickAddInput";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Task } from "@/types";

const SMART_LIST_CONFIG: Record<string, { title: string; icon: string; iconColor: (c: any) => string }> = {
  inbox: { title: "Inbox", icon: "file-tray", iconColor: (c: any) => c.accent },
  upcoming: { title: "Upcoming", icon: "calendar", iconColor: (c: any) => c.secondary },
  logbook: { title: "Logbook", icon: "checkmark-done", iconColor: (c: any) => c.colors.success },
};

function formatDueDate(timestamp: number) {
  const date = new Date(timestamp);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatCompletedDate(timestamp: number) {
  const date = new Date(timestamp);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

export default function SmartListScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    tasks,
    inboxTasks,
    completedTasks,
    projects,
    completeTask,
    uncompleteTask,
    deleteTask,
    createTask,
  } = useData();

  const config = SMART_LIST_CONFIG[type || "inbox"] || SMART_LIST_CONFIG.inbox;

  const upcomingTasks = useMemo(() => {
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    return tasks
      .filter((t) => !t.completedAt && t.dueDate && t.dueDate > now.getTime())
      .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));
  }, [tasks]);

  const displayTasks = useMemo(() => {
    if (type === "inbox") return inboxTasks;
    if (type === "upcoming") return upcomingTasks;
    if (type === "logbook") return completedTasks || [];
    return [];
  }, [type, inboxTasks, upcomingTasks, completedTasks]);

  const groupedData = useMemo(() => {
    if (type === "logbook") {
      const groups: Record<string, Task[]> = {};
      displayTasks.forEach((t) => {
        const key = t.completedAt ? formatCompletedDate(t.completedAt) : "Unknown";
        if (!groups[key]) groups[key] = [];
        groups[key].push(t);
      });
      return Object.entries(groups).map(([title, data]) => ({ title, data }));
    }
    if (type === "upcoming") {
      const groups: Record<string, Task[]> = {};
      displayTasks.forEach((t) => {
        const key = t.dueDate ? formatDueDate(t.dueDate) : "No Date";
        if (!groups[key]) groups[key] = [];
        groups[key].push(t);
      });
      return Object.entries(groups).map(([title, data]) => ({ title, data }));
    }
    return [{ title: "", data: displayTasks }];
  }, [type, displayTasks]);

  const handleComplete = useCallback(async (task: Task) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (task.completedAt) {
      await uncompleteTask(task.id);
    } else {
      await completeTask(task.id);
    }
  }, [completeTask, uncompleteTask]);

  const handleDelete = useCallback(async (task: Task) => {
    Alert.alert("Delete Task", `Delete "${task.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await deleteTask(task.id);
        },
      },
    ]);
  }, [deleteTask]);

  const handleAddTask = useCallback(async (title: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createTask(title);
  }, [createTask]);

  const handleTaskPress = useCallback((task: Task) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/task/[id]", params: { id: task.id } });
  }, []);

  const getProjectName = (projectId: string | null) => {
    if (!projectId) return "";
    const p = projects.find((pr) => pr.id === projectId);
    return p ? p.name : "";
  };

  const allItems = groupedData.flatMap((group) => [
    ...(group.title ? [{ type: "header" as const, title: group.title, id: `h-${group.title}`, task: null as Task | null }] : []),
    ...group.data.map((task) => ({ type: "task" as const, title: "", task, id: task.id })),
  ]);

  const emptyMessages: Record<string, { title: string; subtitle: string }> = {
    inbox: { title: "Inbox is clear", subtitle: "Brain dump here. We won't judge." },
    upcoming: { title: "Nothing planned", subtitle: "Tasks with future due dates show up here" },
    logbook: { title: "No completed tasks yet", subtitle: "Your victories will show up here" },
  };

  const empty = emptyMessages[type || "inbox"] || emptyMessages.inbox;

  return (
    <ScreenBackground>
      <FlatList
        data={allItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 84 : 100 }}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Ionicons
                name={config.icon as any}
                size={28}
                color={type === "upcoming" ? colors.secondary : type === "logbook" ? colors.success : accent}
              />
              <Text style={[styles.headerTitle, { color: colors.text }]}>{config.title}</Text>
            </View>
            <Text style={[styles.headerCount, { color: colors.textSecondary }]}>
              {displayTasks.length} {displayTasks.length === 1 ? "task" : "tasks"}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name={config.icon as any} size={48} color={colors.surfaceSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{empty.title}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{empty.subtitle}</Text>
          </View>
        }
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
          const isOverdue = task.dueDate && task.dueDate < Date.now() && !isCompleted;
          const pName = getProjectName(task.projectId);
          return (
            <Pressable
              style={[styles.taskRow, { backgroundColor: colors.background }]}
              onPress={() => handleTaskPress(task)}
              onLongPress={() => handleDelete(task)}
            >
              <Pressable
                onPress={() => handleComplete(task)}
                hitSlop={8}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: isCompleted ? accent : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"),
                      backgroundColor: isCompleted ? accent : "transparent",
                    },
                  ]}
                >
                  {isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
              </Pressable>
              <View style={styles.taskContent}>
                <Text
                  style={[
                    styles.taskTitle,
                    {
                      color: isCompleted ? colors.textSecondary : colors.text,
                      textDecorationLine: isCompleted ? "line-through" : "none",
                    },
                  ]}
                  numberOfLines={2}
                >
                  {task.title}
                </Text>
                <View style={styles.taskMeta}>
                  {task.dueDate && !isCompleted && (
                    <Text style={[styles.metaText, { color: isOverdue ? colors.destructive : colors.textSecondary }]}>
                      {formatDueDate(task.dueDate)}
                    </Text>
                  )}
                  {pName ? (
                    <Text style={[styles.metaText, { color: colors.textSecondary }]}>{pName}</Text>
                  ) : null}
                </View>
              </View>
              {task.isImportant && (
                <Ionicons name="star" size={18} color={colors.star} />
              )}
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
      />
      {type === "inbox" && (
        <View style={{ paddingBottom: insets.bottom }}>
          <QuickAddInput placeholder="Capture a task..." onAdd={handleAddTask} />
        </View>
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
  },
  headerCount: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    marginTop: 4,
    marginLeft: 38,
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 80,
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
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  taskContent: { flex: 1 },
  taskTitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  taskMeta: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
});
