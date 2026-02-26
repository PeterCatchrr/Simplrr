import React, { useState, useCallback, useEffect, useMemo } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { Project, ListGroup } from "@/types";

const LIST_COLORS = [
  "#0760FB",
  "#7159FF",
  "#FF5D39",
  "#FFC734",
  "#34C759",
  "#FF9500",
  "#FF2D55",
  "#5856D6",
  "#00C7BE",
  "#AF52DE",
  "#8E8E93",
  "#007AFF",
];

function SmartListRow({
  icon,
  iconColor,
  iconBg,
  label,
  count,
  onPress,
  IconComponent,
  iconName,
}: {
  icon?: string;
  iconColor: string;
  iconBg: string;
  label: string;
  count: number;
  onPress: () => void;
  IconComponent?: any;
  iconName?: string;
}) {
  const { colors } = useTheme();
  const ActualIcon = IconComponent || Ionicons;
  const actualName = iconName || icon;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.smartListRow,
        { opacity: pressed ? 0.7 : 1 },
      ]}
      onPress={onPress}
    >
      <View style={[styles.smartListIcon, { backgroundColor: iconBg }]}>
        <ActualIcon name={actualName as any} size={18} color={iconColor} />
      </View>
      <Text style={[styles.smartListLabel, { color: colors.text }]}>{label}</Text>
      <Text style={[styles.smartListCount, { color: colors.textSecondary }]}>
        {count}
      </Text>
      <Feather name="chevron-right" size={16} color={colors.textSecondary} />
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

  return (
    <Pressable
      style={({ pressed }) => [
        styles.userListRow,
        { opacity: pressed ? 0.7 : 1 },
      ]}
      onPress={onPress}
    >
      <View style={[styles.colorDot, { backgroundColor: project.color || "#0760FB" }]} />
      <Text style={[styles.userListName, { color: colors.text }]} numberOfLines={1}>
        {project.name}
      </Text>
      <Text style={[styles.userListCount, { color: colors.textSecondary }]}>
        {taskCount}
      </Text>
      <Pressable onPress={onMore} hitSlop={12} style={styles.moreButton}>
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
  onProjectPress,
  onProjectMore,
}: {
  group: ListGroup;
  projects: Project[];
  taskCounts: Record<string, number>;
  onToggle: () => void;
  onProjectPress: (p: Project) => void;
  onProjectMore: (p: Project) => void;
}) {
  const { colors } = useTheme();

  return (
    <View>
      <Pressable
        style={({ pressed }) => [
          styles.groupHeader,
          { opacity: pressed ? 0.7 : 1 },
        ]}
        onPress={onToggle}
      >
        <Feather
          name={group.isExpanded ? "chevron-down" : "chevron-right"}
          size={16}
          color={colors.textSecondary}
        />
        <Text style={[styles.groupName, { color: colors.text }]}>{group.name}</Text>
        <Text style={[styles.groupCount, { color: colors.textSecondary }]}>
          {projects.length}
        </Text>
      </Pressable>
      {group.isExpanded &&
        projects.map((project) => (
          <View key={project.id} style={styles.indentedList}>
            <UserListRow
              project={project}
              onPress={() => onProjectPress(project)}
              onMore={() => onProjectMore(project)}
              taskCount={taskCounts[project.id] || 0}
            />
          </View>
        ))}
    </View>
  );
}

export default function ListsScreen() {
  const { colors, accent, star } = useTheme();
  const insets = useSafeAreaInsets();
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
    getProjectTaskCounts,
    getSetting,
  } = useData();

  const [showUpcoming, setShowUpcoming] = useState(true);
  const [showLogbook, setShowLogbook] = useState(true);

  useEffect(() => {
    getSetting("showUpcoming").then((v) => { if (v === "false") setShowUpcoming(false); });
    getSetting("showLogbook").then((v) => { if (v === "false") setShowLogbook(false); });
  }, [getSetting]);

  const [showCreateListModal, setShowCreateListModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListColor, setNewListColor] = useState(LIST_COLORS[0]);
  const [newGroupName, setNewGroupName] = useState("");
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
    await createProject(trimmed, "list", "", newListColor);
    setNewListName("");
    setNewListColor(LIST_COLORS[0]);
    setShowCreateListModal(false);
  }, [newListName, newListColor, createProject]);

  const handleCreateGroup = useCallback(async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createListGroup(trimmed);
    setNewGroupName("");
    setShowCreateGroupModal(false);
  }, [newGroupName, createListGroup]);

  const handleToggleGroup = useCallback(
    async (group: ListGroup) => {
      Haptics.selectionAsync();
      await updateListGroup(group.id, { isExpanded: !group.isExpanded });
    },
    [updateListGroup]
  );

  const topInset = Platform.OS === "web" ? 67 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: topInset,
          paddingBottom: Platform.OS === "web" ? 84 : 100,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.pageHeader, { paddingTop: 8 }]}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Lists</Text>
        </View>

        <View style={styles.smartListsSection}>
          <SmartListRow
            iconName="file-tray"
            iconColor={accent}
            iconBg={colors.surfaceSecondary}
            label="Inbox"
            count={inboxTasks.length}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push({ pathname: "/smart-list/[type]", params: { type: "inbox" } });
            }}
          />
          <SmartListRow
            iconName="star"
            iconColor={star}
            iconBg={colors.surfaceSecondary}
            label="Today"
            count={todayTasks.length}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.navigate("/(tabs)");
            }}
          />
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

        <View style={[styles.separator, { backgroundColor: colors.border }]} />

        <View style={styles.userListsSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              MY LISTS
            </Text>
          </View>

          {ungroupedProjects.map((project) => (
            <UserListRow
              key={project.id}
              project={project}
              onPress={() => handleProjectPress(project)}
              onMore={() => handleProjectMore(project)}
              taskCount={taskCounts[project.id] || 0}
            />
          ))}

          {listGroups
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((group) => (
              <GroupSection
                key={group.id}
                group={group}
                projects={groupedProjects[group.id] || []}
                taskCounts={taskCounts}
                onToggle={() => handleToggleGroup(group)}
                onProjectPress={handleProjectPress}
                onProjectMore={handleProjectMore}
              />
            ))}

          {ungroupedProjects.length === 0 && listGroups.length === 0 && (
            <View style={styles.emptyLists}>
              <Feather name="list" size={32} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No lists yet
              </Text>
            </View>
          )}
        </View>

        <View style={styles.bottomActions}>
          <Pressable
            style={({ pressed }) => [
              styles.bottomAction,
              { opacity: pressed ? 0.6 : 1 },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCreateListModal(true);
            }}
          >
            <Ionicons name="add" size={20} color={accent} />
            <Text style={[styles.bottomActionText, { color: accent }]}>New List</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.bottomAction,
              { opacity: pressed ? 0.6 : 1 },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCreateGroupModal(true);
            }}
          >
            <Ionicons name="add" size={20} color={accent} />
            <Text style={[styles.bottomActionText, { color: accent }]}>New Group</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={showCreateListModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateListModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowCreateListModal(false)}>
          <Pressable
            style={[styles.createSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.sheetTitle, { color: colors.text }]}>New List</Text>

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
                  style={[styles.colorOption]}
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
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showCreateGroupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateGroupModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowCreateGroupModal(false)}>
          <Pressable
            style={[styles.createSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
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
        <Pressable style={styles.modalOverlay} onPress={() => setShowRenameModal(false)}>
          <Pressable
            style={[styles.createSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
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
          </Pressable>
        </Pressable>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHeader: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 32,
    fontFamily: "Outfit_700Bold",
    fontWeight: "700" as const,
  },
  smartListsSection: {
    paddingHorizontal: 20,
    gap: 2,
  },
  smartListRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  smartListIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  smartListLabel: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    fontWeight: "500" as const,
  },
  smartListCount: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    marginRight: 4,
  },
  separator: {
    height: 1,
    marginHorizontal: 20,
    marginVertical: 16,
  },
  userListsSection: {
    paddingHorizontal: 20,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    fontWeight: "600" as const,
    letterSpacing: 0.8,
  },
  userListRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  userListName: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    fontWeight: "500" as const,
  },
  userListCount: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    marginRight: 4,
  },
  moreButton: {
    padding: 4,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 8,
  },
  groupName: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_700Bold",
    fontWeight: "700" as const,
  },
  groupCount: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    marginRight: 4,
  },
  indentedList: {
    paddingLeft: 24,
  },
  emptyLists: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
  },
  bottomActions: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 4,
  },
  bottomAction: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 8,
  },
  bottomActionText: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    fontWeight: "500" as const,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  createSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  sheetTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    fontWeight: "700" as const,
    marginBottom: 20,
  },
  nameInput: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    marginBottom: 20,
  },
  colorLabel: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    fontWeight: "600" as const,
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
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  sheetButtons: {
    flexDirection: "row",
    gap: 12,
  },
  sheetButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  sheetButtonText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    fontWeight: "600" as const,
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
    paddingVertical: 14,
    gap: 14,
  },
  optionLabel: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    fontWeight: "500" as const,
  },
  optionDivider: {
    height: 1,
    marginVertical: 4,
  },
});
