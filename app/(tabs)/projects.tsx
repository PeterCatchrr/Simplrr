import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { EmptyState } from "@/components/EmptyState";
import { Project } from "@/types";

const EMOJI_OPTIONS = [
  "briefcase", "heart", "star", "book", "home",
  "zap", "target", "coffee", "gift", "music",
  "globe", "camera", "award", "trending-up", "code",
  "feather", "sun", "moon", "cloud", "umbrella",
];

function ProjectCard({ project, onPress }: { project: Project; onPress: (project: Project) => void }) {
  const { colors, accent } = useTheme();
  const { getProjectTaskCounts } = useData();
  const [counts, setCounts] = useState({ total: 0, completed: 0 });

  useEffect(() => {
    getProjectTaskCounts(project.id).then(setCounts);
  }, [project.id, getProjectTaskCounts]);

  const progress = counts.total > 0 ? counts.completed / counts.total : 0;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.projectCard,
        { backgroundColor: colors.surface, opacity: pressed ? 0.9 : 1 },
      ]}
      onPress={() => onPress(project)}
    >
      <View style={styles.projectCardHeader}>
        <View style={[styles.emojiContainer, { backgroundColor: colors.surfaceSecondary }]}>
          <Feather name={project.emoji as any} size={22} color={accent} />
        </View>
        <View style={styles.projectCardInfo}>
          <Text style={[styles.projectName, { color: colors.text }]} numberOfLines={1}>
            {project.name}
          </Text>
          <Text style={[styles.projectCount, { color: colors.textSecondary }]}>
            {counts.completed}/{counts.total} tasks
          </Text>
        </View>
        <Feather name="chevron-right" size={20} color={colors.textSecondary} />
      </View>
      <View style={[styles.progressBar, { backgroundColor: colors.surfaceSecondary }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: accent,
              width: `${progress * 100}%`,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

export default function ProjectsScreen() {
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { projects, createProject, deleteProject } = useData();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmoji, setNewEmoji] = useState("briefcase");

  const handleCreateProject = useCallback(async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createProject(trimmed, newEmoji);
    setNewName("");
    setNewEmoji("briefcase");
    setShowCreateModal(false);
  }, [newName, newEmoji, createProject]);

  const handleProjectPress = useCallback((project: Project) => {
    router.push({ pathname: "/project/[id]", params: { id: project.id } });
  }, []);

  const handleDeleteProject = useCallback((project: Project) => {
    Alert.alert(
      "Delete Project",
      `Delete "${project.name}" and move its tasks to Inbox?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteProject(project.id),
        },
      ]
    );
  }, [deleteProject]);

  const topInset = Platform.OS === "web" ? 67 : 0;

  const renderItem = ({ item }: { item: Project }) => (
    <ProjectCard project={item} onPress={handleProjectPress} />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={projects}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingTop: topInset,
          paddingHorizontal: 16,
          paddingBottom: Platform.OS === "web" ? 84 : 100,
          gap: 12,
        }}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={
          <View style={[styles.pageHeader, { paddingTop: 8 }]}>
            <View style={styles.headerRow}>
              <Text style={[styles.pageTitle, { color: colors.text }]}>Projects</Text>
              <Pressable
                onPress={() => setShowCreateModal(true)}
                style={[styles.addButton, { backgroundColor: accent }]}
                hitSlop={8}
              >
                <Ionicons name="add" size={22} color="#fff" />
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="folder"
            title="No projects yet"
            subtitle="Create a project to organize your tasks"
          />
        }
        scrollEnabled={!!projects.length}
      />

      <Modal
        visible={showCreateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowCreateModal(false)}>
          <Pressable style={[styles.createSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>New Project</Text>

            <TextInput
              style={[styles.nameInput, { color: colors.text, backgroundColor: colors.surfaceSecondary }]}
              placeholder="Project name"
              placeholderTextColor={colors.textSecondary}
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />

            <Text style={[styles.emojiLabel, { color: colors.textSecondary }]}>Icon</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_OPTIONS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={() => setNewEmoji(emoji)}
                  style={[
                    styles.emojiOption,
                    {
                      backgroundColor: newEmoji === emoji ? accent : colors.surfaceSecondary,
                    },
                  ]}
                >
                  <Feather
                    name={emoji as any}
                    size={20}
                    color={newEmoji === emoji ? "#fff" : colors.textSecondary}
                  />
                </Pressable>
              ))}
            </View>

            <View style={styles.sheetButtons}>
              <Pressable
                style={[styles.sheetButton, { backgroundColor: colors.surfaceSecondary }]}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={[styles.sheetButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.sheetButton,
                  { backgroundColor: accent, opacity: newName.trim() ? 1 : 0.5 },
                ]}
                onPress={handleCreateProject}
                disabled={!newName.trim()}
              >
                <Text style={[styles.sheetButtonText, { color: "#fff" }]}>Create</Text>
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
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "700",
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  projectCard: {
    borderRadius: 14,
    padding: 16,
  },
  projectCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  emojiContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  projectCardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  projectName: {
    fontSize: 17,
    fontWeight: "600",
  },
  projectCount: {
    fontSize: 13,
    marginTop: 2,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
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
    fontWeight: "700",
    marginBottom: 20,
  },
  nameInput: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 20,
  },
  emojiLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 12,
  },
  emojiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24,
  },
  emojiOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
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
    fontWeight: "600",
  },
});
