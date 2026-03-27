import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Task } from "@/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function isSameDay(d1: Date, d2: Date) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

export default function CalendarScreen() {
  const { colors, accent } = useTheme();
  const { tasks, projects, completeTask, createTask } = useData();
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState(today);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [addingTask, setAddingTask] = useState(false);

  const tasksWithDates = useMemo(() => {
    return tasks.filter((t) => t.dueDate && !t.completedAt);
  }, [tasks]);

  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasksWithDates.forEach((t) => {
      const d = new Date(t.dueDate!);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return map;
  }, [tasksWithDates]);

  const selectedDateKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const selectedTasks = tasksByDate[selectedDateKey] || [];

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  const calendarDays: (number | null)[] = useMemo(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    while (days.length % 7 !== 0) days.push(null);
    return days;
  }, [firstDay, daysInMonth]);

  const goToPrevMonth = () => {
    Haptics.selectionAsync();
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const goToNextMonth = () => {
    Haptics.selectionAsync();
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const goToToday = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
    setSelectedDate(today);
  };

  const handleDayPress = (day: number) => {
    Haptics.selectionAsync();
    setSelectedDate(new Date(currentYear, currentMonth, day));
  };

  const handleTaskPress = useCallback((task: Task) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/task/[id]", params: { id: task.id } });
  }, []);

  const handleComplete = useCallback(async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeTask(id);
  }, [completeTask]);

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    setAddingTask(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const dueDate = new Date(currentYear, currentMonth, selectedDate.getDate()).getTime();
    await createTask(newTaskTitle.trim(), null, dueDate);
    setNewTaskTitle("");
    setAddingTask(false);
    setShowAddModal(false);
  };

  const getProjectName = (projectId: string | null) => {
    if (!projectId) return "Inbox";
    const p = projects.find((pr) => pr.id === projectId);
    return p ? p.name : "Inbox";
  };

  const getProjectColor = (projectId: string | null) => {
    if (!projectId) return accent;
    const p = projects.find((pr) => pr.id === projectId);
    return p?.color || accent;
  };

  const isToday = isSameDay(selectedDate, today);
  const selectedDateLabel = isToday
    ? "Today"
    : selectedDate.toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      });

  const topInset = Platform.OS === "web" ? 67 : 0;

  return (
    <ScreenBackground>
      <View style={{ flex: 1, paddingTop: topInset }}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.monthTitle, { color: colors.text }]}>
              {MONTHS[currentMonth]} {currentYear}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable onPress={goToToday} style={styles.todayBtn} hitSlop={8}>
              <Text style={[styles.todayBtnText, { color: accent }]}>Today</Text>
            </Pressable>
            <Pressable onPress={goToPrevMonth} hitSlop={10}>
              <Feather name="chevron-left" size={24} color={colors.text} />
            </Pressable>
            <Pressable onPress={goToNextMonth} hitSlop={10}>
              <Feather name="chevron-right" size={24} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.weekRow}>
          {DAYS.map((d) => (
            <View key={d} style={styles.weekCell}>
              <Text style={[styles.weekLabel, { color: colors.textSecondary }]}>{d}</Text>
            </View>
          ))}
        </View>

        <View style={styles.calendarGrid}>
          {calendarDays.map((day, i) => {
            if (day === null) {
              return <View key={`empty-${i}`} style={styles.dayCell} />;
            }
            const date = new Date(currentYear, currentMonth, day);
            const isSelected = isSameDay(date, selectedDate);
            const isTodayDate = isSameDay(date, today);
            const dateKey = `${currentYear}-${currentMonth}-${day}`;
            const hasTasks = !!tasksByDate[dateKey];

            return (
              <Pressable
                key={`day-${day}`}
                style={styles.dayCell}
                onPress={() => handleDayPress(day)}
              >
                <View
                  style={[
                    styles.dayCircle,
                    isSelected && { backgroundColor: accent },
                    isTodayDate && !isSelected && { borderWidth: 1.5, borderColor: accent },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: isSelected ? "#fff" : colors.text },
                      isTodayDate && !isSelected && { color: accent, fontFamily: "Outfit_700Bold" },
                    ]}
                  >
                    {day}
                  </Text>
                </View>
                {hasTasks && (
                  <View
                    style={[
                      styles.taskDot,
                      { backgroundColor: isSelected ? accent : accent },
                    ]}
                  />
                )}
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.selectedHeader}>
          <Text style={[styles.selectedDateLabel, { color: colors.text }]}>{selectedDateLabel}</Text>
          <View style={styles.selectedHeaderRight}>
            <Text style={[styles.taskCountLabel, { color: colors.textSecondary }]}>
              {selectedTasks.length} {selectedTasks.length === 1 ? "task" : "tasks"}
            </Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setNewTaskTitle("");
                setShowAddModal(true);
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.addBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Feather name="plus-circle" size={22} color={accent} />
            </Pressable>
          </View>
        </View>

        <FlatList
          data={selectedTasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 40 }}
          scrollEnabled={!!selectedTasks.length}
          ListEmptyComponent={
            <View style={styles.emptyDay}>
              <Ionicons name="checkmark-circle-outline" size={36} color={colors.surfaceSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nothing scheduled
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={[styles.taskRow, { backgroundColor: "transparent" }]}
              onPress={() => handleTaskPress(item)}
            >
              <Pressable
                style={[styles.taskCheck, { borderColor: getProjectColor(item.projectId) }]}
                onPress={() => handleComplete(item.id)}
                hitSlop={8}
              >
                {item.completedAt && <Ionicons name="checkmark" size={12} color="#fff" />}
              </Pressable>
              <View style={styles.taskContent}>
                <Text style={[styles.taskTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.taskProject, { color: colors.textSecondary }]}>
                  {getProjectName(item.projectId)}
                </Text>
              </View>
              {item.isImportant && (
                <Ionicons name="star" size={16} color={colors.star} />
              )}
              <Feather name="chevron-right" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
          ItemSeparatorComponent={() => (
            <View style={[styles.taskSep, { backgroundColor: colors.border }]} />
          )}
        />
      </View>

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
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setShowAddModal(false)} />
          <View style={[styles.addModal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.addModalTitle, { color: colors.text }]}>
              New Task — {selectedDateLabel}
            </Text>
            <TextInput
              style={[styles.addModalInput, {
                backgroundColor: colors.surfaceSecondary,
                color: colors.text,
                borderColor: colors.border,
              }]}
              placeholder="Task title"
              placeholderTextColor={colors.textSecondary}
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleAddTask}
            />
            <View style={styles.addModalButtons}>
              <Pressable
                style={[styles.addModalCancel, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={[styles.addModalCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.addModalConfirm, { backgroundColor: accent, opacity: newTaskTitle.trim() ? 1 : 0.4 }]}
                onPress={handleAddTask}
                disabled={!newTaskTitle.trim() || addingTask}
              >
                <Text style={styles.addModalConfirmText}>{addingTask ? "Adding…" : "Add Task"}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerLeft: {},
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  monthTitle: {
    fontSize: 22,
    fontFamily: "Outfit_700Bold",
  },
  todayBtn: {
    marginRight: 4,
  },
  todayBtnText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },
  weekRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  weekCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
  },
  weekLabel: {
    fontSize: 11,
    fontFamily: "Outfit_700Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },
  taskDot: {
    position: "absolute",
    bottom: 4,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
  },
  selectedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  selectedHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  selectedDateLabel: {
    fontSize: 17,
    fontFamily: "Outfit_700Bold",
    letterSpacing: -0.3,
  },
  taskCountLabel: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
  },
  addBtn: {},
  emptyDay: {
    alignItems: "center",
    paddingTop: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
  },
  taskCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    letterSpacing: -0.2,
  },
  taskProject: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    marginTop: 1,
  },
  taskSep: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 54,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  addModal: {
    width: "84%",
    borderRadius: 20,
    padding: 24,
    gap: 16,
  },
  addModalTitle: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    textAlign: "center",
  },
  addModalInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
  },
  addModalButtons: {
    flexDirection: "row",
    gap: 10,
  },
  addModalCancel: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  addModalCancelText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },
  addModalConfirm: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  addModalConfirmText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: "#fff",
  },
});
