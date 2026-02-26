import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  Platform,
  Alert,
  Pressable,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { InspirationCard } from "@/components/InspirationCard";
import { TaskRow } from "@/components/TaskRow";
import { EmptyState } from "@/components/EmptyState";
import { Task } from "@/types";

export default function TodayScreen() {
  const { colors, accent, star } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    focusTasks,
    todayTasks,
    completeTask,
    deleteTask,
    toggleFocus,
    createTask,
    projects,
  } = useData();

  const [showAddModal, setShowAddModal] = useState(false);
  const [newTaskText, setNewTaskText] = useState("");

  const handleComplete = useCallback(async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeTask(id);
  }, [completeTask]);

  const handleDelete = useCallback(async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await deleteTask(id);
  }, [deleteTask]);

  const handleToggleFocus = useCallback(async (id: string) => {
    const success = await toggleFocus(id);
    if (!success) {
      Alert.alert("Focus Limit", "You can only have 3 focus tasks at a time.");
    }
  }, [toggleFocus]);

  const handleQuickAdd = useCallback(async (title: string) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    await createTask(title, null, today.getTime());
  }, [createTask]);

  const handleFabPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAddModal(true);
  };

  const handleSubmitTask = () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    handleQuickAdd(trimmed);
    setNewTaskText("");
    setShowAddModal(false);
  };

  const getProjectName = (projectId: string | null) => {
    if (!projectId) return undefined;
    const project = projects.find((p) => p.id === projectId);
    return project ? `${project.emoji} ${project.name}` : undefined;
  };

  const sections = [];

  if (focusTasks.length > 0) {
    sections.push({
      title: "Top 3 Focus",
      data: focusTasks,
      type: "focus" as const,
    });
  }

  const activeTodayTasks = todayTasks.filter(
    (t) => !focusTasks.some((f) => f.id === t.id)
  );

  if (activeTodayTasks.length > 0) {
    sections.push({
      title: "Today",
      data: activeTodayTasks,
      type: "today" as const,
    });
  }

  const renderItem = ({ item, section }: { item: Task; section: { type: string } }) => (
    <TaskRow
      task={item}
      onComplete={handleComplete}
      onDelete={handleDelete}
      onToggleFocus={handleToggleFocus}
      showFocusIcon={true}
      projectName={getProjectName(item.projectId)}
    />
  );

  const renderSectionHeader = ({ section }: { section: { title: string; type: string } }) => (
    <View style={[styles.sectionHeader, { backgroundColor: colors.background }]}>
      <View style={styles.sectionTitleRow}>
        {section.type === "focus" && (
          <MaterialCommunityIcons name="target" size={20} color={accent} style={styles.sectionIcon} />
        )}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {section.title}
        </Text>
      </View>
      {section.type === "focus" && (
        <Text style={[styles.sectionCount, { color: colors.textSecondary }]}>
          {focusTasks.length}/3
        </Text>
      )}
    </View>
  );

  const topInset = Platform.OS === "web" ? 67 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          paddingTop: topInset,
          paddingBottom: Platform.OS === "web" ? 84 : 100,
        }}
        ListHeaderComponent={
          <View>
            <View style={[styles.pageHeader, { paddingTop: 8 }]}>
              <View style={styles.titleRow}>
                <Ionicons name="star" size={26} color={star} style={styles.starIcon} />
                <Text style={[styles.pageTitle, { color: colors.text }]}>Today</Text>
              </View>
              <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                {new Date().toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </Text>
            </View>
            <InspirationCard />
          </View>
        }
        ListEmptyComponent={
          sections.length === 0 ? (
            <EmptyState
              icon="sun"
              title="All clear for today"
              subtitle="Add tasks with a due date to see them here"
            />
          ) : null
        }
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
      />

      <Pressable
        onPress={handleFabPress}
        style={[styles.fab, { bottom: (Platform.OS === "web" ? 84 : insets.bottom) + 16 }]}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>

      <Modal
        visible={showAddModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowAddModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>New Task</Text>
              <Pressable onPress={() => setShowAddModal(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.textSecondary}
              value={newTaskText}
              onChangeText={setNewTaskText}
              onSubmitEditing={handleSubmitTask}
              returnKeyType="done"
              autoFocus
            />
            <Pressable
              onPress={handleSubmitTask}
              style={[styles.modalButton, { backgroundColor: accent, opacity: newTaskText.trim().length > 0 ? 1 : 0.5 }]}
              disabled={newTaskText.trim().length === 0}
            >
              <Text style={styles.modalButtonText}>Add to Today</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHeader: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  starIcon: {
    marginRight: 8,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
  },
  dateText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    marginTop: 2,
    marginLeft: 34,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionIcon: {
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
  },
  sectionCount: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 54,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#0760FB",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0760FB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
  },
  modalInput: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    marginBottom: 16,
  },
  modalButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  modalButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
});
