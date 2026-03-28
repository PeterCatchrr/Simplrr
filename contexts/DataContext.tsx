import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Project, Task, Subtask, ListGroup, Tag, UserProfile } from "@/types";
import * as DB from "@/db/database";
import { getSyncEmail, clearSyncEmail, pushSync, pullSync } from "@/lib/sync";

const WALKTHROUGH_KEY = "@simplrr_walkthrough_done";

interface DataContextValue {
  projects: Project[];
  tasks: Task[];
  focusTasks: Task[];
  todayTasks: Task[];
  inboxTasks: Task[];
  completedTasks: Task[];
  listGroups: ListGroup[];
  tags: Tag[];
  profile: UserProfile | null;
  isLoading: boolean;
  refreshAll: () => Promise<void>;
  createProject: (name: string, emoji: string, notes?: string, color?: string, groupId?: string | null) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Pick<Project, "name" | "emoji" | "notes" | "color" | "groupId" | "sortOrder" | "backgroundTheme">>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  duplicateList: (id: string) => Promise<Project | null>;
  createTask: (title: string, projectId?: string | null, dueDate?: number | null) => Promise<Task>;
  updateTask: (id: string, updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "isImportant" | "projectId" | "tags" | "notes" | "lastInteractedAt" | "declutterDismissedAt">>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  uncompleteTask: (id: string) => Promise<void>;
  toggleFocus: (id: string) => Promise<boolean>;
  toggleImportant: (id: string) => Promise<void>;
  getSubtasks: (taskId: string) => Promise<Subtask[]>;
  createSubtask: (title: string, taskId: string) => Promise<Subtask>;
  toggleSubtask: (id: string) => Promise<void>;
  deleteSubtask: (id: string) => Promise<void>;
  getTasksByProject: (projectId: string) => Promise<Task[]>;
  getProjectTaskCounts: (projectId: string) => Promise<{ total: number; completed: number }>;
  searchTasks: (query: string) => Promise<Task[]>;
  createListGroup: (name: string) => Promise<ListGroup>;
  updateListGroup: (id: string, updates: Partial<Pick<ListGroup, "name" | "color" | "isExpanded" | "sortOrder">>) => Promise<void>;
  deleteListGroup: (id: string) => Promise<void>;
  createTag: (name: string, color: string) => Promise<Tag>;
  updateTag: (id: string, updates: Partial<Pick<Tag, "name" | "color">>) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
  saveProfile: (profile: UserProfile) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  getSetting: (key: string) => Promise<string | null>;
  getSettingSync: (key: string) => string | null;
  setSetting: (key: string, value: string) => Promise<void>;
  settingsVersion: number;
  exportAllData: () => Promise<object>;
  resetAllData: () => Promise<void>;
  clearAllData: () => Promise<void>;
  signOut: () => Promise<void>;
  getStaleTasks: () => Promise<Task[]>;
  dismissDeclutter: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [focusTasks, setFocusTasks] = useState<Task[]>([]);
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [inboxTasks, setInboxTasks] = useState<Task[]>([]);
  const [completedTasks, setCompletedTasks] = useState<Task[]>([]);
  const [listGroups, setListGroups] = useState<ListGroup[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [settingsCache, setSettingsCache] = useState<Record<string, string>>({});
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pullIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isSyncingRef = useRef(false);

  const scheduleSyncPush = useCallback(async () => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      try {
        const email = await getSyncEmail();
        if (!email) return;
        const [allProjects, allTasks, allSubtasks, allGroups, allTags, prof] = await Promise.all([
          DB.getAllProjects(),
          DB.getAllTasks(),
          DB.getAllSubtasks(),
          DB.getAllListGroups(),
          DB.getAllTags(),
          DB.getProfile(),
        ]);
        const allSettings = await DB.getAllSettings();
        await pushSync(email, {
          projects: allProjects,
          tasks: allTasks,
          subtasks: allSubtasks,
          listGroups: allGroups,
          tags: allTags,
          settings: allSettings,
          profile: prof,
        });
      } catch (err) {
        console.log("Sync push failed (will retry):", err);
      }
    }, 2000);
  }, []);

  const refreshAll = useCallback(async () => {
    const [p, t, f, td, inbox, completed, groups, tagList, prof] = await Promise.all([
      DB.getAllProjects(),
      DB.getAllTasks(),
      DB.getFocusTasks(),
      DB.getTodayTasks(),
      DB.getInboxTasks(),
      DB.getCompletedTasks(),
      DB.getAllListGroups(),
      DB.getAllTags(),
      DB.getProfile(),
    ]);
    setProjects(p);
    setTasks(t);
    setFocusTasks(f);
    setTodayTasks(td);
    setInboxTasks(inbox);
    setCompletedTasks(completed);
    setListGroups(groups);
    setTags(tagList);
    setProfile(prof);
  }, []);

  useEffect(() => {
    (async () => {
      let hasStoredEmail = false;
      try {
        const email = await getSyncEmail();
        if (email) {
          hasStoredEmail = true;
          const serverData = await pullSync(email);
          if (serverData && serverData.success) {
            await DB.restoreFromServer(serverData);
          }
        }
      } catch (err) {
        console.log("Pull sync skipped:", err);
      }
      await DB.ensureInboxExists();
      await refreshAll();
      // If the user has a stored email but the local profile is missing
      // hasCompletedOnboarding (e.g. after a failed pull on a fresh install
      // or after sign-out + server unavailable), restore the session flag so
      // the app doesn't kick them back to onboarding unnecessarily.
      if (hasStoredEmail) {
        const localProfile = await DB.getProfile();
        if (!localProfile?.hasCompletedOnboarding) {
          await DB.updateProfile({ hasCompletedOnboarding: true });
          await refreshAll();
        }
      }
      const allSettings = await DB.getAllSettings();
      const cache: Record<string, string> = {};
      allSettings.forEach(({ key, value }) => { cache[key] = value; });
      setSettingsCache(cache);
      setIsLoading(false);

      pullIntervalRef.current = setInterval(async () => {
        if (isSyncingRef.current) return;
        isSyncingRef.current = true;
        try {
          const email = await getSyncEmail();
          if (!email) return;
          const serverData = await pullSync(email);
          if (serverData && serverData.success) {
            await DB.restoreFromServer(serverData);
            await refreshAll();
          }
        } catch (err) {
          // silent
        } finally {
          isSyncingRef.current = false;
        }
      }, 30000);
    })();

    return () => {
      if (pullIntervalRef.current) clearInterval(pullIntervalRef.current);
    };
  }, [refreshAll]);

  const createProject = useCallback(async (name: string, emoji: string, notes?: string, color?: string, groupId?: string | null) => {
    const project = await DB.createProject(name, emoji, notes, color, groupId);
    await refreshAll();
    scheduleSyncPush();
    return project;
  }, [refreshAll, scheduleSyncPush]);

  const updateProject = useCallback(async (id: string, updates: Partial<Pick<Project, "name" | "emoji" | "notes" | "color" | "groupId" | "sortOrder" | "backgroundTheme">>) => {
    await DB.updateProject(id, updates);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const deleteProject = useCallback(async (id: string) => {
    await DB.deleteProject(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const duplicateList = useCallback(async (id: string) => {
    const project = await DB.duplicateList(id);
    await refreshAll();
    scheduleSyncPush();
    return project;
  }, [refreshAll, scheduleSyncPush]);

  const createTask = useCallback(async (title: string, projectId?: string | null, dueDate?: number | null) => {
    const task = await DB.createTask(title, projectId, dueDate);
    await refreshAll();
    scheduleSyncPush();
    return task;
  }, [refreshAll, scheduleSyncPush]);

  const updateTask = useCallback(async (id: string, updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "isImportant" | "projectId" | "tags" | "notes" | "lastInteractedAt" | "declutterDismissedAt">>) => {
    await DB.updateTask(id, updates);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const deleteTaskFn = useCallback(async (id: string) => {
    await DB.deleteTask(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const completeTask = useCallback(async (id: string) => {
    await DB.completeTask(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const uncompleteTask = useCallback(async (id: string) => {
    await DB.uncompleteTask(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const toggleFocus = useCallback(async (id: string) => {
    const result = await DB.toggleFocus(id);
    await refreshAll();
    scheduleSyncPush();
    return result;
  }, [refreshAll, scheduleSyncPush]);

  const toggleImportant = useCallback(async (id: string) => {
    await DB.toggleImportant(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const getSubtasks = useCallback(async (taskId: string) => {
    return DB.getSubtasks(taskId);
  }, []);

  const createSubtask = useCallback(async (title: string, taskId: string) => {
    const result = await DB.createSubtask(title, taskId);
    scheduleSyncPush();
    return result;
  }, [scheduleSyncPush]);

  const toggleSubtask = useCallback(async (id: string) => {
    await DB.toggleSubtask(id);
    scheduleSyncPush();
  }, [scheduleSyncPush]);

  const deleteSubtask = useCallback(async (id: string) => {
    await DB.deleteSubtask(id);
    scheduleSyncPush();
  }, [scheduleSyncPush]);

  const getTasksByProject = useCallback(async (projectId: string) => {
    return DB.getTasksByProject(projectId);
  }, []);

  const getProjectTaskCounts = useCallback(async (projectId: string) => {
    return DB.getProjectTaskCounts(projectId);
  }, []);

  const searchTasks = useCallback(async (query: string) => {
    return DB.searchTasks(query);
  }, []);

  const createListGroup = useCallback(async (name: string) => {
    const group = await DB.createListGroup(name);
    await refreshAll();
    scheduleSyncPush();
    return group;
  }, [refreshAll, scheduleSyncPush]);

  const updateListGroup = useCallback(async (id: string, updates: Partial<Pick<ListGroup, "name" | "color" | "isExpanded" | "sortOrder">>) => {
    await DB.updateListGroup(id, updates);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const deleteListGroup = useCallback(async (id: string) => {
    await DB.deleteListGroup(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const createTag = useCallback(async (name: string, color: string) => {
    const tag = await DB.createTag(name, color);
    await refreshAll();
    scheduleSyncPush();
    return tag;
  }, [refreshAll, scheduleSyncPush]);

  const updateTag = useCallback(async (id: string, updates: Partial<Pick<Tag, "name" | "color">>) => {
    await DB.updateTag(id, updates);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const deleteTag = useCallback(async (id: string) => {
    await DB.deleteTag(id);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const saveProfileFn = useCallback(async (prof: UserProfile) => {
    await DB.saveProfile(prof);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const updateProfileFn = useCallback(async (updates: Partial<UserProfile>) => {
    await DB.updateProfile(updates);
    await refreshAll();
    scheduleSyncPush();
  }, [refreshAll, scheduleSyncPush]);

  const getSetting = useCallback(async (key: string) => {
    return DB.getSetting(key);
  }, []);

  const getSettingSync = useCallback((key: string): string | null => {
    return settingsCache[key] ?? null;
  }, [settingsCache]);

  const setSettingFn = useCallback(async (key: string, value: string) => {
    await DB.setSetting(key, value);
    setSettingsCache((prev) => ({ ...prev, [key]: value }));
    setSettingsVersion((v) => v + 1);
    scheduleSyncPush();
  }, [scheduleSyncPush]);

  const exportAllData = useCallback(async () => {
    return DB.exportAllData();
  }, []);

  const resetAllData = useCallback(async () => {
    await DB.resetAllData();
    await DB.seedDemoData();
    await DB.ensureInboxExists();
    await refreshAll();
  }, [refreshAll]);

  const clearAllData = useCallback(async () => {
    await DB.resetAllData();
    await AsyncStorage.removeItem(WALKTHROUGH_KEY);
    await DB.ensureInboxExists();
    await refreshAll();
  }, [refreshAll]);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(WALKTHROUGH_KEY);
    await clearSyncEmail();
    await DB.updateProfile({ hasCompletedOnboarding: false });
    setProfile(null);
  }, []);

  const getStaleTasksFn = useCallback(async () => {
    return DB.getStaleTasks();
  }, []);

  const dismissDeclutterFn = useCallback(async (id: string) => {
    await DB.dismissDeclutter(id);
    await refreshAll();
  }, [refreshAll]);

  const value = useMemo(() => ({
    projects,
    tasks,
    focusTasks,
    todayTasks,
    inboxTasks,
    completedTasks,
    listGroups,
    tags,
    profile,
    isLoading,
    refreshAll,
    createProject,
    updateProject,
    deleteProject,
    duplicateList,
    createTask,
    updateTask,
    deleteTask: deleteTaskFn,
    completeTask,
    uncompleteTask,
    toggleFocus,
    toggleImportant,
    getSubtasks,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    getTasksByProject,
    getProjectTaskCounts,
    searchTasks,
    createListGroup,
    updateListGroup,
    deleteListGroup,
    createTag,
    updateTag,
    deleteTag,
    saveProfile: saveProfileFn,
    updateProfile: updateProfileFn,
    getSetting,
    getSettingSync,
    setSetting: setSettingFn,
    settingsVersion,
    exportAllData,
    resetAllData,
    clearAllData,
    signOut,
    getStaleTasks: getStaleTasksFn,
    dismissDeclutter: dismissDeclutterFn,
  }), [projects, tasks, focusTasks, todayTasks, inboxTasks, completedTasks, listGroups, tags, profile, isLoading, refreshAll, createProject, updateProject, deleteProject, duplicateList, createTask, updateTask, deleteTaskFn, completeTask, uncompleteTask, toggleFocus, toggleImportant, getSubtasks, createSubtask, toggleSubtask, deleteSubtask, getTasksByProject, getProjectTaskCounts, searchTasks, createListGroup, updateListGroup, deleteListGroup, createTag, updateTag, deleteTag, saveProfileFn, updateProfileFn, getSetting, getSettingSync, setSettingFn, settingsVersion, exportAllData, resetAllData, clearAllData, signOut, getStaleTasksFn, dismissDeclutterFn]);

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}
