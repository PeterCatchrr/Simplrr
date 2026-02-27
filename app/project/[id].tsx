import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  Platform,
  ScrollView,
  Image,
  Alert,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { BlurView } from "expo-blur";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { QuickAddInput } from "@/components/QuickAddInput";
import { Task, Project } from "@/types";

const BG_SOLID_COLORS = [
  { key: null, label: "Default", color: null },
  { key: "solid-softblue", label: "Soft Blue", color: "#E8F0FE" },
  { key: "solid-softgreen", label: "Soft Green", color: "#E6F4EA" },
  { key: "solid-softpink", label: "Soft Pink", color: "#FCE4EC" },
  { key: "solid-softpurple", label: "Soft Purple", color: "#EDE7F6" },
  { key: "solid-softorange", label: "Soft Orange", color: "#FFF3E0" },
  { key: "solid-softgray", label: "Soft Gray", color: "#F5F5F5" },
  { key: "solid-softyellow", label: "Soft Yellow", color: "#FFFDE7" },
];

const BG_GRADIENTS = [
  { key: "grad-bluepurple", label: "Blue Purple", colors: ["#667eea", "#764ba2"] as [string, string] },
  { key: "grad-orangepink", label: "Sunset", colors: ["#f093fb", "#f5576c"] as [string, string] },
  { key: "grad-greenteal", label: "Ocean", colors: ["#43e97b", "#38f9d7"] as [string, string] },
  { key: "grad-dark", label: "Dark", colors: ["#2c3e50", "#1a1a2e"] as [string, string] },
];

const BG_IMAGES_MAP: Record<string, any> = {
  "img-snow": require("@/assets/images/bg-snow.jpg"),
  "img-forest": require("@/assets/images/bg-forest.jpg"),
  "img-mountain": require("@/assets/images/bg-mountain.jpg"),
  "img-aerial": require("@/assets/images/bg-aerial.jpg"),
  "img-cirques": require("@/assets/images/bg-cirques.jpg"),
  "img-pinstripe": require("@/assets/images/bg-pinstripe.jpg"),
};

const BG_IMAGE_OPTIONS = [
  { key: "img-snow", label: "Snow" },
  { key: "img-forest", label: "Forest" },
  { key: "img-mountain", label: "Mountain" },
  { key: "img-aerial", label: "Aerial" },
  { key: "img-cirques", label: "Cirques" },
  { key: "img-pinstripe", label: "Pinstripe" },
];

function getBackgroundStyle(theme: string | null | undefined, defaultBg: string) {
  if (!theme) return { backgroundColor: defaultBg };
  const solid = BG_SOLID_COLORS.find((s) => s.key === theme);
  if (solid && solid.color) return { backgroundColor: solid.color };
  return { backgroundColor: defaultBg };
}

function isGradientTheme(theme: string | null | undefined): boolean {
  return !!theme && theme.startsWith("grad-");
}

function isImageTheme(theme: string | null | undefined): boolean {
  return !!theme && theme.startsWith("img-") && theme in BG_IMAGES_MAP;
}

function getGradientColors(theme: string): [string, string] {
  const g = BG_GRADIENTS.find((gr) => gr.key === theme);
  return g ? g.colors : ["#667eea", "#764ba2"];
}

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
    listGroups,
    refreshAll,
  } = useData();

  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showRename, setShowRename] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [showBackgroundPicker, setShowBackgroundPicker] = useState(false);
  const [showGroupPicker, setShowGroupPicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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

  const bgTheme = project.backgroundTheme;
  const useGradient = isGradientTheme(bgTheme);
  const useImage = isImageTheme(bgTheme);
  const containerBg = getBackgroundStyle(bgTheme, colors.background);
  const isDarkBg = isDark || bgTheme === "grad-dark" || bgTheme === "img-pinstripe";
  const contentTextColor = isDarkBg ? "#fff" : "#000000";
  const contentSecondaryColor = isDarkBg ? "rgba(255,255,255,0.6)" : "#444444";
  const contentBorderColor = isDarkBg ? "rgba(255,255,255,0.15)" : colors.border;

  const content = (
    <>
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
                  color={contentSecondaryColor}
                />
                <Text style={[s.completedLabel, { color: contentSecondaryColor }]}>
                  Completed ({completedTasks.length})
                </Text>
              </Pressable>
            );
          }
          const task = item.task!;
          const isCompleted = !!task.completedAt;
          const isOverdue = task.dueDate && task.dueDate < Date.now() && !isCompleted;
          const rowContent = (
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
                      borderColor: isCompleted ? projectColor : contentSecondaryColor,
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
                      color: isCompleted ? contentSecondaryColor : contentTextColor,
                      textDecorationLine: isCompleted ? "line-through" : "none",
                    },
                  ]}
                  numberOfLines={2}
                >
                  {task.title}
                </Text>
                {task.dueDate && !isCompleted && (
                  <Text style={[s.dueDate, { color: isOverdue ? colors.destructive : contentSecondaryColor }]}>
                    {formatDueDate(task.dueDate)}
                  </Text>
                )}
              </View>
              {task.isImportant && <Ionicons name="star" size={16} color={colors.star} />}
              <View onStartShouldSetResponder={() => true}>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    Alert.alert("Delete Task", `Delete "${task.title}"?`, [
                      { text: "Cancel", style: "cancel" },
                      { text: "Delete", style: "destructive", onPress: () => handleDelete(task.id) },
                    ]);
                  }}
                  hitSlop={8}
                  style={s.rowDeleteButton}
                >
                  <Feather name="x" size={18} color={contentSecondaryColor} />
                </Pressable>
              </View>
              <Feather name="chevron-right" size={16} color={contentSecondaryColor} />
            </Pressable>
          );
          if (Platform.OS === "web") {
            return (
              <View style={[s.glassCard, { backgroundColor: isDarkBg ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.7)" }]}>
                {rowContent}
              </View>
            );
          }
          return (
            <BlurView intensity={isDarkBg ? 40 : 60} tint={isDarkBg ? "dark" : "light"} style={s.glassCard}>
              {rowContent}
            </BlurView>
          );
        }}
        ItemSeparatorComponent={() => (
          <View style={[s.separator, { backgroundColor: contentBorderColor }]} />
        )}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Ionicons name="list-outline" size={48} color={contentSecondaryColor} />
            <Text style={[s.emptyTitle, { color: contentTextColor }]}>No tasks yet</Text>
            <Text style={[s.emptySubtitle, { color: contentSecondaryColor }]}>Add a task to get started</Text>
          </View>
        }
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Add a task..." onAdd={handleAddTask} />
      </View>
    </>
  );

  return (
    <>
      {useGradient ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <LinearGradient
            colors={getGradientColors(bgTheme!)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.container}
          >
            {content}
          </LinearGradient>
        </KeyboardAvoidingView>
      ) : useImage ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <View style={[s.container, { backgroundColor: colors.background }]}>
            <Image
              source={BG_IMAGES_MAP[bgTheme!]}
              style={s.fullBgImage}
              resizeMode="cover"
            />
            {content}
          </View>
        </KeyboardAvoidingView>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <View style={[s.container, containerBg]}>
            {content}
          </View>
        </KeyboardAvoidingView>
      )}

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

            <Pressable
              style={s.optionRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowOptions(false);
                setTimeout(() => setShowBackgroundPicker(true), 300);
              }}
            >
              <Ionicons name="color-palette-outline" size={20} color={colors.text} />
              <Text style={[s.optionLabel, { color: colors.text }]}>Change Background</Text>
            </Pressable>

            {listGroups.length > 0 && (
              <Pressable
                style={s.optionRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowOptions(false);
                  setTimeout(() => setShowGroupPicker(true), 300);
                }}
              >
                <Feather name="folder" size={20} color={colors.text} />
                <Text style={[s.optionLabel, { color: colors.text }]}>
                  {project.groupId ? "Move to Group" : "Add to Group"}
                </Text>
              </Pressable>
            )}

            {project.groupId && (
              <Pressable
                style={s.optionRow}
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await updateProject(project.id, { groupId: null });
                  setShowOptions(false);
                }}
              >
                <Feather name="folder-minus" size={20} color={colors.text} />
                <Text style={[s.optionLabel, { color: colors.text }]}>Remove from Group</Text>
              </Pressable>
            )}

            <View style={[s.optionDivider, { backgroundColor: colors.border }]} />

            <Pressable
              style={s.optionRow}
              onPress={() => {
                setShowOptions(false);
                setTimeout(() => setShowDeleteConfirm(true), 350);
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

      <Modal
        visible={showBackgroundPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBackgroundPicker(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowBackgroundPicker(false)}>
          <Pressable
            style={[s.optionsSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[s.optionsTitle, { color: colors.text, marginBottom: 16 }]}>Background Theme</Text>

            <Text style={[s.bgSectionLabel, { color: colors.textSecondary }]}>Solid Colors</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bgRow}>
              {BG_SOLID_COLORS.map((item) => (
                <Pressable
                  key={item.key || "default"}
                  style={s.bgSwatchWrap}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    await updateProject(project.id, { backgroundTheme: item.key });
                    setShowBackgroundPicker(false);
                  }}
                >
                  <View
                    style={[
                      s.bgSwatch,
                      { backgroundColor: item.color || colors.background, borderColor: colors.border },
                      (project.backgroundTheme || null) === item.key && { borderColor: accent, borderWidth: 3 },
                    ]}
                  >
                    {!item.color && (
                      <Feather name="slash" size={18} color={colors.textSecondary} />
                    )}
                  </View>
                  <Text style={[s.bgSwatchLabel, { color: colors.textSecondary }]} numberOfLines={1}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[s.bgSectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>Images</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bgRow}>
              {BG_IMAGE_OPTIONS.map((item) => (
                <Pressable
                  key={item.key}
                  style={s.bgSwatchWrap}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    await updateProject(project.id, { backgroundTheme: item.key });
                    setShowBackgroundPicker(false);
                  }}
                >
                  <Image
                    source={BG_IMAGES_MAP[item.key]}
                    style={[
                      s.bgSwatch,
                      { borderColor: colors.border },
                      project.backgroundTheme === item.key && { borderColor: accent, borderWidth: 3 },
                    ]}
                    resizeMode="cover"
                  />
                  <Text style={[s.bgSwatchLabel, { color: colors.textSecondary }]} numberOfLines={1}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[s.bgSectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>Gradients</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bgRow}>
              {BG_GRADIENTS.map((item) => (
                <Pressable
                  key={item.key}
                  style={s.bgSwatchWrap}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    await updateProject(project.id, { backgroundTheme: item.key });
                    setShowBackgroundPicker(false);
                  }}
                >
                  <LinearGradient
                    colors={item.colors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      s.bgSwatch,
                      { borderColor: colors.border },
                      project.backgroundTheme === item.key && { borderColor: accent, borderWidth: 3 },
                    ]}
                  />
                  <Text style={[s.bgSwatchLabel, { color: colors.textSecondary }]} numberOfLines={1}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showGroupPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGroupPicker(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowGroupPicker(false)}>
          <Pressable
            style={[s.optionsSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[s.optionsTitle, { color: colors.text, marginBottom: 12 }]}>
              {project.groupId ? "Move to Group" : "Add to Group"}
            </Text>
            {listGroups.map((group) => (
              <Pressable
                key={group.id}
                style={[s.optionRow, project.groupId === group.id && { backgroundColor: colors.surfaceSecondary, borderRadius: 10 }]}
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await updateProject(project.id, { groupId: group.id });
                  setShowGroupPicker(false);
                }}
              >
                <Feather name="folder" size={20} color={project.groupId === group.id ? accent : colors.text} />
                <Text style={[s.optionLabel, { color: project.groupId === group.id ? accent : colors.text }]}>
                  {group.name}
                </Text>
                {project.groupId === group.id && (
                  <Ionicons name="checkmark" size={20} color={accent} style={{ marginLeft: "auto" }} />
                )}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowDeleteConfirm(false)}>
          <Pressable
            style={[s.optionsSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[s.optionsTitle, { color: colors.text, marginBottom: 8 }]}>
              Delete List
            </Text>
            <Text style={{ fontFamily: "Outfit_400Regular", fontSize: 15, color: colors.textSecondary, marginBottom: 20, textAlign: "center" }}>
              Are you sure you want to delete "{project.name}" and all its tasks? This cannot be undone.
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Pressable
                style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.surfaceSecondary, alignItems: "center" }}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={{ fontFamily: "Outfit_600SemiBold", fontSize: 16, color: colors.text }}>Cancel</Text>
              </Pressable>
              <Pressable
                style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.destructive, alignItems: "center" }}
                onPress={async () => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  setShowDeleteConfirm(false);
                  await deleteProject(project.id);
                  router.back();
                }}
              >
                <Text style={{ fontFamily: "Outfit_600SemiBold", fontSize: 16, color: "#fff" }}>Delete</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  fullBgImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.3,
  },
  colorHeader: {
    marginHorizontal: 12,
    marginTop: 8,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    borderRadius: 20,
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
  glassCard: {
    marginHorizontal: 12,
    marginTop: 2,
    borderRadius: 14,
    overflow: "hidden",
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
  bgSectionLabel: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  bgRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  bgSwatchWrap: {
    alignItems: "center",
    marginRight: 12,
    width: 56,
  },
  bgSwatch: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  bgSwatchLabel: {
    fontSize: 10,
    fontFamily: "Outfit_400Regular",
    marginTop: 4,
    textAlign: "center",
  },
  rowDeleteButton: {
    marginLeft: 6,
    marginRight: 2,
    padding: 4,
    opacity: 0.6,
  },
});
