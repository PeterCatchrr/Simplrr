import React, { useState, useCallback, useMemo, useEffect } from "react";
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
  Image,
  ImageBackground,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { router, useNavigation } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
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
  "img-aerial": require("@/assets/images/bg-aerial.jpg"),
  "img-cirques": require("@/assets/images/bg-cirques.jpg"),
  "img-pinstripe": require("@/assets/images/bg-pinstripe.jpg"),
};

const BG_IMAGE_OPTIONS = [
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

function isDarkBackground(theme: string | null | undefined): boolean {
  if (!theme) return false;
  if (theme === "grad-dark") return true;
  if (theme.startsWith("img-")) return true;
  return false;
}

export default function BrainDumpScreen() {
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    inboxTasks,
    projects,
    listGroups,
    completeTask,
    uncompleteTask,
    deleteTask,
    createTask,
    updateTask,
    getSetting,
    setSetting,
  } = useData();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [bgTheme, setBgTheme] = useState<string | null>(null);
  const navigation = useNavigation();

  useEffect(() => {
    getSetting("brainDumpBackground").then((val) => {
      if (val && val.trim()) setBgTheme(val as string);
      else setBgTheme(null);
    });
  }, [getSetting]);

  const hasBgTheme = !!bgTheme;
  const isDarkBgTheme = isDarkBackground(bgTheme);
  useEffect(() => {
    const solidColor = bgTheme ? BG_SOLID_COLORS.find((c) => c.key === bgTheme)?.color : null;
    const gradColors = isGradientTheme(bgTheme) ? BG_GRADIENTS.find((g) => g.key === bgTheme)?.colors : null;
    const headerBg = solidColor || (gradColors ? gradColors[0] : null) || (isImageTheme(bgTheme) ? "#1a1a2e" : colors.background);

    navigation.setOptions({
      headerStyle: { backgroundColor: headerBg },
      headerTitleStyle: {
        fontFamily: "Outfit_600SemiBold",
        color: isDarkBgTheme ? "#FFFFFF" : colors.text,
      },
      headerTintColor: isDarkBgTheme ? "#FFFFFF" : accent,
    });
  }, [hasBgTheme, bgTheme, isDarkBgTheme, colors, accent, navigation]);

  const handleSetBg = useCallback(async (key: string | null) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBgTheme(key);
    await setSetting("brainDumpBackground", key || "");
    setShowBgPicker(false);
  }, [setSetting]);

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

  const isDarkBg = isDarkBackground(bgTheme);
  const contentTextColor = isDarkBg ? "#FFFFFF" : colors.text;
  const contentSecondaryColor = isDarkBg ? "rgba(255,255,255,0.65)" : colors.textSecondary;
  const containerBg = getBackgroundStyle(bgTheme, colors.background);
  const gradientInfo = isGradientTheme(bgTheme) ? BG_GRADIENTS.find((g) => g.key === bgTheme) : null;
  const isImage = isImageTheme(bgTheme);

  const listContent = (
    <View style={s.container}>
      <FlatList
        data={activeTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 84 : 100 }}
        ListHeaderComponent={
          <View style={s.header}>
            <View style={s.headerTopRow}>
              <View style={s.headerIconRow}>
                <View style={[s.headerIconBg, { backgroundColor: isDarkBg ? "rgba(255,255,255,0.15)" : "#FFF3E0" }]}>
                  <Ionicons name="bulb" size={28} color="#FF9500" />
                </View>
              </View>
              <Pressable
                onPress={() => setShowBgPicker(true)}
                hitSlop={10}
                style={[s.bgButton, { backgroundColor: isDarkBg ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.05)" }]}
              >
                <Ionicons name="color-palette-outline" size={18} color={isDarkBg ? "#FFFFFF" : colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={[s.headerTitle, { color: contentTextColor }]}>Brain Dump</Text>
            <Text style={[s.headerSubtitle, { color: contentSecondaryColor }]}>
              Dump your good ideas here and sort{"\n"}them later with a coffee!
            </Text>
            <Text style={[s.headerCount, { color: contentSecondaryColor }]}>
              {activeTasks.length} {activeTasks.length === 1 ? "idea" : "ideas"}
            </Text>
          </View>
        }
        renderItem={({ item: task }) => {
          const isCompleted = !!task.completedAt;
          return (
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
                      borderColor: isCompleted ? "#FF9500" : (isDarkBg ? "rgba(255,255,255,0.5)" : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)")),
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
                    color: isCompleted ? contentSecondaryColor : contentTextColor,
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
                <Feather name="folder" size={16} color={contentSecondaryColor} />
              </Pressable>
              <Feather name="chevron-right" size={16} color={contentSecondaryColor} />
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => (
          <View style={[s.separator, { backgroundColor: isDarkBg ? "rgba(255,255,255,0.12)" : colors.border }]} />
        )}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Ionicons name="cafe-outline" size={48} color={isDarkBg ? "rgba(255,255,255,0.2)" : colors.surfaceSecondary} />
            <Text style={[s.emptyTitle, { color: contentTextColor }]}>No ideas yet</Text>
            <Text style={[s.emptySubtitle, { color: contentSecondaryColor }]}>
              Tap below to dump your first idea
            </Text>
          </View>
        }
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <QuickAddInput placeholder="Dump an idea..." onAdd={handleAddTask} />
      </View>
    </View>
  );

  const renderBackground = () => {
    if (isImage && bgTheme) {
      return (
        <ImageBackground
          source={BG_IMAGES_MAP[bgTheme]}
          style={s.container}
          resizeMode="cover"
        >
          <View style={[s.container, { backgroundColor: "rgba(0,0,0,0.3)" }]}>
            {listContent}
          </View>
        </ImageBackground>
      );
    }
    if (gradientInfo) {
      return (
        <LinearGradient
          colors={gradientInfo.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.container}
        >
          {listContent}
        </LinearGradient>
      );
    }
    return (
      <View style={[s.container, containerBg]}>
        {listContent}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {renderBackground()}

      <Modal
        visible={showBgPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBgPicker(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowBgPicker(false)}>
          <Pressable
            style={[s.bgSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={s.modalHandle} />
            <Text style={[s.bgSheetTitle, { color: colors.text }]}>Background Theme</Text>

            <Text style={[s.bgSectionLabel, { color: colors.textSecondary }]}>Solid Colors</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bgRow}>
              {BG_SOLID_COLORS.map((item) => (
                <Pressable
                  key={item.key || "default"}
                  style={s.bgSwatchWrap}
                  onPress={() => handleSetBg(item.key)}
                >
                  <View
                    style={[
                      s.bgSwatch,
                      { backgroundColor: item.color || colors.background, borderColor: colors.border },
                      (bgTheme || null) === item.key && { borderColor: accent, borderWidth: 3 },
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
                  onPress={() => handleSetBg(item.key)}
                >
                  <Image
                    source={BG_IMAGES_MAP[item.key]}
                    style={[
                      s.bgSwatch,
                      { borderColor: colors.border },
                      bgTheme === item.key && { borderColor: accent, borderWidth: 3 },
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
                  onPress={() => handleSetBg(item.key)}
                >
                  <LinearGradient
                    colors={item.colors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      s.bgSwatch,
                      { borderColor: colors.border },
                      bgTheme === item.key && { borderColor: accent, borderWidth: 3 },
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
              {listGroups
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((group) => {
                  const groupProjects = projects
                    .filter((p) => p.groupId === group.id)
                    .sort((a, b) => a.sortOrder - b.sortOrder);
                  if (groupProjects.length === 0) return null;
                  return (
                    <View key={group.id}>
                      <Text style={[s.moveGroupLabel, { color: colors.textSecondary }]}>
                        {group.name}
                      </Text>
                      {groupProjects.map((project) => (
                        <Pressable
                          key={project.id}
                          style={s.moveRow}
                          onPress={() => handleSelectProject(project.id)}
                        >
                          <View style={[s.moveDot, { backgroundColor: project.color || accent }]} />
                          <Text style={[s.moveName, { color: colors.text }]}>{project.name}</Text>
                        </Pressable>
                      ))}
                    </View>
                  );
                })}
              {projects
                .filter((p) => !p.groupId)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((project) => (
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
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 12,
  },
  headerIconRow: {},
  headerIconBg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  bgButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  modalHandle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(128,128,128,0.3)",
    alignSelf: "center",
    marginBottom: 16,
  },
  bgSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  bgSheetTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    marginBottom: 16,
  },
  bgSectionLabel: {
    fontSize: 12,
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
    width: 60,
  },
  bgSwatch: {
    width: 52,
    height: 52,
    borderRadius: 14,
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
  moveGroupLabel: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingTop: 12,
    paddingBottom: 4,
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
