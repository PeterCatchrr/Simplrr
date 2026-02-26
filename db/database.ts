import AsyncStorage from "@react-native-async-storage/async-storage";
import { Project, Task, Subtask } from "@/types";

let _id = 0;
function generateId(): string {
  _id++;
  return `${Date.now()}-${_id}-${Math.random().toString(36).slice(2, 9)}`;
}

const KEYS = {
  projects: "@simplrr_projects",
  tasks: "@simplrr_tasks",
  subtasks: "@simplrr_subtasks",
  settings: "@simplrr_settings",
};

async function getAll<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

async function setAll<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export async function getAllProjects(): Promise<Project[]> {
  const projects = await getAll<Project>(KEYS.projects);
  return projects.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getProject(id: string): Promise<Project | null> {
  const projects = await getAll<Project>(KEYS.projects);
  return projects.find((p) => p.id === id) || null;
}

export async function createProject(name: string, emoji: string, notes?: string): Promise<Project> {
  const projects = await getAll<Project>(KEYS.projects);
  const project: Project = { id: generateId(), name, emoji, notes: notes || "", createdAt: Date.now() };
  projects.push(project);
  await setAll(KEYS.projects, projects);
  return project;
}

export async function updateProject(id: string, updates: Partial<Pick<Project, "name" | "emoji" | "notes">>): Promise<void> {
  const projects = await getAll<Project>(KEYS.projects);
  const idx = projects.findIndex((p) => p.id === id);
  if (idx === -1) return;
  projects[idx] = { ...projects[idx], ...updates };
  await setAll(KEYS.projects, projects);
}

export async function deleteProject(id: string): Promise<void> {
  let projects = await getAll<Project>(KEYS.projects);
  projects = projects.filter((p) => p.id !== id);
  await setAll(KEYS.projects, projects);
  const tasks = await getAll<Task>(KEYS.tasks);
  const updated = tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t));
  await setAll(KEYS.tasks, updated);
}

export async function getAllTasks(): Promise<Task[]> {
  const tasks = await getAll<Task>(KEYS.tasks);
  return tasks.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getTasksByProject(projectId: string): Promise<Task[]> {
  const tasks = await getAll<Task>(KEYS.tasks);
  return tasks.filter((t) => t.projectId === projectId).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getInboxTasks(): Promise<Task[]> {
  const tasks = await getAll<Task>(KEYS.tasks);
  return tasks.filter((t) => !t.projectId && !t.completedAt).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getTodayTasks(): Promise<Task[]> {
  const now = new Date();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const tasks = await getAll<Task>(KEYS.tasks);
  return tasks
    .filter((t) => !t.completedAt && t.dueDate && t.dueDate <= endOfDay)
    .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));
}

export async function getFocusTasks(): Promise<Task[]> {
  const tasks = await getAll<Task>(KEYS.tasks);
  return tasks.filter((t) => t.isFocus && !t.completedAt).sort((a, b) => b.createdAt - a.createdAt);
}

export async function createTask(title: string, projectId?: string | null, dueDate?: number | null): Promise<Task> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const task: Task = {
    id: generateId(),
    title,
    createdAt: Date.now(),
    dueDate: dueDate || null,
    completedAt: null,
    isFocus: false,
    projectId: projectId || null,
  };
  tasks.push(task);
  await setAll(KEYS.tasks, tasks);
  return task;
}

export async function updateTask(id: string, updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "projectId">>): Promise<void> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], ...updates };
  await setAll(KEYS.tasks, tasks);
}

export async function deleteTask(id: string): Promise<void> {
  let tasks = await getAll<Task>(KEYS.tasks);
  tasks = tasks.filter((t) => t.id !== id);
  await setAll(KEYS.tasks, tasks);
  let subtasks = await getAll<Subtask>(KEYS.subtasks);
  subtasks = subtasks.filter((s) => s.taskId !== id);
  await setAll(KEYS.subtasks, subtasks);
}

export async function completeTask(id: string): Promise<void> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], completedAt: Date.now(), isFocus: false };
  await setAll(KEYS.tasks, tasks);
}

export async function uncompleteTask(id: string): Promise<void> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], completedAt: null };
  await setAll(KEYS.tasks, tasks);
}

export async function toggleFocus(id: string): Promise<boolean> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  const task = tasks[idx];
  if (!task.isFocus) {
    const focusCount = tasks.filter((t) => t.isFocus && !t.completedAt).length;
    if (focusCount >= 3) return false;
  }
  tasks[idx] = { ...tasks[idx], isFocus: !task.isFocus };
  await setAll(KEYS.tasks, tasks);
  return true;
}

export async function getSubtasks(taskId: string): Promise<Subtask[]> {
  const subtasks = await getAll<Subtask>(KEYS.subtasks);
  return subtasks.filter((s) => s.taskId === taskId);
}

export async function createSubtask(title: string, taskId: string): Promise<Subtask> {
  const subtasks = await getAll<Subtask>(KEYS.subtasks);
  const subtask: Subtask = { id: generateId(), title, isDone: false, taskId };
  subtasks.push(subtask);
  await setAll(KEYS.subtasks, subtasks);
  return subtask;
}

export async function toggleSubtask(id: string): Promise<void> {
  const subtasks = await getAll<Subtask>(KEYS.subtasks);
  const idx = subtasks.findIndex((s) => s.id === id);
  if (idx === -1) return;
  subtasks[idx] = { ...subtasks[idx], isDone: !subtasks[idx].isDone };
  await setAll(KEYS.subtasks, subtasks);
}

export async function deleteSubtask(id: string): Promise<void> {
  let subtasks = await getAll<Subtask>(KEYS.subtasks);
  subtasks = subtasks.filter((s) => s.id !== id);
  await setAll(KEYS.subtasks, subtasks);
}

export async function getProjectTaskCounts(projectId: string): Promise<{ total: number; completed: number }> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const projectTasks = tasks.filter((t) => t.projectId === projectId);
  return {
    total: projectTasks.length,
    completed: projectTasks.filter((t) => !!t.completedAt).length,
  };
}

export async function getSetting(key: string): Promise<string | null> {
  const settings = await getAll<{ key: string; value: string }>(KEYS.settings);
  const setting = settings.find((s) => s.key === key);
  return setting?.value || null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const settings = await getAll<{ key: string; value: string }>(KEYS.settings);
  const idx = settings.findIndex((s) => s.key === key);
  if (idx >= 0) {
    settings[idx] = { key, value };
  } else {
    settings.push({ key, value });
  }
  await setAll(KEYS.settings, settings);
}

export async function resetAllData(): Promise<void> {
  await AsyncStorage.multiRemove([KEYS.projects, KEYS.tasks, KEYS.subtasks, KEYS.settings]);
}

export async function exportAllData(): Promise<object> {
  const projects = await getAll<Project>(KEYS.projects);
  const tasks = await getAll<Task>(KEYS.tasks);
  const subtasks = await getAll<Subtask>(KEYS.subtasks);
  return { projects, tasks, subtasks, exportedAt: new Date().toISOString() };
}

export async function seedDemoData(): Promise<void> {
  const hasSeed = await getSetting("hasSeeded");
  if (hasSeed) return;

  const now = Date.now();
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const todayEnd = today.getTime();
  const yesterday = todayEnd - 86400000;
  const tomorrow = todayEnd + 86400000;

  const p1Id = generateId();
  const p2Id = generateId();

  const projectsList: Project[] = [
    { id: p1Id, name: "Work", emoji: "briefcase", notes: "Important work tasks and deadlines", createdAt: now - 100000 },
    { id: p2Id, name: "Personal", emoji: "heart", notes: "Personal goals and errands", createdAt: now - 50000 },
  ];

  const t1 = generateId();
  const t2 = generateId();
  const t3 = generateId();
  const t4 = generateId();
  const t5 = generateId();
  const t6 = generateId();

  const tasksList: Task[] = [
    { id: t1, title: "Review project proposal", createdAt: now - 90000, dueDate: todayEnd, completedAt: null, isFocus: true, projectId: p1Id },
    { id: t2, title: "Send weekly report", createdAt: now - 80000, dueDate: todayEnd, completedAt: null, isFocus: true, projectId: p1Id },
    { id: t3, title: "Update team documentation", createdAt: now - 70000, dueDate: tomorrow, completedAt: null, isFocus: false, projectId: p1Id },
    { id: t4, title: "Buy groceries", createdAt: now - 60000, dueDate: todayEnd, completedAt: null, isFocus: true, projectId: p2Id },
    { id: t5, title: "Schedule dentist appointment", createdAt: now - 50000, dueDate: yesterday, completedAt: null, isFocus: false, projectId: p2Id },
    { id: t6, title: "Read a new book chapter", createdAt: now - 40000, dueDate: null, completedAt: null, isFocus: false, projectId: null },
  ];

  const subtasksList: Subtask[] = [
    { id: generateId(), title: "Read through proposal", isDone: true, taskId: t1 },
    { id: generateId(), title: "Add feedback notes", isDone: false, taskId: t1 },
    { id: generateId(), title: "Get milk and eggs", isDone: false, taskId: t4 },
  ];

  await setAll(KEYS.projects, projectsList);
  await setAll(KEYS.tasks, tasksList);
  await setAll(KEYS.subtasks, subtasksList);
  await setSetting("hasSeeded", "true");
}
