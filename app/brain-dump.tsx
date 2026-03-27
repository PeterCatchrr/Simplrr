import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
  Modal,
  ScrollView,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { QuickAddInput } from "@/components/QuickAddInput";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Task, Project } from "@/types";

export default function BrainDumpScreen() {
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    inboxTasks,
    projects,
    completeTask,
    uncompleteTask,
    deleteTask,
    createTask,
    updateTask,
  } = useData();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showMoveModal, setShowMoveModal] = useState(false);

  const handleComplete = useCallback(
    async (taskId: string) => {
      const task = inboxTasks.find((t) => t.id === taskId);
      if (!task) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (task.completedAt) {
        await uncompleteTask(taskId);
      } else {
        await completeTask(taskId);
      }
    },
    [inboxTasks, completeTask, uncompleteTask]
  );

  const handleDelete = useCallback(
    (taskId: string) => {
      const task = inboxTasks.find((t) => t.id === taskId);
      if (!task) return;
      Alert.alert("Delete Idea", `Delete "${task.title}"?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteTask(taskId);
          },
        },
      ]);
    },
    [inboxTasks, deleteTask]
  );

  const handleAddTask = useCallback(
    async (title: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await createTask(title, null);
    },
    [createTask]
  );

  const handleTaskPress = useCallback((task: Task) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/task/[id]", params: { id: task.id } });
  }, []);

  const handleMoveToList = useCallback(
    (task: Task) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedTask(task);
      setShowMoveModal(true);
    },
    []
  );

  const handleSelectProject = useCallback(
    async (projectId: string) => {
      if (!selectedTask) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await updateTask(selectedTask.id, { projectId });
      setShowMoveModal(false);
      setSelectedTask(null);
    },
    [selectedTask, updateTask]
  );

  const activeTasks = useMemo(
    () => inboxTasks.filter((t) => !t.completedAt),
    [inboxTasks]
  );

  const glassBg = isDark ? "rgba(30,30,35,0.55)" : "rgba(255,255,255,0.55)";

  return (
    <ScreenBackground>
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <FlatList
        data={activeTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 84 : 100 }}
        ListHeaderComponent={
          <>
            <View style={[s.header, { backgroundColor: glassBg, marginHorizontal: 16, borderRadius: 16, marginBottom: 12 }]}>
              <View style={s.headerIconRow}>
                <View style={[s.headerIconBg, { backgroundColor: "#FFF3E0" }]}>
                  <Ionicons name="bulb" size={28} color="#FF9500" />
                </View>
              </View>
              <Text style={[s.headerTitle, { color: colors.text }]}>Brain Dump</Text>
              <Text style={[s.headerSubtitle, { color: colors.textSecondary }]}>
                Dump your good ideas here and sort{"\n"}them later with a coffee!
              </Text>
              <Text style={[s.headerCount, { color: colors.textSecondary }]}>
                {activeTasks.length} {activeTasks.length === 1 ? "idea" : "ideas"}
              </Text>
            </View>
            {activeTasks.length > 0 && (
              <View style={{ marginHorizontal: 16, backgroundColor: glassBg, borderTopLeftRadius: 16, borderTopRightRadius: 16, height: 8 }} />
            )}
          </>
        }
        renderItem={({ item: task, index }) => {
          const isCompleted = !!task.completedAt;
          const isLast = index === activeTasks.length - 1;
          return (
            <View style={{ marginHorizontal: 16, backgroundColor: glassBg, borderBottomLeftRadius: isLast ? 16 : 0, borderBottomRightRadius: isLast ? 16 : 0 }}>
            <Pressable
              style={s.taskRow}
              onPress={() => handleTaskPress(task)}
              onLongPress={() => handleDelete(task.id)}
            >
              <Pressable onPress={() => handleComplete(task.id)} hitSlop={8}>
                <View
                  style={[
                    s.checkbox,
                    {
                      borderColor: isCompleted ? "#FF9500" : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"),
                      backgroundColor: isCompleted ? "#FF9500" : "transparent",
                    },
                  ]}
                >
                  {isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
              </Pressable>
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
              <Pressable
                onPress={() => handleMoveToList(task)}
                hitSlop={8}
                style={s.moveButton}
              >
                <Feather name="folder" size={16} color={colors.textSecondary} />
              </Pressable>
              <Feather name="chevron-right" size={16} color={colors.textSecondary} />
            </Pressable>
            </View>
          );
        }}
        ItemSeparatorComponent={() => (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)", marginHorizontal: 16 }} />
        )}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Ionicons name="cafe-outline" size={48} color={colors.surfaceSecondary} />
            <Text style={[s.emptyTitle, { color: colors.text }]}>No ideas yet</Text>
            <Text style={[s.emptySubtitle, { color: colors.textSecondary }]}>
              Tap below to dump your first idea
            </Text>
          </View>
        }
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Dump an idea..." onAdd={handleAddTask} />
      </View>

      <Modal
        visible={showMoveModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMoveModal(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowMoveModal(false)}>
          <Pressable
            style={[s.moveSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[s.moveTitle, { color: colors.text }]}>Move to List</Text>
            <Text style={[s.moveSubtitle, { color: colors.textSecondary }]}>
              {selectedTask ? `"${selectedTask.title}"` : ""}
            </Text>
            <ScrollView style={s.moveList}>
              {projects.map((project) => (
                <Pressable
                  key={project.id}
                  style={s.moveRow}
                  onPress={() => handleSelectProject(project.id)}
                >
                  <View style={[s.moveDot, { backgroundColor: project.color || accent }]} />
                  <Text style={[s.moveName, { color: colors.text }]}>{project.name}</Text>
                </Pressable>
              ))}
              {projects.length === 0 && (
                <Text style={[s.moveEmpty, { color: colors.textSecondary }]}>
                  No lists created yet
                </Text>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    alignItems: "center",
  },
  headerIconRow: {
    marginBottom: 12,
  },
  headerIconBg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 8,
  },
  headerCount: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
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
  taskTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  moveButton: {
    padding: 4,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    marginTop: 12,
    letterSpacing: -0.3,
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
  moveSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    paddingBottom: 40,
    paddingHorizontal: 20,
    maxHeight: "60%",
  },
  moveTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    marginBottom: 4,
  },
  moveSubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    marginBottom: 16,
  },
  moveList: {
    maxHeight: 300,
  },
  moveRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  moveDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  moveName: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  moveEmpty: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    paddingVertical: 20,
  },
});
