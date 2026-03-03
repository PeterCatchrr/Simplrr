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
  showDueDate?: boolean;
  showProject?: boolean;
  projectName?: string;
  isPriority?: boolean;
  backgroundColor?: string;
}

export function TaskRow({
  task,
  onComplete,
  onDelete,
  onPress,
  onToggleFocus,
  showDueDate = true,
  projectName,
  isPriority = false,
  backgroundColor,
}: TaskRowProps) {
  const { colors, accent, star: starColor, isDark } = useTheme();
  const router = useRouter();
  const translateX = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(1)).current;
  const rowScale = useRef(new Animated.Value(1)).current;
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
            damping: 22,
            stiffness: 200,
            mass: 0.8,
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
            damping: 22,
            stiffness: 200,
            mass: 0.8,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            damping: 22,
            stiffness: 200,
            mass: 0.8,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const handleCheckPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.spring(checkScale, {
        toValue: 0.75,
        damping: 14,
        stiffness: 400,
        mass: 0.5,
        useNativeDriver: true,
      }),
      Animated.spring(checkScale, {
        toValue: 1,
        damping: 10,
        stiffness: 250,
        mass: 0.5,
        useNativeDriver: true,
      }),
    ]).start();
    Animated.sequence([
      Animated.spring(rowScale, {
        toValue: 0.98,
        damping: 16,
        stiffness: 300,
        mass: 0.5,
        useNativeDriver: true,
      }),
      Animated.spring(rowScale, {
        toValue: 1,
        damping: 12,
        stiffness: 200,
        mass: 0.5,
        useNativeDriver: true,
      }),
    ]).start();
    onComplete(task.id);
  };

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

  const swipeBgOpacity = translateX.interpolate({
    inputRange: [-80, -2, 0, 2, 80],
    outputRange: [1, 1, 0, 1, 1],
    extrapolate: "clamp",
  });

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: rowScale }] }]}>
      <Animated.View style={[styles.swipeBackground, { backgroundColor: colors.success, opacity: swipeBgOpacity }]}>
        <Ionicons name="checkmark" size={22} color="#fff" style={styles.swipeIconLeft} />
      </Animated.View>
      <Animated.View style={[styles.swipeBackground, styles.swipeBackgroundRight, { backgroundColor: colors.destructive, opacity: swipeBgOpacity }]}>
        <Feather name="trash-2" size={20} color="#fff" style={styles.swipeIconRight} />
      </Animated.View>
      <View style={[styles.row, { backgroundColor: backgroundColor ?? colors.surface }]}>
        <Animated.View
          style={[
            styles.rowInner,
            { transform: [{ translateX }] },
          ]}
          {...panResponder.panHandlers}
        >
          <Pressable
            onPress={handleCheckPress}
            style={styles.checkButton}
            hitSlop={16}
          >
            <Animated.View
              style={[
                styles.checkbox,
                {
                  borderColor: isCompleted ? accent : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"),
                  backgroundColor: isCompleted ? accent : "transparent",
                  transform: [{ scale: checkScale }],
                },
              ]}
            >
              {isCompleted && <Ionicons name="checkmark" size={13} color="#fff" />}
            </Animated.View>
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
            {(showDueDate && task.dueDate || projectName) && (
              <View style={styles.meta}>
                {showDueDate && task.dueDate && (
                  <View style={styles.metaItem}>
                    <Feather
                      name="calendar"
                      size={11}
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
                    <Feather name="folder" size={11} color={colors.textSecondary} />
                    <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                      {projectName}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </Pressable>

        </Animated.View>
        {onToggleFocus && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onToggleFocus(task.id);
            }}
            style={styles.focusButton}
            hitSlop={16}
          >
            <Ionicons
              name={task.isFocus ? "star" : "star-outline"}
              size={22}
              color={task.isFocus ? starColor : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)")}
            />
          </Pressable>
        )}
        <Pressable
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            onDelete(task.id);
          }}
          style={styles.deleteButton}
          hitSlop={16}
        >
          <Feather name="x" size={17} color={isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)"} />
        </Pressable>
      </View>
    </Animated.View>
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
    marginLeft: 24,
  },
  swipeIconRight: {
    marginRight: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 4,
  },
  rowInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 4,
  },
  checkButton: {
    marginRight: 12,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  meta: {
    flexDirection: "row",
    marginTop: 3,
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    letterSpacing: -0.1,
  },
  focusButton: {
    padding: 8,
  },

  deleteButton: {
    padding: 8,
  },
});
