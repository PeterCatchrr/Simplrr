import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  PanResponder,
  Alert,
  Platform,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { Task } from "@/types";

interface TaskRowProps {
  task: Task;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onPress?: (task: Task) => void;
  onToggleFocus?: (id: string) => void;
  showFocusIcon?: boolean;
  showDueDate?: boolean;
  showProject?: boolean;
  projectName?: string;
  isPriority?: boolean;
}

export function TaskRow({
  task,
  onComplete,
  onDelete,
  onPress,
  onToggleFocus,
  showFocusIcon = false,
  showDueDate = true,
  projectName,
  isPriority = false,
}: TaskRowProps) {
  const { colors, accent, star: starColor } = useTheme();
  const router = useRouter();
  const translateX = useRef(new Animated.Value(0)).current;
  const isCompleted = !!task.completedAt;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 15,
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 80) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onComplete(task.id);
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        } else if (gestureState.dx < -80) {
          Alert.alert("Delete Task", `Delete "${task.title}"?`, [
            { text: "Cancel", style: "cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: () => onDelete(task.id),
            },
          ]);
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const isOverdue = task.dueDate && task.dueDate < Date.now() && !isCompleted;
  const overdueColor = colors.textSecondary;

  const formatDueDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.swipeBackground, { backgroundColor: colors.success }]}>
        <Ionicons name="checkmark" size={22} color="#fff" style={styles.swipeIconLeft} />
      </View>
      <View style={[styles.swipeBackground, styles.swipeBackgroundRight, { backgroundColor: colors.destructive }]}>
        <Feather name="trash-2" size={20} color="#fff" style={styles.swipeIconRight} />
      </View>
      <View style={[styles.row, { backgroundColor: colors.surface }]}>
        <Animated.View
          style={[
            styles.rowInner,
            { transform: [{ translateX }] },
          ]}
          {...panResponder.panHandlers}
        >
          {isPriority && (
            <View style={[styles.priorityDot, { backgroundColor: accent }]} />
          )}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onComplete(task.id);
            }}
            style={styles.checkButton}
            hitSlop={8}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: isCompleted ? accent : colors.textSecondary,
                  backgroundColor: isCompleted ? accent : "transparent",
                },
              ]}
            >
              {isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
          </Pressable>

          <Pressable
            style={styles.content}
            onPress={() => {
              if (onPress) {
                onPress(task);
              } else {
                router.push(`/task/${task.id}`);
              }
            }}
          >
            <Text
              style={[
                styles.title,
                {
                  color: isCompleted ? colors.textSecondary : colors.text,
                  textDecorationLine: isCompleted ? "line-through" : "none",
                },
              ]}
              numberOfLines={2}
            >
              {task.title}
            </Text>
            <View style={styles.meta}>
              {showDueDate && task.dueDate && (
                <View style={styles.metaItem}>
                  <Feather
                    name="calendar"
                    size={12}
                    color={isOverdue ? overdueColor : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.metaText,
                      { color: isOverdue ? overdueColor : colors.textSecondary },
                    ]}
                  >
                    {formatDueDate(task.dueDate)}
                  </Text>
                </View>
              )}
              {projectName && (
                <View style={styles.metaItem}>
                  <Feather name="folder" size={12} color={colors.textSecondary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {projectName}
                  </Text>
                </View>
              )}
            </View>
          </Pressable>

          {showFocusIcon && onToggleFocus && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onToggleFocus(task.id);
              }}
              style={styles.focusButton}
              hitSlop={8}
            >
              <Ionicons
                name={task.isFocus ? "star" : "star-outline"}
                size={20}
                color={task.isFocus ? starColor : colors.textSecondary}
              />
            </Pressable>
          )}
        </Animated.View>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            Alert.alert("Delete Task", `Delete "${task.title}"?`, [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => onDelete(task.id),
              },
            ]);
          }}
          style={styles.deleteButton}
          hitSlop={8}
        >
          <Feather name="x" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
  },
  swipeBackground: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: "center",
  },
  swipeBackgroundRight: {
    alignItems: "flex-end",
  },
  swipeIconLeft: {
    marginLeft: 20,
  },
  swipeIconRight: {
    marginRight: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 8,
  },
  rowInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 4,
  },
  checkButton: {
    marginRight: 14,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    lineHeight: 22,
  },
  meta: {
    flexDirection: "row",
    marginTop: 4,
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
  },
  focusButton: {
    marginLeft: 12,
    padding: 4,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  deleteButton: {
    marginLeft: 8,
    padding: 4,
    opacity: 0.6,
  },
});
