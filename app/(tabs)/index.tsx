import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { InspirationCard } from "@/components/InspirationCard";
import { TaskRow } from "@/components/TaskRow";
import { QuickAddInput } from "@/components/QuickAddInput";
import { EmptyState } from "@/components/EmptyState";
import { Task } from "@/types";

export default function TodayScreen() {
  const { colors, accent } = useTheme();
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

  const handleComplete = useCallback(async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await completeTask(id);
  }, [completeTask]);

  const handleDelete = useCallback(async (id: string) => {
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
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {section.title}
      </Text>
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
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={
          <View>
            <View style={[styles.pageHeader, { paddingTop: 8 }]}>
              <Text style={[styles.pageTitle, { color: colors.text }]}>Today</Text>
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
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Add a task for today..." onAdd={handleQuickAdd} />
      </View>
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
  pageTitle: {
    fontSize: 28,
    fontWeight: "700",
  },
  dateText: {
    fontSize: 14,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  sectionCount: {
    fontSize: 14,
    fontWeight: "500",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 54,
  },
});
