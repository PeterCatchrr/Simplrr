import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  Alert,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { QuickAddInput } from "@/components/QuickAddInput";
import { Task, Project } from "@/types";

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    projects,
    tasks: allTasks,
    getTasksByProject,
    createTask,
    completeTask,
    uncompleteTask,
    deleteTask,
    updateProject,
    deleteProject,
    duplicateList,
    refreshAll,
  } = useData();

  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showRename, setShowRename] = useState(false);
  const [renameName, setRenameName] = useState("");

  useEffect(() => {
    const p = projects.find((p) => p.id === id);
    if (p) setProject(p);
  }, [id, projects]);

  const loadTasks = useCallback(async () => {
    if (!id) return;
    const t = await getTasksByProject(id);
    setLocalTasks(t);
  }, [id, getTasksByProject]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, allTasks]);

  const activeTasks = useMemo(() => localTasks.filter((t) => !t.completedAt), [localTasks]);
  const completedTasks = useMemo(() => localTasks.filter((t) => !!t.completedAt), [localTasks]);

  const handleComplete = useCallback(async (taskId: string) => {
    const task = localTasks.find((t) => t.id === taskId);
    if (task?.completedAt) {
      await uncompleteTask(taskId);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await completeTask(taskId);
    }
    await loadTasks();
  }, [localTasks, completeTask, uncompleteTask, loadTasks]);

  const handleDelete = useCallback(async (taskId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await deleteTask(taskId);
    await loadTasks();
  }, [deleteTask, loadTasks]);

  const handleAddTask = useCallback(async (title: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createTask(title, id);
    await loadTasks();
  }, [createTask, id, loadTasks]);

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

  if (!project) return null;

  const projectColor = project.color || accent;

  const allItems = [
    ...activeTasks.map((t) => ({ type: "task" as const, task: t, id: t.id })),
    ...(completedTasks.length > 0
      ? [{ type: "completed-header" as const, task: null as Task | null, id: "completed-header" }]
      : []),
    ...(showCompleted
      ? completedTasks.map((t) => ({ type: "task" as const, task: t, id: t.id }))
      : []),
  ];

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={allItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 84 : 100 }}
        ListHeaderComponent={
          <View style={[s.colorHeader, { backgroundColor: projectColor }]}>
            <View style={s.headerContent}>
              <Text style={s.headerTitle}>{project.name}</Text>
              <Text style={s.headerCount}>
                {activeTasks.length} {activeTasks.length === 1 ? "task" : "tasks"}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowOptions(true);
              }}
              hitSlop={12}
              style={s.headerMore}
            >
              <Feather name="more-horizontal" size={22} color="rgba(255,255,255,0.9)" />
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          if (item.type === "completed-header") {
            return (
              <Pressable
                style={s.completedHeader}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowCompleted(!showCompleted);
                }}
              >
                <Feather
                  name={showCompleted ? "chevron-down" : "chevron-right"}
                  size={16}
                  color={colors.textSecondary}
                />
                <Text style={[s.completedLabel, { color: colors.textSecondary }]}>
                  Completed ({completedTasks.length})
                </Text>
              </Pressable>
            );
          }
          const task = item.task!;
          const isCompleted = !!task.completedAt;
          const isOverdue = task.dueDate && task.dueDate < Date.now() && !isCompleted;
          return (
            <Pressable
              style={s.taskRow}
              onPress={() => handleTaskPress(task)}
              onLongPress={() => {
                Alert.alert("Delete Task", `Delete "${task.title}"?`, [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: () => handleDelete(task.id) },
                ]);
              }}
            >
              <Pressable onPress={() => handleComplete(task.id)} hitSlop={8}>
                <View
                  style={[
                    s.checkbox,
                    {
                      borderColor: isCompleted ? projectColor : colors.border,
                      backgroundColor: isCompleted ? projectColor : "transparent",
                    },
                  ]}
                >
                  {isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
              </Pressable>
              <View style={s.taskContent}>
                <Text
                  style={[
                    s.taskTitle,
                    {
                      color: isCompleted ? colors.textSecondary : colors.text,
                      textDecorationLine: isCompleted ? "line-through" : "none",
                    },
                  ]}
                  numberOfLines={2}
                >
                  {task.title}
                </Text>
                {task.dueDate && !isCompleted && (
                  <Text style={[s.dueDate, { color: isOverdue ? colors.destructive : colors.textSecondary }]}>
                    {formatDueDate(task.dueDate)}
                  </Text>
                )}
              </View>
              {task.isImportant && <Ionicons name="star" size={16} color={colors.star} />}
              <Feather name="chevron-right" size={16} color={colors.textSecondary} />
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => (
          <View style={[s.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Ionicons name="list-outline" size={48} color={colors.surfaceSecondary} />
            <Text style={[s.emptyTitle, { color: colors.text }]}>No tasks yet</Text>
            <Text style={[s.emptySubtitle, { color: colors.textSecondary }]}>Add a task to get started</Text>
          </View>
        }
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Add a task..." onAdd={handleAddTask} />
      </View>

      <Modal
        visible={showOptions}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOptions(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowOptions(false)}>
          <Pressable
            style={[s.optionsSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={s.optionsHeader}>
              <View style={[s.colorDot, { backgroundColor: projectColor }]} />
              <Text style={[s.optionsTitle, { color: colors.text }]}>{project.name}</Text>
            </View>

            <Pressable
              style={s.optionRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setRenameName(project.name);
                setShowOptions(false);
                setTimeout(() => setShowRename(true), 300);
              }}
            >
              <Feather name="edit-2" size={20} color={colors.text} />
              <Text style={[s.optionLabel, { color: colors.text }]}>Rename</Text>
            </Pressable>

            <Pressable
              style={s.optionRow}
              onPress={async () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                await duplicateList(project.id);
                setShowOptions(false);
              }}
            >
              <Feather name="copy" size={20} color={colors.text} />
              <Text style={[s.optionLabel, { color: colors.text }]}>Duplicate</Text>
            </Pressable>

            <View style={[s.optionDivider, { backgroundColor: colors.border }]} />

            <Pressable
              style={s.optionRow}
              onPress={() => {
                setShowOptions(false);
                Alert.alert("Delete List", `Delete "${project.name}" and all its tasks?`, [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                      await deleteProject(project.id);
                      router.back();
                    },
                  },
                ]);
              }}
            >
              <Feather name="trash-2" size={20} color={colors.destructive} />
              <Text style={[s.optionLabel, { color: colors.destructive }]}>Delete List</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showRename}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRename(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowRename(false)}>
          <Pressable
            style={[s.optionsSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[s.optionsTitle, { color: colors.text, marginBottom: 16 }]}>Rename List</Text>
            <TextInput
              style={[s.renameInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
              value={renameName}
              onChangeText={setRenameName}
              autoFocus
              placeholder="List name"
              placeholderTextColor={colors.textSecondary}
            />
            <View style={s.renameButtons}>
              <Pressable
                style={[s.renameBtn, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowRename(false)}
              >
                <Text style={[s.renameBtnText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[s.renameBtn, { backgroundColor: accent, opacity: renameName.trim() ? 1 : 0.5 }]}
                onPress={async () => {
                  if (!renameName.trim()) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await updateProject(project.id, { name: renameName.trim() });
                  setShowRename(false);
                }}
                disabled={!renameName.trim()}
              >
                <Text style={[s.renameBtnText, { color: "#fff" }]}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  colorHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  headerContent: { flex: 1 },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: "#fff",
  },
  headerCount: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: "rgba(255,255,255,0.75)",
    marginTop: 4,
  },
  headerMore: {
    padding: 6,
    marginTop: 4,
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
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
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    lineHeight: 22,
  },
  dueDate: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    marginTop: 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  completedHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  completedLabel: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  optionsSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  optionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  optionsTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 14,
  },
  optionLabel: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  optionDivider: {
    height: 1,
    marginVertical: 4,
  },
  renameInput: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    marginBottom: 20,
  },
  renameButtons: {
    flexDirection: "row",
    gap: 12,
  },
  renameBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  renameBtnText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
});
