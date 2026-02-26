import React, { useState, useEffect, useCallback } from "react";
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
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { QuickAddInput } from "@/components/QuickAddInput";
import { EmptyState } from "@/components/EmptyState";
import { Task, Subtask, Project } from "@/types";

function SubtaskRow({
  subtask,
  onToggle,
  onDelete,
}: {
  subtask: Subtask;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { colors, accent } = useTheme();
  return (
    <View style={pStyles.subtaskRow}>
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggle(subtask.id);
        }}
        hitSlop={6}
      >
        <View
          style={[
            pStyles.subtaskCheck,
            {
              borderColor: subtask.isDone ? accent : colors.border,
              backgroundColor: subtask.isDone ? accent : "transparent",
            },
          ]}
        >
          {subtask.isDone && <Ionicons name="checkmark" size={12} color="#fff" />}
        </View>
      </Pressable>
      <Text
        style={[
          pStyles.subtaskTitle,
          {
            color: subtask.isDone ? colors.textSecondary : colors.text,
            textDecorationLine: subtask.isDone ? "line-through" : "none",
          },
        ]}
        numberOfLines={1}
      >
        {subtask.title}
      </Text>
      <Pressable onPress={() => onDelete(subtask.id)} hitSlop={8}>
        <Feather name="x" size={16} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

function TaskCard({
  task,
  onComplete,
  onDelete,
  getSubtasks,
  createSubtask,
  toggleSubtask,
  deleteSubtask,
}: {
  task: Task;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  getSubtasks: (taskId: string) => Promise<Subtask[]>;
  createSubtask: (title: string, taskId: string) => Promise<Subtask>;
  toggleSubtask: (id: string) => Promise<void>;
  deleteSubtask: (id: string) => Promise<void>;
}) {
  const { colors, accent } = useTheme();
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");
  const isCompleted = !!task.completedAt;

  useEffect(() => {
    getSubtasks(task.id).then(setSubtasks);
  }, [task.id, getSubtasks]);

  const handleAddSubtask = async () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const sub = await createSubtask(trimmed, task.id);
    setSubtasks((prev) => [...prev, sub]);
    setNewSubtask("");
  };

  const handleToggleSubtask = async (id: string) => {
    await toggleSubtask(id);
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isDone: !s.isDone } : s))
    );
  };

  const handleDeleteSubtask = async (id: string) => {
    await deleteSubtask(id);
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const formatDueDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return "Today";
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  const isOverdue = task.dueDate && task.dueDate < Date.now() && !isCompleted;

  return (
    <View style={[pStyles.taskCard, { backgroundColor: colors.surface }]}>
      <View style={pStyles.taskHeader}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onComplete(task.id);
          }}
          hitSlop={8}
        >
          <View
            style={[
              pStyles.checkbox,
              {
                borderColor: isCompleted ? accent : colors.border,
                backgroundColor: isCompleted ? accent : "transparent",
              },
            ]}
          >
            {isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
          </View>
        </Pressable>
        <View style={pStyles.taskContent}>
          <Text
            style={[
              pStyles.taskTitle,
              {
                color: isCompleted ? colors.textSecondary : colors.text,
                textDecorationLine: isCompleted ? "line-through" : "none",
              },
            ]}
            numberOfLines={2}
          >
            {task.title}
          </Text>
          {task.dueDate && (
            <View style={pStyles.dueDateRow}>
              <Feather
                name="calendar"
                size={12}
                color={isOverdue ? colors.destructive : colors.textSecondary}
              />
              <Text
                style={[
                  pStyles.dueDateText,
                  { color: isOverdue ? colors.destructive : colors.textSecondary },
                ]}
              >
                {formatDueDate(task.dueDate)}
              </Text>
            </View>
          )}
        </View>
        <View style={pStyles.taskActions}>
          <Pressable
            onPress={() => setShowSubtasks(!showSubtasks)}
            hitSlop={8}
          >
            <Feather
              name={showSubtasks ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.textSecondary}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              Alert.alert("Delete Task", `Delete "${task.title}"?`, [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => onDelete(task.id) },
              ]);
            }}
            hitSlop={8}
          >
            <Feather name="trash-2" size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      {showSubtasks && (
        <View style={pStyles.subtasksContainer}>
          {subtasks.map((sub) => (
            <SubtaskRow
              key={sub.id}
              subtask={sub}
              onToggle={handleToggleSubtask}
              onDelete={handleDeleteSubtask}
            />
          ))}
          <View style={[pStyles.addSubtaskRow, { backgroundColor: colors.surfaceSecondary }]}>
            <Ionicons name="add" size={18} color={colors.textSecondary} />
            <TextInput
              style={[pStyles.addSubtaskInput, { color: colors.text }]}
              placeholder="Add subtask..."
              placeholderTextColor={colors.textSecondary}
              value={newSubtask}
              onChangeText={setNewSubtask}
              onSubmitEditing={handleAddSubtask}
              returnKeyType="done"
              blurOnSubmit={false}
            />
          </View>
        </View>
      )}
    </View>
  );
}

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    projects,
    getTasksByProject,
    createTask,
    completeTask,
    uncompleteTask,
    deleteTask,
    updateProject,
    getSubtasks,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    refreshAll,
  } = useData();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const p = projects.find((p) => p.id === id);
    if (p) {
      setProject(p);
      setNotes(p.notes);
    }
  }, [id, projects]);

  const loadTasks = useCallback(async () => {
    if (!id) return;
    const t = await getTasksByProject(id);
    setTasks(t);
  }, [id, getTasksByProject]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleComplete = useCallback(async (taskId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const task = tasks.find((t) => t.id === taskId);
    if (task?.completedAt) {
      await uncompleteTask(taskId);
    } else {
      await completeTask(taskId);
    }
    await loadTasks();
    await refreshAll();
  }, [tasks, completeTask, uncompleteTask, loadTasks, refreshAll]);

  const handleDelete = useCallback(async (taskId: string) => {
    await deleteTask(taskId);
    await loadTasks();
  }, [deleteTask, loadTasks]);

  const handleAddTask = useCallback(async (title: string) => {
    await createTask(title, id);
    await loadTasks();
  }, [createTask, id, loadTasks]);

  const handleSaveNotes = useCallback(async () => {
    if (!id) return;
    await updateProject(id, { notes });
    setIsEditingNotes(false);
  }, [id, notes, updateProject]);

  if (!project) return null;

  const activeTasks = tasks.filter((t) => !t.completedAt);
  const completedTasks = tasks.filter((t) => !!t.completedAt);

  const renderItem = ({ item }: { item: Task }) => (
    <TaskCard
      task={item}
      onComplete={handleComplete}
      onDelete={handleDelete}
      getSubtasks={getSubtasks}
      createSubtask={createSubtask}
      toggleSubtask={toggleSubtask}
      deleteSubtask={deleteSubtask}
    />
  );

  const allTasks = [
    ...activeTasks,
    ...(completedTasks.length > 0 ? completedTasks : []),
  ];

  return (
    <View style={[pStyles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={allTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: Platform.OS === "web" ? 84 : 100,
          gap: 10,
        }}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={
          <View style={pStyles.header}>
            <View style={pStyles.projectInfo}>
              <View style={[pStyles.projectIcon, { backgroundColor: colors.surfaceSecondary }]}>
                <Feather name={project.emoji as any} size={28} color={accent} />
              </View>
              <Text style={[pStyles.projectTitle, { color: colors.text }]}>
                {project.name}
              </Text>
            </View>

            <Pressable
              onPress={() => setIsEditingNotes(true)}
              style={[pStyles.notesCard, { backgroundColor: colors.surface }]}
            >
              <View style={pStyles.notesHeader}>
                <Feather name="file-text" size={16} color={colors.textSecondary} />
                <Text style={[pStyles.notesLabel, { color: colors.textSecondary }]}>Notes</Text>
              </View>
              <Text
                style={[
                  pStyles.notesText,
                  { color: project.notes ? colors.text : colors.textSecondary },
                ]}
                numberOfLines={3}
              >
                {project.notes || "Tap to add notes..."}
              </Text>
            </Pressable>

            {activeTasks.length > 0 && (
              <Text style={[pStyles.sectionLabel, { color: colors.textSecondary }]}>
                Active ({activeTasks.length})
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="check-circle"
            title="No tasks in this project"
            subtitle="Add a task to get started"
          />
        }
        scrollEnabled={!!allTasks.length}
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Add a task to this project..." onAdd={handleAddTask} />
      </View>

      {isEditingNotes && (
        <Modal transparent animationType="fade" onRequestClose={() => setIsEditingNotes(false)}>
          <Pressable style={pStyles.modalOverlay} onPress={handleSaveNotes}>
            <Pressable style={[pStyles.notesSheet, { backgroundColor: colors.surface }]}>
              <Text style={[pStyles.notesSheetTitle, { color: colors.text }]}>Project Notes</Text>
              <TextInput
                style={[
                  pStyles.notesInput,
                  { color: colors.text, backgroundColor: colors.surfaceSecondary },
                ]}
                placeholder="Write some notes..."
                placeholderTextColor={colors.textSecondary}
                value={notes}
                onChangeText={setNotes}
                multiline
                autoFocus
                textAlignVertical="top"
              />
              <View style={pStyles.notesButtons}>
                <Pressable
                  style={[pStyles.notesButton, { backgroundColor: colors.surfaceSecondary }]}
                  onPress={() => {
                    setNotes(project.notes);
                    setIsEditingNotes(false);
                  }}
                >
                  <Text style={[pStyles.notesButtonText, { color: colors.text }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[pStyles.notesButton, { backgroundColor: accent }]}
                  onPress={handleSaveNotes}
                >
                  <Text style={[pStyles.notesButtonText, { color: "#fff" }]}>Save</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const pStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 8,
    gap: 12,
  },
  projectInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  projectIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  projectTitle: {
    fontSize: 24,
    fontWeight: "700",
    flex: 1,
  },
  notesCard: {
    borderRadius: 12,
    padding: 14,
  },
  notesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  notesLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  notesText: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    marginTop: 8,
  },
  taskCard: {
    borderRadius: 12,
    padding: 14,
  },
  taskHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  dueDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  dueDateText: {
    fontSize: 12,
  },
  taskActions: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },
  subtasksContainer: {
    marginTop: 12,
    marginLeft: 36,
    gap: 4,
  },
  subtaskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  subtaskCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  subtaskTitle: {
    flex: 1,
    fontSize: 14,
  },
  addSubtaskRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    gap: 6,
    marginTop: 4,
  },
  addSubtaskInput: {
    flex: 1,
    fontSize: 14,
    height: 36,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  notesSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  notesSheetTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 16,
  },
  notesInput: {
    height: 160,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    lineHeight: 22,
  },
  notesButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  notesButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  notesButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
