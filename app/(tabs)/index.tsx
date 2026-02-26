import React, { useCallback, useState, useEffect } from "react";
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
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { BlurView } from "expo-blur";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { InspirationCard } from "@/components/InspirationCard";
import { TaskRow } from "@/components/TaskRow";
import { EmptyState } from "@/components/EmptyState";
import { ScreenBackground } from "@/components/ScreenBackground";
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
    createProject,
    createListGroup,
  } = useData();

  const [showFabMenu, setShowFabMenu] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddListModal, setShowAddListModal] = useState(false);
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [newTaskText, setNewTaskText] = useState("");
  const [newListName, setNewListName] = useState("");
  const [newListColor, setNewListColor] = useState("#0760FB");
  const [newGroupName, setNewGroupName] = useState("");

  const LIST_COLORS = [
    "#0760FB", "#7159FF", "#FF5D39", "#FFC734", "#34C759",
    "#FF9500", "#FF2D55", "#5856D6", "#00C7BE", "#AF52DE",
    "#8E8E93", "#007AFF",
  ];

  const [weather, setWeather] = useState<{ temp: number; icon: string } | null>(null);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        let lat: number, lon: number;
        if (Platform.OS === "web") {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
          );
          lat = pos.coords.latitude;
          lon = pos.coords.longitude;
        } else {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== "granted") return;
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
          lat = loc.coords.latitude;
          lon = loc.coords.longitude;
        }
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=celsius`
        );
        const data = await res.json();
        const code = data.current.weather_code as number;
        const temp = Math.round(data.current.temperature_2m as number);
        let icon = "weather-sunny";
        if (code >= 1 && code <= 3) icon = "weather-partly-cloudy";
        else if (code >= 45 && code <= 48) icon = "weather-fog";
        else if (code >= 51 && code <= 67) icon = "weather-rainy";
        else if (code >= 71 && code <= 77) icon = "weather-snowy";
        else if (code >= 80 && code <= 82) icon = "weather-pouring";
        else if (code >= 85 && code <= 86) icon = "weather-snowy-heavy";
        else if (code >= 95) icon = "weather-lightning";
        setWeather({ temp, icon });
      } catch {}
    };
    fetchWeather();
  }, []);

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

  const handleQuickAdd = useCallback(async () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    await createTask(trimmed, null, today.getTime());
    setNewTaskText("");
    setShowAddTaskModal(false);
  }, [newTaskText, createTask]);

  const handleCreateList = useCallback(async () => {
    const trimmed = newListName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createProject(trimmed, "list", "", newListColor);
    setNewListName("");
    setNewListColor("#0760FB");
    setShowAddListModal(false);
  }, [newListName, newListColor, createProject]);

  const handleCreateGroup = useCallback(async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createListGroup(trimmed);
    setNewGroupName("");
    setShowAddGroupModal(false);
  }, [newGroupName, createListGroup]);

  const handleFabPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowFabMenu(true);
  };

  const getProjectName = (projectId: string | null) => {
    if (!projectId) return undefined;
    const project = projects.find((p) => p.id === projectId);
    return project ? project.name : undefined;
  };

  const sections = [];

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

  if (focusTasks.length > 0) {
    sections.push({
      title: "Top 3 Focus",
      data: focusTasks,
      type: "focus" as const,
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

  const renderSectionHeader = ({ section }: { section: { title: string; type: string } }) => {
    const headerContent = (
      <>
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
      </>
    );
    if (Platform.OS === "web") {
      return (
        <View style={[styles.sectionHeader, styles.glassSection, { backgroundColor: "rgba(255,255,255,0.7)" }]}>
          {headerContent}
        </View>
      );
    }
    return (
      <BlurView intensity={60} tint="light" style={[styles.sectionHeader, styles.glassSection]}>
        {headerContent}
      </BlurView>
    );
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScreenBackground>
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
              <View style={styles.headerTopRow}>
                <View>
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
                {weather && (
                  <View style={styles.weatherContainer}>
                    <MaterialCommunityIcons name={weather.icon as any} size={28} color={accent} />
                    <Text style={[styles.weatherTemp, { color: colors.text }]}>{weather.temp}°</Text>
                  </View>
                )}
              </View>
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
        visible={showFabMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFabMenu(false)}
      >
        <Pressable style={styles.fabMenuOverlay} onPress={() => setShowFabMenu(false)}>
          <View style={[styles.fabMenuSheet, { backgroundColor: colors.surface, bottom: (Platform.OS === "web" ? 84 : insets.bottom) + 80 }]}>
            <Pressable
              style={styles.fabMenuItem}
              onPress={() => {
                setShowFabMenu(false);
                setShowAddTaskModal(true);
              }}
            >
              <View style={[styles.fabMenuIconWrap, { backgroundColor: accent }]}>
                <Ionicons name="add" size={18} color="#fff" />
              </View>
              <View style={styles.fabMenuTextWrap}>
                <Text style={[styles.fabMenuTitle, { color: colors.text }]}>New Task</Text>
                <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>
                  Quickly add a task to today
                </Text>
              </View>
            </Pressable>

            <View style={[styles.fabMenuDivider, { backgroundColor: colors.border }]} />

            <Pressable
              style={styles.fabMenuItem}
              onPress={() => {
                setShowFabMenu(false);
                setShowAddListModal(true);
              }}
            >
              <View style={[styles.fabMenuIconWrap, { backgroundColor: "#7159FF" }]}>
                <Ionicons name="list" size={18} color="#fff" />
              </View>
              <View style={styles.fabMenuTextWrap}>
                <Text style={[styles.fabMenuTitle, { color: colors.text }]}>New List</Text>
                <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>
                  Organize tasks into a dedicated list
                </Text>
              </View>
            </Pressable>

            <View style={[styles.fabMenuDivider, { backgroundColor: colors.border }]} />

            <Pressable
              style={styles.fabMenuItem}
              onPress={() => {
                setShowFabMenu(false);
                setShowAddGroupModal(true);
              }}
            >
              <View style={[styles.fabMenuIconWrap, { backgroundColor: "#34C759" }]}>
                <Ionicons name="folder-outline" size={18} color="#fff" />
              </View>
              <View style={styles.fabMenuTextWrap}>
                <Text style={[styles.fabMenuTitle, { color: colors.text }]}>New Group</Text>
                <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>
                  Group lists by area, such as Work or Home
                </Text>
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={showAddTaskModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddTaskModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowAddTaskModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>New Task</Text>
              <Pressable onPress={() => setShowAddTaskModal(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.textSecondary}
              value={newTaskText}
              onChangeText={setNewTaskText}
              onSubmitEditing={handleQuickAdd}
              returnKeyType="done"
              autoFocus
            />
            <Pressable
              onPress={handleQuickAdd}
              style={[styles.modalButton, { backgroundColor: accent, opacity: newTaskText.trim().length > 0 ? 1 : 0.5 }]}
              disabled={newTaskText.trim().length === 0}
            >
              <Text style={styles.modalButtonText}>Add to Today</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showAddListModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddListModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowAddListModal(false)} />
          <View
            style={[styles.modalContent, { backgroundColor: colors.surface }]}
          >
            <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 20 }]}>New List</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
              placeholder="List name"
              placeholderTextColor={colors.textSecondary}
              value={newListName}
              onChangeText={setNewListName}
              autoFocus
            />
            <Text style={[styles.colorLabel, { color: colors.textSecondary }]}>Color</Text>
            <View style={styles.colorGrid}>
              {LIST_COLORS.map((color) => (
                <Pressable key={color} onPress={() => setNewListColor(color)} style={styles.colorOption}>
                  <View style={[styles.colorDotLg, { backgroundColor: color }, newListColor === color && styles.colorDotSel]} />
                </Pressable>
              ))}
            </View>
            <View style={styles.buttonRow}>
              <Pressable style={[styles.btnHalf, { backgroundColor: colors.surfaceSecondary }]} onPress={() => setShowAddListModal(false)}>
                <Text style={[styles.btnText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.btnHalf, { backgroundColor: accent, opacity: newListName.trim() ? 1 : 0.5 }]}
                onPress={handleCreateList}
                disabled={!newListName.trim()}
              >
                <Text style={[styles.btnText, { color: "#fff" }]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showAddGroupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddGroupModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowAddGroupModal(false)} />
          <View
            style={[styles.modalContent, { backgroundColor: colors.surface }]}
          >
            <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 20 }]}>New Group</Text>
            <TextInput
              style={[styles.modalInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
              placeholder="Group name"
              placeholderTextColor={colors.textSecondary}
              value={newGroupName}
              onChangeText={setNewGroupName}
              autoFocus
            />
            <View style={styles.buttonRow}>
              <Pressable style={[styles.btnHalf, { backgroundColor: colors.surfaceSecondary }]} onPress={() => setShowAddGroupModal(false)}>
                <Text style={[styles.btnText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.btnHalf, { backgroundColor: accent, opacity: newGroupName.trim() ? 1 : 0.5 }]}
                onPress={handleCreateGroup}
                disabled={!newGroupName.trim()}
              >
                <Text style={[styles.btnText, { color: "#fff" }]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenBackground>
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
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  weatherContainer: {
    alignItems: "center",
    marginTop: 4,
    gap: 2,
  },
  weatherTemp: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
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
  glassSection: {
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 14,
    overflow: "hidden",
    paddingTop: 12,
    paddingBottom: 10,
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
  fabMenuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  fabMenuSheet: {
    position: "absolute",
    right: 16,
    borderRadius: 16,
    padding: 8,
    width: 280,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  fabMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },
  fabMenuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  fabMenuTextWrap: {
    flex: 1,
    gap: 2,
  },
  fabMenuTitle: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
  },
  fabMenuDesc: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
  },
  fabMenuDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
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
  colorLabel: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    marginBottom: 12,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },
  colorOption: {
    padding: 4,
  },
  colorDotLg: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorDotSel: {
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
  },
  btnHalf: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
});
