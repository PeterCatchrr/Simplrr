import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  Modal,
  FlatList,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { Task, Subtask, Project, Tag } from "@/types";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, accent, star } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    tasks,
    projects,
    tags,
    updateTask,
    deleteTask,
    completeTask,
    uncompleteTask,
    toggleImportant,
    getSubtasks,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    createTag,
    refreshAll,
  } = useData();

  const [task, setTask] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showListPicker, setShowListPicker] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [showNewTag, setShowNewTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#0760FB");

  useEffect(() => {
    const found = tasks.find((t) => t.id === id);
    if (found) {
      setTask(found);
      setTitle(found.title);
      setNotes(found.notes || "");
    }
  }, [tasks, id]);

  const loadSubtasks = useCallback(async () => {
    if (!id) return;
    const subs = await getSubtasks(id);
    setSubtasks(subs);
  }, [id, getSubtasks]);

  useEffect(() => {
    loadSubtasks();
  }, [loadSubtasks]);

  const autoSaveTitle = useCallback(
    async (newTitle: string) => {
      if (!id || !newTitle.trim()) return;
      await updateTask(id, { title: newTitle.trim() });
    },
    [id, updateTask]
  );

  const autoSaveNotes = useCallback(
    async (newNotes: string) => {
      if (!id) return;
      await updateTask(id, { notes: newNotes });
    },
    [id, updateTask]
  );

  const handleToggleComplete = async () => {
    if (!task) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (task.completedAt) {
      await uncompleteTask(task.id);
    } else {
      await completeTask(task.id);
    }
  };

  const handleToggleImportant = async () => {
    if (!task) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleImportant(task.id);
  };

  const handleToggleFocus = async () => {
    if (!task) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateTask(task.id, { isFocus: !task.isFocus });
  };

  const handleSetDueDate = async (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (!task || !selectedDate) return;
    await updateTask(task.id, { dueDate: selectedDate.getTime() });
  };

  const handleClearDueDate = async () => {
    if (!task) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateTask(task.id, { dueDate: null });
    setShowDatePicker(false);
  };

  const handleMoveToList = async (projectId: string | null) => {
    if (!task) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateTask(task.id, { projectId });
    setShowListPicker(false);
  };

  const handleToggleTag = async (tagId: string) => {
    if (!task) return;
    Haptics.selectionAsync();
    const currentTags = task.tags || [];
    const newTags = currentTags.includes(tagId)
      ? currentTags.filter((t) => t !== tagId)
      : [...currentTags, tagId];
    await updateTask(task.id, { tags: newTags });
  };

  const handleAddSubtask = async () => {
    if (!id || !newSubtaskTitle.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await createSubtask(newSubtaskTitle.trim(), id);
    setNewSubtaskTitle("");
    await loadSubtasks();
  };

  const handleToggleSubtask = async (subtaskId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleSubtask(subtaskId);
    await loadSubtasks();
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await deleteSubtask(subtaskId);
    await loadSubtasks();
  };

  const handleDeleteTask = () => {
    if (!task) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert("Delete Task", `Are you sure you want to delete "${task.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteTask(task.id);
          router.back();
        },
      },
    ]);
  };

  const formatCreatedDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDueDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  if (!task) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading...</Text>
      </View>
    );
  }

  const isCompleted = !!task.completedAt;
  const currentProject = projects.find((p) => p.id === task.projectId);
  const taskTags = (task.tags || []).map((tagId) => tags.find((t) => t.id === tagId)).filter(Boolean) as Tag[];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Pressable onPress={handleToggleComplete} hitSlop={8} style={styles.completionButton}>
            <View
              style={[
                styles.completionCircle,
                {
                  borderColor: isCompleted ? accent : colors.textSecondary,
                  backgroundColor: isCompleted ? accent : "transparent",
                },
              ]}
            >
              {isCompleted && <Ionicons name="checkmark" size={18} color="#fff" />}
            </View>
          </Pressable>

          <TextInput
            style={[
              styles.titleInput,
              {
                color: isCompleted ? colors.textSecondary : colors.text,
                textDecorationLine: isCompleted ? "line-through" : "none",
              },
            ]}
            value={title}
            onChangeText={setTitle}
            onBlur={() => autoSaveTitle(title)}
            placeholder="Task title"
            placeholderTextColor={colors.textSecondary}
            multiline
          />

          <Pressable onPress={handleToggleImportant} hitSlop={8} style={styles.starButton}>
            <Ionicons
              name={task.isImportant ? "star" : "star-outline"}
              size={24}
              color={task.isImportant ? star : colors.textSecondary}
            />
          </Pressable>
        </View>

        {taskTags.length > 0 && (
          <View style={styles.tagPills}>
            {taskTags.map((tag) => (
              <View key={tag.id} style={[styles.tagPill, { backgroundColor: tag.color + "20" }]}>
                <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
                <Text style={[styles.tagPillText, { color: tag.color }]}>{tag.name}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.subtaskSection}>
          <Pressable
            style={styles.addStepRow}
            onPress={() => {}}
          >
            <Ionicons name="add" size={20} color={accent} />
            <TextInput
              style={[styles.addStepInput, { color: colors.text }]}
              value={newSubtaskTitle}
              onChangeText={setNewSubtaskTitle}
              placeholder="Add Task"
              placeholderTextColor={accent}
              onSubmitEditing={handleAddSubtask}
              returnKeyType="done"
            />
          </Pressable>

          {subtasks.map((subtask) => (
            <View key={subtask.id} style={styles.subtaskRow}>
              <Pressable onPress={() => handleToggleSubtask(subtask.id)} hitSlop={6}>
                <View
                  style={[
                    styles.subtaskCheckbox,
                    {
                      borderColor: subtask.isDone ? accent : colors.textSecondary,
                      backgroundColor: subtask.isDone ? accent : "transparent",
                    },
                  ]}
                >
                  {subtask.isDone && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
              </Pressable>
              <Text
                style={[
                  styles.subtaskTitle,
                  {
                    color: subtask.isDone ? colors.textSecondary : colors.text,
                    textDecorationLine: subtask.isDone ? "line-through" : "none",
                  },
                ]}
                numberOfLines={2}
              >
                {subtask.title}
              </Text>
              <Pressable onPress={() => handleDeleteSubtask(subtask.id)} hitSlop={8}>
                <Feather name="x" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
          ))}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Pressable
          style={styles.actionRow}
          onPress={handleToggleFocus}
        >
          <Ionicons
            name={task.isFocus ? "sunny" : "sunny-outline"}
            size={22}
            color={task.isFocus ? accent : colors.textSecondary}
          />
          <Text
            style={[
              styles.actionLabel,
              { color: task.isFocus ? accent : colors.text },
            ]}
          >
            {task.isFocus ? "Added to My Day" : "Add to My Day"}
          </Text>
        </Pressable>

        <Pressable
          style={styles.actionRow}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowDatePicker(true);
          }}
        >
          <Feather
            name="calendar"
            size={20}
            color={task.dueDate ? accent : colors.textSecondary}
          />
          <Text
            style={[
              styles.actionLabel,
              { color: task.dueDate ? accent : colors.text },
            ]}
          >
            {task.dueDate ? formatDueDate(task.dueDate) : "Add Due Date"}
          </Text>
          {task.dueDate && (
            <Pressable onPress={handleClearDueDate} hitSlop={8} style={styles.clearButton}>
              <Feather name="x" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
        </Pressable>

        <Pressable
          style={styles.actionRow}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowListPicker(true);
          }}
        >
          <Feather
            name="list"
            size={20}
            color={currentProject ? accent : colors.textSecondary}
          />
          <Text
            style={[
              styles.actionLabel,
              { color: currentProject ? accent : colors.text },
            ]}
          >
            {currentProject ? currentProject.name : "Move to List"}
          </Text>
        </Pressable>

        <Pressable
          style={styles.actionRow}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowTagPicker(true);
          }}
        >
          <Feather
            name="tag"
            size={20}
            color={taskTags.length > 0 ? accent : colors.textSecondary}
          />
          <Text
            style={[
              styles.actionLabel,
              { color: taskTags.length > 0 ? accent : colors.text },
            ]}
          >
            {taskTags.length > 0 ? `${taskTags.length} tag${taskTags.length > 1 ? "s" : ""}` : "Add Tags"}
          </Text>
        </Pressable>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.notesSection}>
          <Text style={[styles.notesLabel, { color: colors.textSecondary }]}>Notes</Text>
          <TextInput
            style={[
              styles.notesInput,
              {
                color: colors.text,
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            value={notes}
            onChangeText={setNotes}
            onBlur={() => autoSaveNotes(notes)}
            placeholder="Add a note..."
            placeholderTextColor={colors.textSecondary}
            multiline
            textAlignVertical="top"
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.footerRow}>
          <Text style={[styles.createdText, { color: colors.textSecondary }]}>
            Created {formatCreatedDate(task.createdAt)}
          </Text>
          <Pressable onPress={handleDeleteTask} hitSlop={8}>
            <Feather name="trash-2" size={20} color={colors.destructive} />
          </Pressable>
        </View>
      </ScrollView>

      {showDatePicker && (
        Platform.OS === "web" ? (
          <Modal transparent animationType="slide">
            <View style={styles.pickerOverlay}>
              <View style={[styles.pickerSheet, { backgroundColor: colors.surface }]}>
                <View style={styles.pickerHeader}>
                  <Pressable onPress={handleClearDueDate}>
                    <Text style={[styles.pickerAction, { color: colors.destructive }]}>Clear</Text>
                  </Pressable>
                  <Text style={[styles.pickerTitle, { color: colors.text }]}>Due Date</Text>
                  <Pressable onPress={() => setShowDatePicker(false)}>
                    <Text style={[styles.pickerAction, { color: accent }]}>Done</Text>
                  </Pressable>
                </View>
                <View style={styles.webDatePickerWrap}>
                  <input
                    type="date"
                    value={task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]}
                    onChange={(e: any) => {
                      const val = e.target.value;
                      if (val) {
                        const parts = val.split("-");
                        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]), 12, 0, 0);
                        handleSetDueDate(null, d);
                      }
                    }}
                    style={{
                      fontSize: 18,
                      padding: 12,
                      borderRadius: 12,
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.surfaceSecondary,
                      color: colors.text,
                      width: "100%",
                      fontFamily: "inherit",
                    }}
                  />
                </View>
              </View>
            </View>
          </Modal>
        ) : Platform.OS === "ios" ? (
          <Modal transparent animationType="slide">
            <View style={styles.pickerOverlay}>
              <View style={[styles.pickerSheet, { backgroundColor: colors.surface }]}>
                <View style={styles.pickerHeader}>
                  <Pressable onPress={handleClearDueDate}>
                    <Text style={[styles.pickerAction, { color: colors.destructive }]}>Clear</Text>
                  </Pressable>
                  <Text style={[styles.pickerTitle, { color: colors.text }]}>Due Date</Text>
                  <Pressable onPress={() => setShowDatePicker(false)}>
                    <Text style={[styles.pickerAction, { color: accent }]}>Done</Text>
                  </Pressable>
                </View>
                <DateTimePicker
                  value={task.dueDate ? new Date(task.dueDate) : new Date()}
                  mode="date"
                  display="spinner"
                  onChange={handleSetDueDate}
                  textColor={colors.text}
                />
              </View>
            </View>
          </Modal>
        ) : (
          <DateTimePicker
            value={task.dueDate ? new Date(task.dueDate) : new Date()}
            mode="date"
            display="default"
            onChange={handleSetDueDate}
          />
        )
      )}

      <Modal visible={showListPicker} transparent animationType="slide">
        <View style={styles.pickerOverlay}>
          <View style={[styles.pickerSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.pickerHeader}>
              <View />
              <Text style={[styles.pickerTitle, { color: colors.text }]}>Move to List</Text>
              <Pressable onPress={() => setShowListPicker(false)}>
                <Text style={[styles.pickerAction, { color: accent }]}>Done</Text>
              </Pressable>
            </View>
            <Pressable
              style={[
                styles.listPickerRow,
                !task.projectId && { backgroundColor: accent + "15" },
              ]}
              onPress={() => handleMoveToList(null)}
            >
              <Feather name="inbox" size={20} color={colors.textSecondary} />
              <Text style={[styles.listPickerText, { color: colors.text }]}>Inbox</Text>
              {!task.projectId && <Ionicons name="checkmark" size={20} color={accent} />}
            </Pressable>
            {projects.map((project) => (
              <Pressable
                key={project.id}
                style={[
                  styles.listPickerRow,
                  task.projectId === project.id && { backgroundColor: accent + "15" },
                ]}
                onPress={() => handleMoveToList(project.id)}
              >
                <View style={[styles.listColorDot, { backgroundColor: project.color || accent }]} />
                <Text style={[styles.listPickerText, { color: colors.text }]}>{project.name}</Text>
                {task.projectId === project.id && <Ionicons name="checkmark" size={20} color={accent} />}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <Modal visible={showTagPicker} transparent animationType="slide">
        <View style={styles.pickerOverlay}>
          <View style={[styles.pickerSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.pickerHeader}>
              <View />
              <Text style={[styles.pickerTitle, { color: colors.text }]}>Tags</Text>
              <Pressable onPress={() => setShowTagPicker(false)}>
                <Text style={[styles.pickerAction, { color: accent }]}>Done</Text>
              </Pressable>
            </View>
            {tags.map((tag) => {
              const isSelected = (task.tags || []).includes(tag.id);
              return (
                <Pressable
                  key={tag.id}
                  style={[
                    styles.tagPickerRow,
                    isSelected && { backgroundColor: tag.color + "15" },
                  ]}
                  onPress={() => handleToggleTag(tag.id)}
                >
                  <View style={[styles.tagDotLarge, { backgroundColor: tag.color }]} />
                  <Text style={[styles.tagPickerText, { color: colors.text }]}>{tag.name}</Text>
                  {isSelected && <Ionicons name="checkmark" size={20} color={tag.color} />}
                </Pressable>
              );
            })}
            {showNewTag ? (
              <View style={styles.newTagSection}>
                <TextInput
                  style={[styles.newTagInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
                  placeholder="Tag name"
                  placeholderTextColor={colors.textSecondary}
                  value={newTagName}
                  onChangeText={setNewTagName}
                  autoFocus
                />
                <View style={styles.newTagColors}>
                  {["#0760FB", "#7159FF", "#FF5D39", "#FFC734", "#34C759", "#FF9500", "#8E8E93", "#00C7BE"].map((c) => (
                    <Pressable key={c} onPress={() => setNewTagColor(c)}>
                      <View style={[styles.newTagColorDot, { backgroundColor: c }, newTagColor === c && styles.newTagColorSelected]} />
                    </Pressable>
                  ))}
                </View>
                <View style={styles.newTagButtons}>
                  <Pressable onPress={() => { setShowNewTag(false); setNewTagName(""); }}>
                    <Text style={[styles.newTagCancel, { color: colors.textSecondary }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      if (!newTagName.trim()) return;
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      const tag = await createTag(newTagName.trim(), newTagColor);
                      if (task) await handleToggleTag(tag.id);
                      setNewTagName("");
                      setShowNewTag(false);
                    }}
                  >
                    <Text style={[styles.newTagCreate, { color: accent, opacity: newTagName.trim() ? 1 : 0.4 }]}>Create</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                style={styles.tagPickerRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowNewTag(true);
                }}
              >
                <Ionicons name="add-circle-outline" size={20} color={accent} />
                <Text style={[styles.tagPickerText, { color: accent }]}>New Tag</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    gap: 12,
  },
  completionButton: {
    paddingTop: 4,
  },
  completionCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  titleInput: {
    flex: 1,
    fontSize: 22,
    fontFamily: "Outfit_600SemiBold",
    lineHeight: 28,
    paddingVertical: 0,
  },
  starButton: {
    paddingTop: 4,
  },
  tagPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
    paddingLeft: 40,
  },
  tagPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  tagDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tagPillText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
  },
  subtaskSection: {
    marginBottom: 8,
    paddingLeft: 40,
  },
  addStepRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 8,
  },
  addStepInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    paddingVertical: 0,
  },
  subtaskRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 10,
  },
  subtaskCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  subtaskTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 4,
    gap: 14,
  },
  actionLabel: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  clearButton: {
    padding: 4,
  },
  notesSection: {
    marginVertical: 8,
  },
  notesLabel: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  notesInput: {
    minHeight: 100,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    lineHeight: 22,
    borderWidth: 1,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
  },
  createdText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    maxHeight: "60%",
  },
  webDatePickerWrap: {
    padding: 20,
    alignItems: "center",
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  pickerTitle: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
  },
  pickerAction: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  listPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 12,
  },
  listPickerText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  listColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  tagPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 12,
  },
  tagDotLarge: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  tagPickerText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  emptyTags: {
    padding: 24,
    alignItems: "center",
  },
  emptyTagsText: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  newTagSection: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  newTagInput: {
    height: 44,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
  },
  newTagColors: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  newTagColorDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  newTagColorSelected: {
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  newTagButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 20,
  },
  newTagCancel: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    paddingVertical: 4,
  },
  newTagCreate: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    paddingVertical: 4,
  },
});
