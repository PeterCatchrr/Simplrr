import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  Platform,
  Alert,
  LayoutAnimation,
  UIManager,
  useWindowDimensions,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Project, ListGroup } from "@/types";
import { DraggableFab } from "@/components/DraggableFab";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}


const LIST_COLORS = [
  "#0760FB", "#7159FF", "#FF5D39", "#FFC734", "#34C759",
  "#FF9500", "#FF2D55", "#5856D6", "#00C7BE", "#AF52DE",
  "#8E8E93", "#007AFF",
];

function SmartListRow({
  icon,
  iconColor,
  iconBg,
  label,
  subtitle,
  count,
  onPress,
  IconComponent,
  iconName,
  hideCount,
}: {
  icon?: string;
  iconColor: string;
  iconBg: string;
  label: string;
  subtitle?: string;
  count: number;
  onPress: () => void;
  IconComponent?: any;
  iconName?: string;
  hideCount?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const ActualIcon = IconComponent || Ionicons;
  const actualName = iconName || icon;

  const tintedBg = iconColor + "1E";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.smartListRow,
        { opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
      onPress={onPress}
    >
      <View style={[styles.smartListIcon, { backgroundColor: tintedBg, shadowColor: iconColor }]}>
        <ActualIcon name={actualName as any} size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.smartListLabel, { color: colors.text }]}>{label}</Text>
        {subtitle && (
          <Text style={{ fontFamily: "Outfit_400Regular", fontSize: 12.5, color: isDark ? "#C0C0C6" : "#4A4A50", marginTop: 2, letterSpacing: -0.1 }}>{subtitle}</Text>
        )}
      </View>
      {!hideCount && (
        <Text style={[styles.smartListCount, { color: colors.textSecondary }]}>
          {count > 0 ? count : ""}
        </Text>
      )}
      {hideCount && (
        <Feather name="chevron-right" size={16} color={colors.textSecondary} />
      )}
    </Pressable>
  );
}

function UserListRow({
  project,
  onPress,
  onMore,
  taskCount,
}: {
  project: Project;
  onPress: () => void;
  onMore: () => void;
  taskCount: number;
}) {
  const { colors } = useTheme();

  const dotColor = project.color || "#0760FB";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.userListRow,
        { opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
      onPress={onPress}
    >
      <View style={[styles.colorDot, { backgroundColor: dotColor, shadowColor: dotColor }]} />
      <Text style={[styles.userListName, { color: colors.text }]} numberOfLines={1}>
        {project.name}
      </Text>
      <Text style={[styles.userListCount, { color: colors.textSecondary }]}>
        {taskCount}
      </Text>
      <Pressable onPress={onMore} hitSlop={16} style={styles.moreButton}>
        <Feather name="more-horizontal" size={18} color={colors.textSecondary} />
      </Pressable>
    </Pressable>
  );
}

function GroupSection({
  group,
  projects,
  taskCounts,
  onToggle,
  onLongPress,
  onMore,
  onProjectPress,
  onProjectMore,
  onAddList,
  onReorder,
}: {
  group: ListGroup;
  projects: Project[];
  taskCounts: Record<string, number>;
  onToggle: () => void;
  onLongPress: () => void;
  onMore: () => void;
  onProjectPress: (p: Project) => void;
  onProjectMore: (p: Project) => void;
  onAddList: () => void;
  onReorder: (reordered: Project[]) => void;
}) {
  const { colors, accent } = useTheme();
  const [reorderMode, setReorderMode] = useState(false);
  const [localOrder, setLocalOrder] = useState<Project[]>(projects);

  useEffect(() => {
    setLocalOrder(projects);
  }, [projects]);

  const moveItem = useCallback((fromIndex: number, direction: "up" | "down") => {
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= localOrder.length) return;
    Haptics.selectionAsync();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setLocalOrder((prev) => {
      const arr = [...prev];
      [arr[fromIndex], arr[toIndex]] = [arr[toIndex], arr[fromIndex]];
      return arr;
    });
  }, [localOrder.length]);

  const handleDoneReorder = useCallback(() => {
    setReorderMode(false);
    onReorder(localOrder);
  }, [localOrder, onReorder]);

  const handleEnterReorder = useCallback(() => {
    if (projects.length < 2) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setReorderMode(true);
  }, [projects.length]);

  const displayProjects = reorderMode ? localOrder : projects;

  return (
    <View>
      <Pressable
        style={({ pressed }) => [
          styles.groupHeader,
          { transform: [{ scale: pressed ? 0.98 : 1 }] },
        ]}
        onPress={reorderMode ? undefined : onToggle}
        onLongPress={reorderMode ? undefined : onLongPress}
      >
        <Feather
          name={group.isExpanded ? "chevron-down" : "chevron-right"}
          size={16}
          color={colors.textSecondary}
        />
        {group.color && (
          <View style={[styles.colorDot, { backgroundColor: group.color, shadowColor: group.color, marginRight: 6 }]} />
        )}
        <Text style={[styles.groupName, { color: colors.text }]}>{group.name}</Text>
        <Text style={[styles.groupCount, { color: colors.textSecondary }]}>
          {projects.length}
        </Text>
        {reorderMode ? (
          <Pressable
            onPress={handleDoneReorder}
            hitSlop={8}
            style={styles.groupAddButton}
          >
            <Text style={{ fontSize: 13, fontFamily: "Outfit_600SemiBold", color: accent }}>Done</Text>
          </Pressable>
        ) : (
          <>
            {group.isExpanded && projects.length >= 2 && (
              <Pressable
                onPress={handleEnterReorder}
                hitSlop={8}
                style={styles.reorderButton}
              >
                <Feather name="shuffle" size={14} color={colors.textSecondary} />
              </Pressable>
            )}
            <Pressable
              onPress={(e) => { e.stopPropagation(); onMore(); }}
              hitSlop={12}
              style={styles.reorderButton}
            >
              <Feather name="more-horizontal" size={16} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              onPress={(e) => { e.stopPropagation(); onAddList(); }}
              hitSlop={8}
              style={styles.groupAddButton}
            >
              <Feather name="plus" size={16} color={colors.textSecondary} />
            </Pressable>
          </>
        )}
      </Pressable>
      {group.isExpanded &&
        displayProjects.map((project, index) => (
          <View key={project.id} style={styles.indentedList}>
            {reorderMode ? (
              <View style={styles.reorderRow}>
                <Pressable
                  onPress={() => moveItem(index, "up")}
                  hitSlop={10}
                  style={[styles.reorderArrow, index === 0 && { opacity: 0.25 }]}
                  disabled={index === 0}
                >
                  <Feather name="chevron-up" size={18} color={accent} />
                </Pressable>
                <Pressable
                  onPress={() => moveItem(index, "down")}
                  hitSlop={10}
                  style={[styles.reorderArrow, index === displayProjects.length - 1 && { opacity: 0.25 }]}
                  disabled={index === displayProjects.length - 1}
                >
                  <Feather name="chevron-down" size={18} color={accent} />
                </Pressable>
                <View style={[styles.colorDot, { backgroundColor: project.color || "#0760FB", shadowColor: project.color || "#0760FB" }]} />
                <Text style={[styles.userListName, { color: colors.text }]} numberOfLines={1}>
                  {project.name}
                </Text>
              </View>
            ) : (
              <UserListRow
                project={project}
                onPress={() => onProjectPress(project)}
                onMore={() => onProjectMore(project)}
                taskCount={taskCounts[project.id] || 0}
              />
            )}
          </View>
        ))}
    </View>
  );
}

const FAB_SIZE = 56;

export default function ListsScreen() {
  const { colors, accent, star, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const {
    projects,
    listGroups,
    tasks,
    inboxTasks,
    todayTasks,
    completedTasks,
    createProject,
    deleteProject,
    updateProject,
    duplicateList,
    createListGroup,
    updateListGroup,
    deleteListGroup,
    getProjectTaskCounts,
    getSetting,
    settingsVersion,
    createTask,
  } = useData();

  const [showUpcoming, setShowUpcoming] = useState(true);
  const [showLogbook, setShowLogbook] = useState(false);

  useEffect(() => {
    getSetting("showUpcoming").then((v) => setShowUpcoming(v !== "false"));
    getSetting("showLogbook").then((v) => setShowLogbook(v === "true"));
  }, [getSetting, settingsVersion]);

  const [showCreateListModal, setShowCreateListModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListColor, setNewListColor] = useState(LIST_COLORS[0]);
  const [newGroupName, setNewGroupName] = useState("");
  const [createListGroupId, setCreateListGroupId] = useState<string | null>(null);
  const [newTaskText, setNewTaskText] = useState("");
  const [showGroupOptionsModal, setShowGroupOptionsModal] = useState(false);
  const [showRenameGroupModal, setShowRenameGroupModal] = useState(false);
  const [showGroupColorModal, setShowGroupColorModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<ListGroup | null>(null);
  const [renameGroupName, setRenameGroupName] = useState("");
  const [groupColor, setGroupColor] = useState<string | null>(null);
  const [taskCounts, setTaskCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const loadCounts = async () => {
      const counts: Record<string, number> = {};
      for (const p of projects) {
        const c = await getProjectTaskCounts(p.id);
        counts[p.id] = c.total - c.completed;
      }
      setTaskCounts(counts);
    };
    loadCounts();
  }, [projects, getProjectTaskCounts, tasks]);

  const upcomingCount = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return tasks.filter(
      (t) => t.dueDate && !t.completedAt && t.dueDate > now.getTime()
    ).length;
  }, [tasks]);

  const inboxProject = useMemo(
    () => projects.find((p) => p.name === "Inbox"),
    [projects]
  );

  const inboxTaskCount = inboxProject ? (taskCounts[inboxProject.id] || 0) : 0;

  const ungroupedProjects = useMemo(
    () =>
      projects
        .filter((p) => !p.groupId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [projects]
  );

  const groupedProjects = useMemo(() => {
    const map: Record<string, Project[]> = {};
    for (const g of listGroups) {
      map[g.id] = projects
        .filter((p) => p.groupId === g.id)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return map;
  }, [projects, listGroups]);

  const handleProjectPress = useCallback((project: Project) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/project/[id]", params: { id: project.id } });
  }, []);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showMoveToGroupModal, setShowMoveToGroupModal] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [renameColor, setRenameColor] = useState("");

  const handleProjectMore = useCallback((project: Project) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedProject(project);
    setShowOptionsModal(true);
  }, []);

  const handleCreateList = useCallback(async () => {
    const trimmed = newListName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createProject(trimmed, "list", "", newListColor, createListGroupId);
    setNewListName("");
    setNewListColor(LIST_COLORS[0]);
    setCreateListGroupId(null);
    setShowCreateListModal(false);
  }, [newListName, newListColor, createProject, createListGroupId]);

  const handleCreateGroup = useCallback(async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createListGroup(trimmed);
    setNewGroupName("");
    setShowCreateGroupModal(false);
  }, [newGroupName, createListGroup]);

  const handleCreateTask = useCallback(async () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const inboxProj = projects.find((p) => p.name === "Inbox");
    await createTask(trimmed, inboxProj ? inboxProj.id : null);
    setNewTaskText("");
    setShowCreateTaskModal(false);
  }, [newTaskText, createTask, projects]);

  const handleToggleGroup = useCallback(
    async (group: ListGroup) => {
      Haptics.selectionAsync();
      await updateListGroup(group.id, { isExpanded: !group.isExpanded });
    },
    [updateListGroup]
  );

  const handleGroupLongPress = useCallback((group: ListGroup) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedGroup(group);
    setShowGroupOptionsModal(true);
  }, []);

  const handleRenameGroup = useCallback(async () => {
    const trimmed = renameGroupName.trim();
    if (!trimmed || !selectedGroup) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updateListGroup(selectedGroup.id, { name: trimmed });
    setRenameGroupName("");
    setShowRenameGroupModal(false);
    setSelectedGroup(null);
  }, [renameGroupName, selectedGroup, updateListGroup]);

  const handleDeleteGroup = useCallback(async () => {
    if (!selectedGroup) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await deleteListGroup(selectedGroup.id);
    setShowGroupOptionsModal(false);
    setSelectedGroup(null);
  }, [selectedGroup, deleteListGroup]);

  const handleSaveGroupColor = useCallback(async () => {
    if (!selectedGroup) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateListGroup(selectedGroup.id, { color: groupColor ?? undefined });
    setShowGroupColorModal(false);
    setSelectedGroup(null);
  }, [selectedGroup, groupColor, updateListGroup]);

  const handleFabPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowFabMenu(true);
  };

  const handleSearchPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(tabs)/search");
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScreenBackground>
      <ScrollView
        contentContainerStyle={{
          paddingTop: topInset + 8,
          paddingBottom: Platform.OS === "web" ? 84 : 100,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={({ pressed }) => [
            styles.searchBar,
            {
              backgroundColor: isDark ? "rgba(30,30,35,0.72)" : "rgba(255,255,255,0.72)",
              borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
          onPress={handleSearchPress}
        >
          <Ionicons name="search-outline" size={17} color={colors.textSecondary} />
          <Text style={[styles.searchPlaceholder, { color: colors.textSecondary }]}>Quick Find</Text>
        </Pressable>

        <View style={[styles.smartListsSection, { backgroundColor: isDark ? "rgba(30,30,35,0.72)" : "rgba(255,255,255,0.72)" }]}>
          <SmartListRow
            iconName="mail-outline"
            IconComponent={Ionicons}
            iconColor={accent}
            iconBg={colors.surfaceSecondary}
            label="Inbox"
            subtitle="start here - add your lists, tasks etc"
            count={inboxTaskCount}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (inboxProject) {
                router.push({ pathname: "/project/[id]", params: { id: inboxProject.id } });
              }
            }}
          />
          {ungroupedProjects
            .filter((p) => p.name === "Personal" || p.name === "Shopping")
            .filter((p) => p.name !== "Inbox")
            .map((project) => (
              <UserListRow
                key={project.id}
                project={project}
                onPress={() => handleProjectPress(project)}
                onMore={() => handleProjectMore(project)}
                taskCount={taskCounts[project.id] || 0}
              />
            ))}
          {showUpcoming && (
            <SmartListRow
              iconName="calendar-outline"
              iconColor="#7159FF"
              iconBg={colors.surfaceSecondary}
              label="Upcoming"
              count={upcomingCount}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push({ pathname: "/smart-list/[type]", params: { type: "upcoming" } });
              }}
            />
          )}
          <SmartListRow
            iconName="calendar"
            IconComponent={Ionicons}
            iconColor="#0760FB"
            iconBg={colors.surfaceSecondary}
            label="Calendar"
            count={0}
            hideCount
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/calendar");
            }}
          />
          <SmartListRow
            iconName="bulb-outline"
            IconComponent={Ionicons}
            iconColor="#FF9500"
            iconBg={colors.surfaceSecondary}
            label="Brain Dump"
            count={inboxTasks.length}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/brain-dump");
            }}
          />
          {showLogbook && (
            <SmartListRow
              iconName="checkmark-done"
              IconComponent={Ionicons}
              iconColor="#34C759"
              iconBg={colors.surfaceSecondary}
              label="Logbook"
              count={completedTasks.length}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push({ pathname: "/smart-list/[type]", params: { type: "logbook" } });
              }}
            />
          )}
        </View>

        <View style={[styles.userListsSection, { backgroundColor: isDark ? "rgba(30,30,35,0.72)" : "rgba(255,255,255,0.72)" }]}>
          {listGroups.length > 0 && (
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Groups</Text>
          )}
          {listGroups
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((group) => (
              <GroupSection
                key={group.id}
                group={group}
                projects={groupedProjects[group.id] || []}
                taskCounts={taskCounts}
                onToggle={() => handleToggleGroup(group)}
                onLongPress={() => handleGroupLongPress(group)}
                onMore={() => handleGroupLongPress(group)}
                onProjectPress={handleProjectPress}
                onProjectMore={handleProjectMore}
                onAddList={() => {
                  setCreateListGroupId(group.id);
                  setNewListName("");
                  setNewListColor(LIST_COLORS[0]);
                  setShowCreateListModal(true);
                }}
                onReorder={async (reordered) => {
                  for (let i = 0; i < reordered.length; i++) {
                    if (reordered[i].sortOrder !== i) {
                      await updateProject(reordered[i].id, { sortOrder: i });
                    }
                  }
                }}
              />
            ))}

          {ungroupedProjects.filter((p) => p.name !== "Personal" && p.name !== "Shopping" && p.name !== "Inbox").length > 0 && (
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: listGroups.length > 0 ? 16 : 0 }]}>Lists</Text>
          )}
          {ungroupedProjects.filter((p) => p.name !== "Personal" && p.name !== "Shopping" && p.name !== "Inbox").map((project) => (
            <UserListRow
              key={project.id}
              project={project}
              onPress={() => handleProjectPress(project)}
              onMore={() => handleProjectMore(project)}
              taskCount={taskCounts[project.id] || 0}
            />
          ))}

          {ungroupedProjects.length === 0 && listGroups.length === 0 && (
            <View style={styles.emptyLists}>
              <Feather name="list" size={40} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No lists yet
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <DraggableFab
        onPress={handleFabPress}
        bottomOffset={(Platform.OS === "web" ? 84 : insets.bottom) + 72}
      />

      <Modal
        visible={showFabMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFabMenu(false)}
      >
        <Pressable style={styles.fabMenuOverlay} onPress={() => setShowFabMenu(false)}>
          <View style={[styles.fabMenuSheet, { backgroundColor: colors.surface, left: screenWidth / 2 - 110, bottom: (Platform.OS === "web" ? 84 : insets.bottom) + 136 }]}>
            <Pressable
              style={styles.fabMenuItem}
              onPress={() => {
                setShowFabMenu(false);
                setShowCreateTaskModal(true);
              }}
            >
              <View style={[styles.fabMenuIconWrap, { backgroundColor: accent }]}>
                <Ionicons name="add" size={18} color="#fff" />
              </View>
              <View style={styles.fabMenuTextWrap}>
                <Text style={[styles.fabMenuTitle, { color: colors.text }]}>New Task</Text>
                <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>
                  Quickly add a task to your inbox
                </Text>
              </View>
            </Pressable>

            <View style={[styles.fabMenuDivider, { backgroundColor: colors.border }]} />

            <Pressable
              style={styles.fabMenuItem}
              onPress={() => {
                setShowFabMenu(false);
                setCreateListGroupId(null);
                setShowCreateListModal(true);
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
                setShowCreateGroupModal(true);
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
        visible={showCreateTaskModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateTaskModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowCreateTaskModal(false)} />
          <View style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.sheetHeaderRow}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>New Task</Text>
              <Pressable onPress={() => setShowCreateTaskModal(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              style={[
                styles.nameInput,
                { color: colors.text, backgroundColor: colors.surfaceSecondary },
              ]}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.textSecondary}
              value={newTaskText}
              onChangeText={setNewTaskText}
              onSubmitEditing={handleCreateTask}
              returnKeyType="done"
              autoFocus
            />
            <Pressable
              onPress={handleCreateTask}
              style={[styles.primaryButton, { backgroundColor: accent, opacity: newTaskText.trim().length > 0 ? 1 : 0.5 }]}
              disabled={newTaskText.trim().length === 0}
            >
              <Text style={styles.primaryButtonText}>Add to Inbox</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showCreateListModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateListModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowCreateListModal(false)} />
          <View style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              {createListGroupId ? `New List in ${listGroups.find(g => g.id === createListGroupId)?.name || "Group"}` : "New List"}
            </Text>

            <TextInput
              style={[
                styles.nameInput,
                { color: colors.text, backgroundColor: colors.surfaceSecondary },
              ]}
              placeholder="List name"
              placeholderTextColor={colors.textSecondary}
              value={newListName}
              onChangeText={setNewListName}
              autoFocus
            />

            <Text style={[styles.colorLabel, { color: colors.textSecondary }]}>Color</Text>
            <View style={styles.colorGrid}>
              {LIST_COLORS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => setNewListColor(color)}
                  style={styles.colorOption}
                >
                  <View
                    style={[
                      styles.colorDotLarge,
                      { backgroundColor: color },
                      newListColor === color && styles.colorDotSelected,
                    ]}
                  />
                </Pressable>
              ))}
            </View>

            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowCreateListModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.sheetButton,
                  { backgroundColor: accent, opacity: newListName.trim() ? 1 : 0.5 },
                ]}
                onPress={handleCreateList}
                disabled={!newListName.trim()}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showCreateGroupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateGroupModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowCreateGroupModal(false)} />
          <View style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>New Group</Text>

            <TextInput
              style={[
                styles.nameInput,
                { color: colors.text, backgroundColor: colors.surfaceSecondary },
              ]}
              placeholder="Group name"
              placeholderTextColor={colors.textSecondary}
              value={newGroupName}
              onChangeText={setNewGroupName}
              autoFocus
            />

            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowCreateGroupModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.sheetButton,
                  { backgroundColor: accent, opacity: newGroupName.trim() ? 1 : 0.5 },
                ]}
                onPress={handleCreateGroup}
                disabled={!newGroupName.trim()}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showGroupOptionsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGroupOptionsModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowGroupOptionsModal(false)}>
          <View style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{selectedGroup?.name}</Text>

            <Pressable
              style={({ pressed }) => [
                styles.groupOptionRow,
                { backgroundColor: pressed ? colors.surfaceSecondary : "transparent" },
              ]}
              onPress={() => {
                setShowGroupOptionsModal(false);
                setRenameGroupName(selectedGroup?.name || "");
                setTimeout(() => setShowRenameGroupModal(true), 300);
              }}
            >
              <Feather name="edit-2" size={18} color={accent} />
              <Text style={[styles.groupOptionText, { color: colors.text }]}>Rename Group</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.groupOptionRow,
                { backgroundColor: pressed ? colors.surfaceSecondary : "transparent" },
              ]}
              onPress={() => {
                setShowGroupOptionsModal(false);
                setGroupColor(selectedGroup?.color ?? null);
                setTimeout(() => setShowGroupColorModal(true), 300);
              }}
            >
              <Feather name="droplet" size={18} color="#7159FF" />
              <Text style={[styles.groupOptionText, { color: colors.text }]}>Change Color</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.groupOptionRow,
                { backgroundColor: pressed ? colors.surfaceSecondary : "transparent" },
              ]}
              onPress={handleDeleteGroup}
            >
              <Feather name="trash-2" size={18} color="#FF3B30" />
              <Text style={[styles.groupOptionText, { color: "#FF3B30" }]}>Delete Group</Text>
            </Pressable>

            <Pressable
              style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary, marginTop: 12 }]}
              onPress={() => setShowGroupOptionsModal(false)}
            >
              <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={showRenameGroupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRenameGroupModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowRenameGroupModal(false)} />
          <View style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Rename Group</Text>

            <TextInput
              style={[
                styles.nameInput,
                { color: colors.text, backgroundColor: colors.surfaceSecondary },
              ]}
              placeholder="Group name"
              placeholderTextColor={colors.textSecondary}
              value={renameGroupName}
              onChangeText={setRenameGroupName}
              autoFocus
            />

            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowRenameGroupModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.sheetButton,
                  { backgroundColor: accent },
                ]}
                onPress={handleRenameGroup}
                disabled={!renameGroupName.trim()}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showGroupColorModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGroupColorModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowGroupColorModal(false)}>
          <Pressable style={[styles.createSheet, { backgroundColor: colors.surface }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.optionsHeader}>
              {groupColor && (
                <View style={[styles.colorDot, { backgroundColor: groupColor, shadowColor: groupColor }]} />
              )}
              <Text style={[styles.sheetTitle, { color: colors.text, marginBottom: 0 }]}>
                {selectedGroup?.name}
              </Text>
            </View>
            <Text style={[styles.colorLabel, { color: colors.textSecondary, marginTop: 16 }]}>Color</Text>
            <View style={styles.colorGrid}>
              {LIST_COLORS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => {
                    setGroupColor(color);
                    if (Platform.OS !== "web") Haptics.selectionAsync();
                  }}
                  style={styles.colorOption}
                >
                  <View
                    style={[
                      styles.colorDotLarge,
                      { backgroundColor: color },
                      groupColor === color && styles.colorDotSelected,
                    ]}
                  />
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  setGroupColor(null);
                  if (Platform.OS !== "web") Haptics.selectionAsync();
                }}
                style={styles.colorOption}
              >
                <View style={[styles.colorDotLarge, {
                  backgroundColor: colors.surfaceSecondary,
                  borderWidth: 1.5,
                  borderColor: colors.border,
                  borderStyle: "dashed",
                }, groupColor === null && styles.colorDotSelected]}>
                  <Feather name="x" size={12} color={colors.textSecondary} />
                </View>
              </Pressable>
            </View>
            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowGroupColorModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: accent }]}
                onPress={handleSaveGroupColor}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showOptionsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOptionsModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowOptionsModal(false)}>
          <Pressable
            style={[styles.createSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            {selectedProject && (
              <>
                <View style={styles.optionsHeader}>
                  <View style={[styles.colorDot, { backgroundColor: selectedProject.color || accent }]} />
                  <Text style={[styles.sheetTitle, { color: colors.text, marginBottom: 0 }]}>
                    {selectedProject.name}
                  </Text>
                </View>

                <Pressable
                  style={styles.optionRow}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRenameName(selectedProject.name);
                    setShowOptionsModal(false);
                    setShowRenameModal(true);
                  }}
                >
                  <Feather name="edit-2" size={20} color={colors.text} />
                  <Text style={[styles.optionLabel, { color: colors.text }]}>Rename</Text>
                </Pressable>

                <Pressable
                  style={styles.optionRow}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRenameColor(selectedProject.color || accent);
                    setShowOptionsModal(false);
                    setShowColorModal(true);
                  }}
                >
                  <Ionicons name="color-palette-outline" size={20} color={colors.text} />
                  <Text style={[styles.optionLabel, { color: colors.text }]}>Change Color</Text>
                </Pressable>

                <Pressable
                  style={styles.optionRow}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    await duplicateList(selectedProject.id);
                    setShowOptionsModal(false);
                  }}
                >
                  <Feather name="copy" size={20} color={colors.text} />
                  <Text style={[styles.optionLabel, { color: colors.text }]}>Duplicate</Text>
                </Pressable>

                <Pressable
                  style={styles.optionRow}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowOptionsModal(false);
                    setShowMoveToGroupModal(true);
                  }}
                >
                  <Feather name="folder" size={20} color={colors.text} />
                  <Text style={[styles.optionLabel, { color: colors.text }]}>
                    {selectedProject?.groupId ? "Move to Group" : "Add to Group"}
                  </Text>
                </Pressable>

                <View style={[styles.optionDivider, { backgroundColor: colors.border }]} />

                <Pressable
                  style={styles.optionRow}
                  onPress={() => {
                    setShowOptionsModal(false);
                    Alert.alert(
                      "Delete List",
                      `Delete "${selectedProject.name}" and all its tasks?`,
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: async () => {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                            await deleteProject(selectedProject.id);
                          },
                        },
                      ]
                    );
                  }}
                >
                  <Feather name="trash-2" size={20} color={colors.destructive} />
                  <Text style={[styles.optionLabel, { color: colors.destructive }]}>Delete List</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showRenameModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRenameModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowRenameModal(false)} />
          <View style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Rename List</Text>
            <TextInput
              style={[
                styles.nameInput,
                { color: colors.text, backgroundColor: colors.surfaceSecondary },
              ]}
              placeholder="List name"
              placeholderTextColor={colors.textSecondary}
              value={renameName}
              onChangeText={setRenameName}
              autoFocus
            />
            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowRenameModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.sheetButton,
                  { backgroundColor: accent, opacity: renameName.trim() ? 1 : 0.5 },
                ]}
                onPress={async () => {
                  if (!selectedProject || !renameName.trim()) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await updateProject(selectedProject.id, { name: renameName.trim() });
                  setShowRenameModal(false);
                }}
                disabled={!renameName.trim()}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showColorModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowColorModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowColorModal(false)}>
          <Pressable
            style={[styles.createSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Change Color</Text>
            <View style={styles.colorGrid}>
              {LIST_COLORS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => setRenameColor(color)}
                  style={styles.colorOption}
                >
                  <View
                    style={[
                      styles.colorDotLarge,
                      { backgroundColor: color },
                      renameColor === color && styles.colorDotSelected,
                    ]}
                  />
                </Pressable>
              ))}
            </View>
            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowColorModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: accent }]}
                onPress={async () => {
                  if (!selectedProject) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await updateProject(selectedProject.id, { color: renameColor });
                  setShowColorModal(false);
                }}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showMoveToGroupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMoveToGroupModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowMoveToGroupModal(false)}>
          <Pressable
            style={[styles.createSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Move to Group</Text>
            {selectedProject?.groupId && (
              <Pressable
                style={styles.moveGroupRow}
                onPress={async () => {
                  if (!selectedProject) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  await updateProject(selectedProject.id, { groupId: null });
                  setShowMoveToGroupModal(false);
                }}
              >
                <Feather name="x-circle" size={18} color={colors.destructive} />
                <Text style={[styles.moveGroupLabel, { color: colors.destructive }]}>Remove from Group</Text>
              </Pressable>
            )}
            {listGroups
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((group) => {
                const isCurrentGroup = selectedProject?.groupId === group.id;
                return (
                  <Pressable
                    key={group.id}
                    style={[styles.moveGroupRow, isCurrentGroup && { opacity: 0.5 }]}
                    disabled={isCurrentGroup}
                    onPress={async () => {
                      if (!selectedProject) return;
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      await updateProject(selectedProject.id, { groupId: group.id });
                      setShowMoveToGroupModal(false);
                    }}
                  >
                    <Feather name="folder" size={18} color={colors.text} />
                    <Text style={[styles.moveGroupLabel, { color: colors.text }]}>{group.name}</Text>
                    {isCurrentGroup && (
                      <Ionicons name="checkmark" size={18} color={accent} style={{ marginLeft: "auto" }} />
                    )}
                  </Pressable>
                );
              })}
            {listGroups.length === 0 && (
              <Text style={[styles.moveGroupEmpty, { color: colors.textSecondary }]}>
                No groups yet. Create one with the + button.
              </Text>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    borderRadius: 25,
    paddingHorizontal: 16,
    height: 42,
    gap: 10,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  searchPlaceholder: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    letterSpacing: 0.1,
  },
  smartListsSection: {
    marginHorizontal: 16,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
    overflow: "hidden",
  },
  smartListRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    gap: 13,
  },
  smartListIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  smartListLabel: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    letterSpacing: -0.3,
  },
  smartListCount: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    minWidth: 20,
    textAlign: "right",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 67,
    marginRight: 0,
  },
  userListsSection: {
    marginHorizontal: 16,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
    overflow: "hidden",
    marginTop: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Outfit_700Bold",
    textTransform: "uppercase",
    letterSpacing: 1.0,
    marginBottom: 6,
    marginTop: 8,
  },
  userListRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    gap: 13,
  },
  colorDot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 2,
  },
  userListName: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    letterSpacing: -0.2,
  },
  userListCount: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    minWidth: 20,
    textAlign: "right",
  },
  moreButton: {
    padding: 8,
  },
  reorderButton: {
    padding: 6,
    marginRight: 2,
  },
  reorderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    gap: 6,
  },
  reorderArrow: {
    padding: 4,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 8,
  },
  groupAddButton: {
    padding: 4,
    marginLeft: 4,
  },
  groupOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    borderRadius: 12,
  },
  groupOptionText: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  groupName: {
    flex: 1,
    fontSize: 17,
    fontFamily: "Outfit_400Regular",
    letterSpacing: -0.3,
  },
  groupCount: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    minWidth: 20,
    textAlign: "right",
  },
  indentedList: {
    paddingLeft: 28,
  },
  emptyLists: {
    alignItems: "center",
    paddingVertical: 56,
    gap: 14,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
  },
  fab: {
    position: "absolute",
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: "#0760FB",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0760FB",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  fabMenuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  fabMenuSheet: {
    position: "absolute",
    borderRadius: 20,
    padding: 6,
    width: 280,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 34,
    elevation: 16,
  },
  fabMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 14,
    borderRadius: 12,
  },
  fabMenuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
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
  createSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 24,
    paddingBottom: 44,
    paddingHorizontal: 24,
  },
  sheetHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  sheetTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    marginBottom: 20,
  },
  nameInput: {
    height: 50,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    marginBottom: 20,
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
  colorDotLarge: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  sheetButtons: {
    flexDirection: "row",
    gap: 12,
  },
  sheetButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
  },
  sheetButtonText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
  primaryButton: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
  optionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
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
  moveGroupRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  moveGroupLabel: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  moveGroupEmpty: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    paddingVertical: 20,
  },
});
