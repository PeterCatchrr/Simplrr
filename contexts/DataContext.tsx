import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from "react";
import { Project, Task, Subtask } from "@/types";
import * as DB from "@/db/database";

interface DataContextValue {
  projects: Project[];
  tasks: Task[];
  focusTasks: Task[];
  todayTasks: Task[];
  inboxTasks: Task[];
  isLoading: boolean;
  refreshAll: () => Promise<void>;
  createProject: (name: string, emoji: string, notes?: string) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Pick<Project, "name" | "emoji" | "notes">>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  createTask: (title: string, projectId?: string | null, dueDate?: number | null) => Promise<Task>;
  updateTask: (id: string, updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "projectId">>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  uncompleteTask: (id: string) => Promise<void>;
  toggleFocus: (id: string) => Promise<boolean>;
  getSubtasks: (taskId: string) => Promise<Subtask[]>;
  createSubtask: (title: string, taskId: string) => Promise<Subtask>;
  toggleSubtask: (id: string) => Promise<void>;
  deleteSubtask: (id: string) => Promise<void>;
  getTasksByProject: (projectId: string) => Promise<Task[]>;
  getProjectTaskCounts: (projectId: string) => Promise<{ total: number; completed: number }>;
  getSetting: (key: string) => Promise<string | null>;
  setSetting: (key: string, value: string) => Promise<void>;
  exportAllData: () => Promise<object>;
  resetAllData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [focusTasks, setFocusTasks] = useState<Task[]>([]);
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [inboxTasks, setInboxTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAll = useCallback(async () => {
    const [p, t, f, td, inbox] = await Promise.all([
      DB.getAllProjects(),
      DB.getAllTasks(),
      DB.getFocusTasks(),
      DB.getTodayTasks(),
      DB.getInboxTasks(),
    ]);
    setProjects(p);
    setTasks(t);
    setFocusTasks(f);
    setTodayTasks(td);
    setInboxTasks(inbox);
  }, []);

  useEffect(() => {
    (async () => {
      await DB.seedDemoData();
      await refreshAll();
      setIsLoading(false);
    })();
  }, [refreshAll]);

  const createProject = useCallback(async (name: string, emoji: string, notes?: string) => {
    const project = await DB.createProject(name, emoji, notes);
    await refreshAll();
    return project;
  }, [refreshAll]);

  const updateProject = useCallback(async (id: string, updates: Partial<Pick<Project, "name" | "emoji" | "notes">>) => {
    await DB.updateProject(id, updates);
    await refreshAll();
  }, [refreshAll]);

  const deleteProject = useCallback(async (id: string) => {
    await DB.deleteProject(id);
    await refreshAll();
  }, [refreshAll]);

  const createTask = useCallback(async (title: string, projectId?: string | null, dueDate?: number | null) => {
    const task = await DB.createTask(title, projectId, dueDate);
    await refreshAll();
    return task;
  }, [refreshAll]);

  const updateTask = useCallback(async (id: string, updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "projectId">>) => {
    await DB.updateTask(id, updates);
    await refreshAll();
  }, [refreshAll]);

  const deleteTaskFn = useCallback(async (id: string) => {
    await DB.deleteTask(id);
    await refreshAll();
  }, [refreshAll]);

  const completeTask = useCallback(async (id: string) => {
    await DB.completeTask(id);
    await refreshAll();
  }, [refreshAll]);

  const uncompleteTask = useCallback(async (id: string) => {
    await DB.uncompleteTask(id);
    await refreshAll();
  }, [refreshAll]);

  const toggleFocus = useCallback(async (id: string) => {
    const result = await DB.toggleFocus(id);
    await refreshAll();
    return result;
  }, [refreshAll]);

  const getSubtasks = useCallback(async (taskId: string) => {
    return DB.getSubtasks(taskId);
  }, []);

  const createSubtask = useCallback(async (title: string, taskId: string) => {
    return DB.createSubtask(title, taskId);
  }, []);

  const toggleSubtask = useCallback(async (id: string) => {
    await DB.toggleSubtask(id);
  }, []);

  const deleteSubtask = useCallback(async (id: string) => {
    await DB.deleteSubtask(id);
  }, []);

  const getTasksByProject = useCallback(async (projectId: string) => {
    return DB.getTasksByProject(projectId);
  }, []);

  const getProjectTaskCounts = useCallback(async (projectId: string) => {
    return DB.getProjectTaskCounts(projectId);
  }, []);

  const getSetting = useCallback(async (key: string) => {
    return DB.getSetting(key);
  }, []);

  const setSettingFn = useCallback(async (key: string, value: string) => {
    await DB.setSetting(key, value);
  }, []);

  const exportAllData = useCallback(async () => {
    return DB.exportAllData();
  }, []);

  const resetAllData = useCallback(async () => {
    await DB.resetAllData();
    await DB.seedDemoData();
    await refreshAll();
  }, [refreshAll]);

  const value = useMemo(() => ({
    projects,
    tasks,
    focusTasks,
    todayTasks,
    inboxTasks,
    isLoading,
    refreshAll,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    updateTask,
    deleteTask: deleteTaskFn,
    completeTask,
    uncompleteTask,
    toggleFocus,
    getSubtasks,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    getTasksByProject,
    getProjectTaskCounts,
    getSetting,
    setSetting: setSettingFn,
    exportAllData,
    resetAllData,
  }), [projects, tasks, focusTasks, todayTasks, inboxTasks, isLoading, refreshAll, createProject, updateProject, deleteProject, createTask, updateTask, deleteTaskFn, completeTask, uncompleteTask, toggleFocus, getSubtasks, createSubtask, toggleSubtask, deleteSubtask, getTasksByProject, getProjectTaskCounts, getSetting, setSettingFn, exportAllData, resetAllData]);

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
