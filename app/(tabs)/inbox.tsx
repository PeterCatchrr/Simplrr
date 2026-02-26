import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { TaskRow } from "@/components/TaskRow";
import { QuickAddInput } from "@/components/QuickAddInput";
import { EmptyState } from "@/components/EmptyState";
import { Task } from "@/types";

export default function InboxScreen() {
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    inboxTasks,
    projects,
    completeTask,
    deleteTask,
    updateTask,
    createTask,
  } = useData();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerDate, setPickerDate] = useState(new Date());

  const handleComplete = useCallback(async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await completeTask(id);
  }, [completeTask]);

  const handleDelete = useCallback(async (id: string) => {
    await deleteTask(id);
  }, [deleteTask]);

  const handleQuickAdd = useCallback(async (title: string) => {
    await createTask(title);
  }, [createTask]);

  const handleTaskPress = useCallback((task: Task) => {
    setSelectedTask(task);
  }, []);

  const handleAssignProject = useCallback(async (projectId: string | null) => {
    if (!selectedTask) return;
    await updateTask(selectedTask.id, { projectId });
    setShowProjectPicker(false);
    setSelectedTask(null);
  }, [selectedTask, updateTask]);

  const handleSetDueDate = useCallback(async (date: Date) => {
    if (!selectedTask) return;
    date.setHours(23, 59, 59, 999);
    await updateTask(selectedTask.id, { dueDate: date.getTime() });
    setShowDatePicker(false);
    setSelectedTask(null);
  }, [selectedTask, updateTask]);

  const topInset = Platform.OS === "web" ? 67 : 0;

  const renderItem = ({ item }: { item: Task }) => (
    <TaskRow
      task={item}
      onComplete={handleComplete}
      onDelete={handleDelete}
      onPress={handleTaskPress}
      showDueDate={true}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={inboxTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingTop: topInset,
          paddingBottom: Platform.OS === "web" ? 84 : 100,
        }}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={
          <View style={[styles.pageHeader, { paddingTop: 8 }]}>
            <Text style={[styles.pageTitle, { color: colors.text }]}>Inbox</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {inboxTasks.length} {inboxTasks.length === 1 ? "task" : "tasks"}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="inbox"
            title="Inbox is empty"
            subtitle="Capture quick thoughts and tasks here"
          />
        }
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        scrollEnabled={!!inboxTasks.length}
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Capture a task..." onAdd={handleQuickAdd} />
      </View>

      {selectedTask && !showProjectPicker && !showDatePicker && (
        <Modal transparent animationType="fade" onRequestClose={() => setSelectedTask(null)}>
          <Pressable style={styles.modalOverlay} onPress={() => setSelectedTask(null)}>
            <Pressable style={[styles.actionSheet, { backgroundColor: colors.surface }]}>
              <Text style={[styles.actionTitle, { color: colors.text }]} numberOfLines={1}>
                {selectedTask.title}
              </Text>
              <View style={[styles.actionDivider, { backgroundColor: colors.border }]} />
              <Pressable
                style={styles.actionRow}
                onPress={() => {
                  setShowProjectPicker(true);
                }}
              >
                <Feather name="folder" size={20} color={accent} />
                <Text style={[styles.actionText, { color: colors.text }]}>Assign to Project</Text>
              </Pressable>
              <Pressable
                style={styles.actionRow}
                onPress={() => {
                  setPickerDate(selectedTask.dueDate ? new Date(selectedTask.dueDate) : new Date());
                  setShowDatePicker(true);
                }}
              >
                <Feather name="calendar" size={20} color={accent} />
                <Text style={[styles.actionText, { color: colors.text }]}>Set Due Date</Text>
              </Pressable>
              {selectedTask.dueDate && (
                <Pressable
                  style={styles.actionRow}
                  onPress={async () => {
                    await updateTask(selectedTask.id, { dueDate: null });
                    setSelectedTask(null);
                  }}
                >
                  <Feather name="x-circle" size={20} color={colors.destructive} />
                  <Text style={[styles.actionText, { color: colors.destructive }]}>Remove Due Date</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.actionRow}
                onPress={() => {
                  handleComplete(selectedTask.id);
                  setSelectedTask(null);
                }}
              >
                <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                <Text style={[styles.actionText, { color: colors.text }]}>Complete</Text>
              </Pressable>
              <Pressable
                style={styles.actionRow}
                onPress={() => {
                  Alert.alert("Delete Task", `Delete "${selectedTask.title}"?`, [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => {
                        handleDelete(selectedTask.id);
                        setSelectedTask(null);
                      },
                    },
                  ]);
                }}
              >
                <Feather name="trash-2" size={20} color={colors.destructive} />
                <Text style={[styles.actionText, { color: colors.destructive }]}>Delete</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {showProjectPicker && (
        <Modal transparent animationType="fade" onRequestClose={() => setShowProjectPicker(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowProjectPicker(false)}>
            <Pressable style={[styles.actionSheet, { backgroundColor: colors.surface }]}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>Assign to Project</Text>
              <View style={[styles.actionDivider, { backgroundColor: colors.border }]} />
              <Pressable
                style={styles.actionRow}
                onPress={() => handleAssignProject(null)}
              >
                <Feather name="inbox" size={20} color={colors.textSecondary} />
                <Text style={[styles.actionText, { color: colors.text }]}>No Project (Inbox)</Text>
              </Pressable>
              {projects.map((project) => (
                <Pressable
                  key={project.id}
                  style={styles.actionRow}
                  onPress={() => handleAssignProject(project.id)}
                >
                  <Text style={styles.projectEmoji}>{project.emoji}</Text>
                  <Text style={[styles.actionText, { color: colors.text }]}>{project.name}</Text>
                </Pressable>
              ))}
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {showDatePicker && (
        <Modal transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowDatePicker(false)}>
            <Pressable style={[styles.datePickerSheet, { backgroundColor: colors.surface }]}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>Set Due Date</Text>
              <DateTimePicker
                value={pickerDate}
                mode="date"
                display="spinner"
                onChange={(_, date) => {
                  if (date) setPickerDate(date);
                }}
                textColor={colors.text}
                themeVariant={isDark ? "dark" : "light"}
              />
              <View style={styles.datePickerButtons}>
                <Pressable
                  style={[styles.dateButton, { backgroundColor: colors.surfaceSecondary }]}
                  onPress={() => setShowDatePicker(false)}
                >
                  <Text style={[styles.dateButtonText, { color: colors.text }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.dateButton, { backgroundColor: accent }]}
                  onPress={() => handleSetDueDate(pickerDate)}
                >
                  <Text style={[styles.dateButtonText, { color: "#fff" }]}>Done</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHeader: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 54,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  actionSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  actionTitle: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 8,
  },
  actionDivider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 14,
  },
  actionText: {
    fontSize: 16,
  },
  projectEmoji: {
    fontSize: 20,
    width: 24,
    textAlign: "center",
  },
  datePickerSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  datePickerButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  dateButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  dateButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
