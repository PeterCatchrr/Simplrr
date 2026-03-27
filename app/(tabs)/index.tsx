import React, { useCallback, useState, useEffect, useRef } from "react";
import { router, useFocusEffect } from "expo-router";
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
  Animated,
  FlatList,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { InspirationCard } from "@/components/InspirationCard";
import { TaskRow } from "@/components/TaskRow";
import { EmptyState } from "@/components/EmptyState";
import { ScreenBackground } from "@/components/ScreenBackground";
import WalkthroughOverlay, { useWalkthrough, FabTooltip } from "@/components/WalkthroughOverlay";
import { Task } from "@/types";
import { DraggableFab } from "@/components/DraggableFab";

const FOCUS_MODE_KEY = "@simplrr_focus_mode";
const PRIORITY_DATE_KEY = "@simplrr_priority_date";

export default function TodayScreen() {
  const { colors, accent, star, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    focusTasks,
    todayTasks,
    tasks,
    completeTask,
    deleteTask,
    toggleFocus,
    createTask,
    updateTask,
    projects,
    createProject,
    createListGroup,
    getStaleTasks,
    dismissDeclutter,
    getSetting,
    setSetting,
    resetAllData,
    clearAllData,
    refreshAll,
  } = useData();

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, [refreshAll])
  );

  const { showWalkthrough, dismiss: dismissWalkthrough } = useWalkthrough();
  const [showFabTooltip, setShowFabTooltip] = useState(false);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddListModal, setShowAddListModal] = useState(false);
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [newTaskText, setNewTaskText] = useState("");
  const [newListName, setNewListName] = useState("");
  const [newListColor, setNewListColor] = useState("#0760FB");
  const [newGroupName, setNewGroupName] = useState("");

  const [focusModeOn, setFocusModeOn] = useState(false);
  const [focusModeLoaded, setFocusModeLoaded] = useState(false);
  const [showPriorityRitual, setShowPriorityRitual] = useState(false);
  const [selectedPriorityIds, setSelectedPriorityIds] = useState<string[]>([]);
  const [showDeclutterModal, setShowDeclutterModal] = useState(false);
  const [staleTasks, setStaleTasks] = useState<Task[]>([]);
  const [currentStaleIndex, setCurrentStaleIndex] = useState(0);
  const [showCalmCompletion, setShowCalmCompletion] = useState(false);
  const calmFadeAnim = useRef(new Animated.Value(0)).current;
  const calmScaleAnim = useRef(new Animated.Value(0.8)).current;
  const prevFocusCountRef = useRef(0);
  const calmTriggeredRef = useRef(false);

  const LIST_COLORS = [
    "#0760FB", "#7159FF", "#FF5D39", "#FFC734", "#34C759",
    "#FF9500", "#FF2D55", "#5856D6", "#00C7BE", "#AF52DE",
    "#8E8E93", "#007AFF",
  ];

  const [weather, setWeather] = useState<{ temp: number; icon: string } | null>(null);

  useEffect(() => {
    const loadFocusMode = async () => {
      try {
        const stored = await AsyncStorage.getItem(FOCUS_MODE_KEY);
        if (stored === "true") setFocusModeOn(true);
      } catch {}
      setFocusModeLoaded(true);
    };
    loadFocusMode();
  }, []);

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

  useEffect(() => {
    const checkPriorityRitual = async () => {
      try {
        const todayStr = new Date().toDateString();
        const lastDate = await AsyncStorage.getItem(PRIORITY_DATE_KEY);
        if (lastDate === todayStr) return;
        if (focusTasks.length < 3) {
          setSelectedPriorityIds(focusTasks.map((t) => t.id));
          setShowPriorityRitual(true);
        }
        await AsyncStorage.setItem(PRIORITY_DATE_KEY, todayStr);
      } catch {}
    };
    if (focusModeLoaded) {
      checkPriorityRitual();
    }
  }, [focusModeLoaded]);

  useEffect(() => {
    const checkDeclutter = async () => {
      try {
        const stale = await getStaleTasks();
        if (stale.length > 0) {
          setStaleTasks(stale);
          setCurrentStaleIndex(0);
          setShowDeclutterModal(true);
        }
      } catch {}
    };
    if (focusModeLoaded) {
      checkDeclutter();
    }
  }, [focusModeLoaded]);

  useEffect(() => {
    const activeFocusCount = focusTasks.length;
    if (prevFocusCountRef.current > 0 && activeFocusCount === 0 && !calmTriggeredRef.current) {
      const recentlyCompletedFocus = tasks.filter(
        (t) => t.completedAt && !t.isFocus && (Date.now() - (t.completedAt || 0)) < 3000
      );
      if (recentlyCompletedFocus.length > 0) {
        calmTriggeredRef.current = true;
        triggerCalmCompletion();
      }
    }
    prevFocusCountRef.current = activeFocusCount;
  }, [focusTasks, tasks]);

  const triggerCalmCompletion = () => {
    setShowCalmCompletion(true);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    calmScaleAnim.setValue(0.8);
    Animated.parallel([
      Animated.timing(calmFadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(calmScaleAnim, {
        toValue: 1,
        damping: 12,
        stiffness: 150,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.timing(calmFadeAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }).start(() => setShowCalmCompletion(false));
    }, 4000);
  };

  const handleToggleFocusMode = async () => {
    const next = !focusModeOn;
    setFocusModeOn(next);
    try {
      await AsyncStorage.setItem(FOCUS_MODE_KEY, next ? "true" : "false");
    } catch {}
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleComplete = useCallback(async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeTask(id);
  }, [completeTask]);

  const handleDelete = useCallback(async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await deleteTask(id);
  }, [deleteTask]);

  const handleToggleFocus = useCallback(async (id: string) => {
    await toggleFocus(id);
  }, [toggleFocus]);

  const handleQuickAdd = useCallback(async () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const inboxProj = projects.find((p) => p.name === "Inbox");
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    await createTask(trimmed, inboxProj ? inboxProj.id : null, today.getTime());
    setNewTaskText("");
    setShowAddTaskModal(false);
  }, [newTaskText, createTask, projects]);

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

  const handlePrioritySelect = async (taskId: string) => {
    if (selectedPriorityIds.includes(taskId)) {
      setSelectedPriorityIds((prev) => prev.filter((id) => id !== taskId));
      await toggleFocus(taskId);
    } else if (selectedPriorityIds.length < 3) {
      const success = await toggleFocus(taskId);
      if (success) {
        setSelectedPriorityIds((prev) => [...prev, taskId]);
      }
    }
  };

  const handleDeclutterAction = async (action: "keep" | "schedule" | "someday" | "delete") => {
    const task = staleTasks[currentStaleIndex];
    if (!task) return;

    if (action === "keep") {
      await dismissDeclutter(task.id);
    } else if (action === "schedule") {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(23, 59, 59, 999);
      await updateTask(task.id, { dueDate: tomorrow.getTime() });
    } else if (action === "someday") {
      await updateTask(task.id, { dueDate: null, projectId: null });
      await dismissDeclutter(task.id);
    } else if (action === "delete") {
      await deleteTask(task.id);
    }

    if (currentStaleIndex < staleTasks.length - 1) {
      setCurrentStaleIndex((prev) => prev + 1);
    } else {
      setShowDeclutterModal(false);
    }
  };

  const sections = [];

  if (focusModeOn) {
    if (focusTasks.length > 0) {
      sections.push({
        title: "Today's Priorities",
        data: focusTasks,
        type: "focus" as const,
      });
    }
  } else {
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
        title: "Priorities",
        data: focusTasks,
        type: "focus" as const,
      });
    }
  }

  const glassBg = isDark ? "rgba(30,30,35,0.55)" : "rgba(255,255,255,0.55)";

  const renderItem = ({ item }: { item: Task; section: { type: string } }) => (
    <View style={{ marginHorizontal: 16, backgroundColor: glassBg }}>
      <TaskRow
        task={item}
        onComplete={handleComplete}
        onDelete={handleDelete}
        onToggleFocus={handleToggleFocus}
        projectName={getProjectName(item.projectId)}
        isPriority={item.isFocus}
        backgroundColor={glassBg}
      />
    </View>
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
        {section.type === "focus" && !focusModeOn && (
          <Text style={[styles.sectionCount, { color: colors.textSecondary }]}>
            {focusTasks.length}
          </Text>
        )}
      </>
    );
    return (
      <View style={[styles.sectionHeader, styles.glassSection, { backgroundColor: glassBg }]}>
        {headerContent}
      </View>
    );
  };

  const availableTasksForPriority = todayTasks.filter(
    (t) => !t.completedAt && !t.isFocus
  );

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScreenBackground>
      {focusModeOn && (
        <View style={[styles.focusModeOverlay, { backgroundColor: isDark ? "rgba(0,0,0,0.05)" : "rgba(245,246,250,0.3)" }]} />
      )}

      <SectionList
        sections={sections}
        extraData={[focusTasks, todayTasks, tasks]}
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
            <View style={[styles.pageHeader, { paddingTop: 16 }]}>
              <View style={styles.headerTopRow}>
                <View>
                  <View style={styles.titleRow}>
                    <View style={styles.starIconWrap}>
                      <Ionicons name="star" size={34} color={star} />
                    </View>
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
                <View style={styles.headerRightGroup}>
                  {weather && (
                    <View style={styles.weatherContainer}>
                      <MaterialCommunityIcons name={weather.icon as any} size={26} color={accent} />
                      <Text style={[styles.weatherTemp, { color: colors.text }]}>{weather.temp}°</Text>
                    </View>
                  )}
                  <Pressable
                    onPress={handleToggleFocusMode}
                    style={[
                      styles.focusToggle,
                      {
                        backgroundColor: focusModeOn
                          ? (isDark ? "rgba(52,199,89,0.15)" : "rgba(52,199,89,0.08)")
                          : (isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.04)"),
                        borderColor: focusModeOn
                          ? (isDark ? "rgba(52,199,89,0.25)" : "rgba(52,199,89,0.18)")
                          : (isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"),
                        shadowColor: focusModeOn ? "#34C759" : "transparent",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: focusModeOn ? 0.2 : 0,
                        shadowRadius: 6,
                        elevation: focusModeOn ? 3 : 0,
                      },
                    ]}
                    hitSlop={10}
                  >
                    <View style={[
                      styles.focusDot,
                      {
                        backgroundColor: focusModeOn ? "#34C759" : colors.textSecondary,
                        shadowColor: focusModeOn ? "#34C759" : "transparent",
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: focusModeOn ? 0.7 : 0,
                        shadowRadius: 5,
                      },
                    ]} />
                    <Text style={[styles.focusLabel, { color: focusModeOn ? "#34C759" : colors.textSecondary }]}>
                      Focus
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
            {focusModeOn && (
              <View style={styles.focusModeMessage}>
                <Text style={[styles.focusModeText, { color: colors.textSecondary }]}>
                  This is enough for today.
                </Text>
              </View>
            )}
            {!focusModeOn && <InspirationCard />}
          </View>
        }
        ListEmptyComponent={
          sections.length === 0 ? (
            <EmptyState
              icon="sun"
              title={focusModeOn ? "No priorities selected" : "All clear for today"}
              subtitle={focusModeOn ? "Turn off Focus to see all tasks" : "Add tasks with a due date to see them here"}
            />
          ) : null
        }
        ItemSeparatorComponent={() => (
          <View style={{ marginHorizontal: 16, backgroundColor: glassBg }}>
            <View style={{ marginLeft: 58, marginRight: 0, borderBottomWidth: 1, borderColor: isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)" }} />
          </View>
        )}
        renderSectionFooter={() => (
          <View style={{ marginHorizontal: 16, backgroundColor: glassBg, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, height: 10, overflow: "hidden" }} />
        )}
      />

      {showCalmCompletion && (
        <Animated.View
          style={[
            styles.calmCompletionOverlay,
            { opacity: calmFadeAnim, backgroundColor: isDark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.55)" },
          ]}
          pointerEvents="none"
        >
          <Animated.View style={[styles.calmCompletionInner, { backgroundColor: isDark ? "rgba(20,20,22,0.96)" : "rgba(255,255,255,0.98)", transform: [{ scale: calmScaleAnim }] }]}>
            <View style={styles.calmCheckCircle}>
              <Feather name="check" size={30} color="#FFFFFF" />
            </View>
            <Text style={[styles.calmCompletionTitle, { color: colors.text }]}>
              All done
            </Text>
            <Text style={[styles.calmCompletionText, { color: colors.textSecondary }]}>
              You've completed today's priorities.
            </Text>
          </Animated.View>
        </Animated.View>
      )}

      {!focusModeOn && (
        <DraggableFab
          onPress={handleFabPress}
          bottomOffset={(Platform.OS === "web" ? 84 : insets.bottom) + 72}
        />
      )}

      <Modal
        visible={showPriorityRitual}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPriorityRitual(false)}
      >
        <View style={styles.ritualOverlay}>
          <View style={[styles.ritualContent, { backgroundColor: colors.surface }]}>
            <View style={styles.ritualHeader}>
              <Text style={[styles.ritualTitle, { color: colors.text }]}>
                Choose the 3 things that matter today.
              </Text>
              <Text style={[styles.ritualSubtitle, { color: colors.textSecondary }]}>
                {selectedPriorityIds.length}/3 selected
              </Text>
            </View>
            <FlatList
              data={availableTasksForPriority}
              keyExtractor={(item) => item.id}
              style={styles.ritualList}
              renderItem={({ item }) => {
                const isSelected = selectedPriorityIds.includes(item.id);
                return (
                  <Pressable
                    onPress={() => handlePrioritySelect(item.id)}
                    style={[
                      styles.ritualTask,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? "rgba(7,96,251,0.12)" : "rgba(7,96,251,0.06)")
                          : "transparent",
                        borderColor: isSelected ? accent : colors.border,
                      },
                    ]}
                  >
                    <View style={[
                      styles.ritualCheck,
                      {
                        borderColor: isSelected ? accent : (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"),
                        backgroundColor: isSelected ? accent : "transparent",
                      },
                    ]}>
                      {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                    <Text style={[styles.ritualTaskText, { color: colors.text }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={[styles.ritualEmpty, { color: colors.textSecondary }]}>
                  No tasks due today to prioritize. Add some tasks first.
                </Text>
              }
            />
            <Pressable
              onPress={() => setShowPriorityRitual(false)}
              style={[styles.ritualDone, { backgroundColor: accent }]}
            >
              <Text style={styles.ritualDoneText}>
                {selectedPriorityIds.length > 0 ? "Done" : "Skip for now"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showDeclutterModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeclutterModal(false)}
      >
        <View style={styles.ritualOverlay}>
          <View style={[styles.declutterContent, { backgroundColor: colors.surface }]}>
            {staleTasks[currentStaleIndex] && (
              <>
                <Text style={[styles.declutterQuestion, { color: colors.textSecondary }]}>
                  Still important?
                </Text>
                <Text style={[styles.declutterTask, { color: colors.text }]} numberOfLines={3}>
                  "{staleTasks[currentStaleIndex].title}"
                </Text>
                <View style={styles.declutterActions}>
                  <Pressable
                    onPress={() => handleDeclutterAction("keep")}
                    style={[styles.declutterBtn, { backgroundColor: isDark ? colors.surfaceSecondary : "#F0F2F5" }]}
                  >
                    <Feather name="check" size={18} color={colors.text} />
                    <Text style={[styles.declutterBtnText, { color: colors.text }]}>Keep</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeclutterAction("schedule")}
                    style={[styles.declutterBtn, { backgroundColor: isDark ? colors.surfaceSecondary : "#F0F2F5" }]}
                  >
                    <Feather name="calendar" size={18} color={colors.text} />
                    <Text style={[styles.declutterBtnText, { color: colors.text }]}>Schedule</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeclutterAction("someday")}
                    style={[styles.declutterBtn, { backgroundColor: isDark ? colors.surfaceSecondary : "#F0F2F5" }]}
                  >
                    <Feather name="archive" size={18} color={colors.text} />
                    <Text style={[styles.declutterBtnText, { color: colors.text }]}>Someday</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeclutterAction("delete")}
                    style={[styles.declutterBtn, { backgroundColor: isDark ? colors.surfaceSecondary : "#F0F2F5" }]}
                  >
                    <Feather name="trash-2" size={18} color={colors.textSecondary} />
                    <Text style={[styles.declutterBtnText, { color: colors.textSecondary }]}>Delete</Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => setShowDeclutterModal(false)}
                  style={styles.declutterSkip}
                >
                  <Text style={[styles.declutterSkipText, { color: colors.textSecondary }]}>
                    Not now
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showFabMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFabMenu(false)}
      >
        <Pressable style={styles.fabMenuOverlay} onPress={() => setShowFabMenu(false)}>
          <View style={[styles.fabMenuSheet, { backgroundColor: colors.surface, bottom: (Platform.OS === "web" ? 84 : insets.bottom) + 136 }]}>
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
              <Text style={styles.modalButtonText}>Add to Inbox</Text>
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

      {showWalkthrough && (
        <WalkthroughOverlay
          onDismiss={async (choseCleanBoard) => {
            if (choseCleanBoard) {
              await clearAllData();
            }
            dismissWalkthrough();
            router.replace("/(tabs)/projects");
          }}
          onLoadDemoData={resetAllData}
        />
      )}

      {showFabTooltip && !focusModeOn && (
        <FabTooltip
          bottomOffset={(Platform.OS === "web" ? 84 : insets.bottom) + 16}
          onDismiss={() => setShowFabTooltip(false)}
          onTapFab={() => {
            setShowFabTooltip(false);
            const inbox = projects.find((p) => p.name === "Inbox");
            if (inbox) {
              router.push(`/project/${inbox.id}`);
            }
          }}
        />
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHeader: {
    paddingHorizontal: 22,
    paddingBottom: 10,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headerRightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  weatherContainer: {
    alignItems: "center",
    marginTop: 2,
    gap: 2,
  },
  weatherTemp: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    letterSpacing: -0.2,
  },
  starIconWrap: {
    marginRight: 10,
    shadowColor: "#FFC734",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  pageTitle: {
    fontSize: 34,
    fontFamily: "Outfit_700Bold",
    letterSpacing: -0.8,
  },
  dateText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    marginTop: 4,
    marginLeft: 44,
    letterSpacing: 0.3,
  },
  focusToggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    gap: 7,
    marginTop: 4,
    borderWidth: 1,
  },
  focusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  focusLabel: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    letterSpacing: 0.3,
  },
  focusModeOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  focusModeMessage: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 28,
  },
  focusModeText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    fontStyle: "italic",
    letterSpacing: 0.5,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 8,
  },
  glassSection: {
    marginHorizontal: 16,
    marginTop: 12,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
    paddingTop: 10,
    paddingBottom: 8,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionIcon: {
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  sectionCount: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
  },
  fab: {
    position: "absolute",
    right: 22,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#0760FB",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0760FB",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 12,
  },
  fabMenuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  fabMenuSheet: {
    position: "absolute",
    right: 16,
    borderRadius: 20,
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
    fontFamily: "Outfit_500Medium",
    letterSpacing: -0.2,
  },
  fabMenuDesc: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    letterSpacing: -0.1,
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
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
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
    fontFamily: "Outfit_700Bold",
    letterSpacing: -0.3,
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
  ritualOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  ritualContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    maxHeight: "70%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 16,
  },
  ritualHeader: {
    marginBottom: 20,
    gap: 6,
  },
  ritualTitle: {
    fontSize: 20,
    fontFamily: "Outfit_600SemiBold",
    textAlign: "center",
    lineHeight: 28,
  },
  ritualSubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  ritualList: {
    maxHeight: 300,
  },
  ritualTask: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  ritualCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  ritualTaskText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    flex: 1,
  },
  ritualEmpty: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    paddingVertical: 20,
  },
  ritualDone: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  ritualDoneText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
  declutterContent: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
  },
  declutterQuestion: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  declutterTask: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 26,
  },
  declutterActions: {
    width: "100%",
    gap: 8,
  },
  declutterBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 10,
  },
  declutterBtnText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },
  declutterSkip: {
    paddingVertical: 12,
    marginTop: 8,
  },
  declutterSkipText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
  },
  calmCompletionOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  calmCompletionInner: {
    paddingHorizontal: 52,
    paddingVertical: 48,
    borderRadius: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 16,
  },
  calmCheckCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#34C759",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    shadowColor: "#34C759",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
  },
  calmCompletionTitle: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  calmCompletionText: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
});
