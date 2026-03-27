import AsyncStorage from "@react-native-async-storage/async-storage";
import { Project, Task, Subtask, ListGroup, Tag, UserProfile } from "@/types";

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
  listGroups: "@simplrr_listGroups",
  tags: "@simplrr_tags",
  profile: "@simplrr_profile",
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
  return projects.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getProject(id: string): Promise<Project | null> {
  const projects = await getAll<Project>(KEYS.projects);
  return projects.find((p) => p.id === id) || null;
}

export async function createProject(
  name: string,
  emoji: string,
  notes?: string,
  color?: string,
  groupId?: string | null
): Promise<Project> {
  const projects = await getAll<Project>(KEYS.projects);
  const maxSort = projects.reduce((max, p) => Math.max(max, p.sortOrder), 0);
  const project: Project = {
    id: generateId(),
    name,
    emoji,
    notes: notes || "",
    color: color || "#0760FB",
    groupId: groupId || null,
    sortOrder: maxSort + 1,
    createdAt: Date.now(),
    backgroundTheme: null,
  };
  projects.push(project);
  await setAll(KEYS.projects, projects);
  return project;
}

export async function updateProject(
  id: string,
  updates: Partial<Pick<Project, "name" | "emoji" | "notes" | "color" | "groupId" | "sortOrder" | "backgroundTheme">>
): Promise<void> {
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

export async function duplicateList(id: string): Promise<Project | null> {
  const projects = await getAll<Project>(KEYS.projects);
  const source = projects.find((p) => p.id === id);
  if (!source) return null;
  const maxSort = projects.reduce((max, p) => Math.max(max, p.sortOrder), 0);
  const newProject: Project = {
    ...source,
    id: generateId(),
    name: `${source.name} (Copy)`,
    sortOrder: maxSort + 1,
    createdAt: Date.now(),
  };
  projects.push(newProject);
  await setAll(KEYS.projects, projects);

  const tasks = await getAll<Task>(KEYS.tasks);
  const sourceTasks = tasks.filter((t) => t.projectId === id);
  const newTasks = sourceTasks.map((t) => ({
    ...t,
    id: generateId(),
    projectId: newProject.id,
    completedAt: null,
    createdAt: Date.now(),
  }));
  await setAll(KEYS.tasks, [...tasks, ...newTasks]);

  return newProject;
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

export async function getCompletedTasks(): Promise<Task[]> {
  const tasks = await getAll<Task>(KEYS.tasks);
  return tasks
    .filter((t) => !!t.completedAt)
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
}

export async function searchTasks(query: string): Promise<Task[]> {
  if (!query.trim()) return [];
  const tasks = await getAll<Task>(KEYS.tasks);
  const tags = await getAll<Tag>(KEYS.tags);
  const lowerQuery = query.toLowerCase();

  const tagIds = tags
    .filter((tag) => tag.name.toLowerCase().includes(lowerQuery))
    .map((tag) => tag.id);

  return tasks.filter((t) => {
    if (t.title.toLowerCase().includes(lowerQuery)) return true;
    if (t.notes && t.notes.toLowerCase().includes(lowerQuery)) return true;
    if (t.tags && t.tags.some((tagId) => tagIds.includes(tagId))) return true;
    return false;
  });
}

export async function createTask(
  title: string,
  projectId?: string | null,
  dueDate?: number | null
): Promise<Task> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const task: Task = {
    id: generateId(),
    title,
    createdAt: Date.now(),
    dueDate: dueDate || null,
    completedAt: null,
    isFocus: false,
    isImportant: false,
    projectId: projectId || null,
    tags: [],
    notes: "",
    lastInteractedAt: Date.now(),
  };
  tasks.push(task);
  await setAll(KEYS.tasks, tasks);
  return task;
}

export async function updateTask(
  id: string,
  updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "isImportant" | "projectId" | "tags" | "notes" | "images" | "lastInteractedAt" | "declutterDismissedAt">>
): Promise<void> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], ...updates, lastInteractedAt: Date.now() };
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
  tasks[idx] = { ...tasks[idx], completedAt: Date.now(), isFocus: false, lastInteractedAt: Date.now() };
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
  tasks[idx] = { ...tasks[idx], isFocus: !tasks[idx].isFocus, lastInteractedAt: Date.now() };
  await setAll(KEYS.tasks, tasks);
  return true;
}

export async function toggleImportant(id: string): Promise<void> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], isImportant: !tasks[idx].isImportant, lastInteractedAt: Date.now() };
  await setAll(KEYS.tasks, tasks);
}

export async function getAllSubtasks(): Promise<Subtask[]> {
  return getAll<Subtask>(KEYS.subtasks);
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

export async function getAllListGroups(): Promise<ListGroup[]> {
  const groups = await getAll<ListGroup>(KEYS.listGroups);
  return groups.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getListGroup(id: string): Promise<ListGroup | null> {
  const groups = await getAll<ListGroup>(KEYS.listGroups);
  return groups.find((g) => g.id === id) || null;
}

export async function createListGroup(name: string): Promise<ListGroup> {
  const groups = await getAll<ListGroup>(KEYS.listGroups);
  const maxSort = groups.reduce((max, g) => Math.max(max, g.sortOrder), 0);
  const group: ListGroup = {
    id: generateId(),
    name,
    isExpanded: true,
    sortOrder: maxSort + 1,
    createdAt: Date.now(),
  };
  groups.push(group);
  await setAll(KEYS.listGroups, groups);
  return group;
}

export async function updateListGroup(
  id: string,
  updates: Partial<Pick<ListGroup, "name" | "color" | "isExpanded" | "sortOrder">>
): Promise<void> {
  const groups = await getAll<ListGroup>(KEYS.listGroups);
  const idx = groups.findIndex((g) => g.id === id);
  if (idx === -1) return;
  groups[idx] = { ...groups[idx], ...updates };
  await setAll(KEYS.listGroups, groups);
}

export async function deleteListGroup(id: string): Promise<void> {
  let groups = await getAll<ListGroup>(KEYS.listGroups);
  groups = groups.filter((g) => g.id !== id);
  await setAll(KEYS.listGroups, groups);
  const projects = await getAll<Project>(KEYS.projects);
  const updated = projects.map((p) => (p.groupId === id ? { ...p, groupId: null } : p));
  await setAll(KEYS.projects, updated);
}

export async function getAllTags(): Promise<Tag[]> {
  const tags = await getAll<Tag>(KEYS.tags);
  return tags.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getTag(id: string): Promise<Tag | null> {
  const tags = await getAll<Tag>(KEYS.tags);
  return tags.find((t) => t.id === id) || null;
}

export async function createTag(name: string, color: string): Promise<Tag> {
  const tags = await getAll<Tag>(KEYS.tags);
  const tag: Tag = {
    id: generateId(),
    name,
    color,
    createdAt: Date.now(),
  };
  tags.push(tag);
  await setAll(KEYS.tags, tags);
  return tag;
}

export async function updateTag(
  id: string,
  updates: Partial<Pick<Tag, "name" | "color">>
): Promise<void> {
  const tags = await getAll<Tag>(KEYS.tags);
  const idx = tags.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tags[idx] = { ...tags[idx], ...updates };
  await setAll(KEYS.tags, tags);
}

export async function deleteTag(id: string): Promise<void> {
  let tags = await getAll<Tag>(KEYS.tags);
  tags = tags.filter((t) => t.id !== id);
  await setAll(KEYS.tags, tags);
  const tasks = await getAll<Task>(KEYS.tasks);
  const updated = tasks.map((t) => ({
    ...t,
    tags: t.tags ? t.tags.filter((tagId) => tagId !== id) : [],
  }));
  await setAll(KEYS.tasks, updated);
}

export async function getProfile(): Promise<UserProfile | null> {
  const raw = await AsyncStorage.getItem(KEYS.profile);
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  return { mobile: "", dataConsent: false, email: "", ...parsed };
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile));
}

export async function updateProfile(updates: Partial<UserProfile>): Promise<void> {
  const existing = await getProfile();
  if (!existing) {
    const newProfile: UserProfile = {
      name: "",
      email: "",
      photoUri: null,
      mobile: "",
      inspirationMode: "quote",
      dataConsent: false,
      hasCompletedOnboarding: false,
      createdAt: Date.now(),
      ...updates,
    };
    await saveProfile(newProfile);
  } else {
    await saveProfile({ ...existing, ...updates });
  }
}

export async function getAllSettings(): Promise<{ key: string; value: string }[]> {
  return getAll<{ key: string; value: string }>(KEYS.settings);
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
  await AsyncStorage.multiRemove([
    KEYS.projects,
    KEYS.tasks,
    KEYS.subtasks,
    KEYS.settings,
    KEYS.listGroups,
    KEYS.tags,
  ]);
}

export async function exportAllData(): Promise<object> {
  const projects = await getAll<Project>(KEYS.projects);
  const tasks = await getAll<Task>(KEYS.tasks);
  const subtasks = await getAll<Subtask>(KEYS.subtasks);
  const listGroups = await getAll<ListGroup>(KEYS.listGroups);
  const tags = await getAll<Tag>(KEYS.tags);
  const profile = await getProfile();
  return { projects, tasks, subtasks, listGroups, tags, profile, exportedAt: new Date().toISOString() };
}

export async function restoreFromServer(data: {
  projects: Project[];
  tasks: Task[];
  subtasks: Subtask[];
  listGroups: ListGroup[];
  tags: Tag[];
  settings: { key: string; value: string }[];
  profile: UserProfile;
}): Promise<void> {
  await setAll(KEYS.projects, data.projects);
  await setAll(KEYS.tasks, data.tasks);
  await setAll(KEYS.subtasks, data.subtasks);
  await setAll(KEYS.listGroups, data.listGroups);
  await setAll(KEYS.tags, data.tags);
  await setAll(KEYS.settings, data.settings);
  await saveProfile(data.profile);
}

export async function ensureInboxExists(): Promise<void> {
  const projects = await getAll<Project>(KEYS.projects);
  const hasInbox = projects.some((p) => p.name === "Inbox" && !p.groupId);
  if (hasInbox) return;
  const minSort = projects.length > 0 ? Math.min(...projects.map((p) => p.sortOrder)) - 1 : 0;
  const inbox: Project = {
    id: generateId(),
    name: "Inbox",
    emoji: "",
    notes: "Start here - add your lists, tasks etc",
    color: "#0760FB",
    groupId: null,
    sortOrder: minSort,
    createdAt: Date.now(),
    backgroundTheme: null,
  };
  projects.push(inbox);
  await setAll(KEYS.projects, projects);
}

export async function getStaleTasks(): Promise<Task[]> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
  return tasks.filter((t) => {
    if (t.completedAt) return false;
    const lastActive = t.lastInteractedAt || t.createdAt;
    if (lastActive > sevenDaysAgo) return false;
    if (t.declutterDismissedAt && t.declutterDismissedAt > threeDaysAgo) return false;
    return true;
  });
}

export async function dismissDeclutter(id: string): Promise<void> {
  const tasks = await getAll<Task>(KEYS.tasks);
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], declutterDismissedAt: Date.now() };
  await setAll(KEYS.tasks, tasks);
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
  const nextWeek = todayEnd + 86400000 * 5;
  const twoDaysAgo = todayEnd - 86400000 * 2;

  const p0Id = generateId();
  const p1Id = generateId();
  const p2Id = generateId();
  const p3Id = generateId();
  const p4Id = generateId();

  const g1Id = generateId();

  const tag1 = generateId();
  const tag2 = generateId();
  const tag3 = generateId();
  const tag4 = generateId();
  const tag5 = generateId();

  const tagsList: Tag[] = [
    { id: tag1, name: "Errand", color: "#FF9500", createdAt: now },
    { id: tag2, name: "Home", color: "#0760FB", createdAt: now },
    { id: tag3, name: "Office", color: "#7159FF", createdAt: now },
    { id: tag4, name: "Important", color: "#FFC734", createdAt: now },
    { id: tag5, name: "Pending", color: "#8E8E93", createdAt: now },
  ];

  const groupsList: ListGroup[] = [
    { id: g1Id, name: "Side Projects", isExpanded: true, sortOrder: 1, createdAt: now },
  ];

  const projectsList: Project[] = [
    { id: p0Id, name: "Inbox", emoji: "", notes: "Start here - add your lists, tasks etc", color: "#0760FB", groupId: null, sortOrder: 0, createdAt: now - 120000, backgroundTheme: null },
    { id: p1Id, name: "Work", emoji: "", notes: "Tasks and deadlines for the office", color: "#0760FB", groupId: null, sortOrder: 1, createdAt: now - 100000, backgroundTheme: null },
    { id: p2Id, name: "Personal", emoji: "", notes: "Personal goals and errands", color: "#7159FF", groupId: null, sortOrder: 2, createdAt: now - 50000, backgroundTheme: null },
    { id: p3Id, name: "Shopping", emoji: "", notes: "", color: "#FF9500", groupId: null, sortOrder: 3, createdAt: now - 30000, backgroundTheme: null },
    { id: p4Id, name: "App Ideas", emoji: "", notes: "Cool app concepts to explore", color: "#34C759", groupId: g1Id, sortOrder: 1, createdAt: now - 20000, backgroundTheme: null },
  ];

  const t1 = generateId();
  const t2 = generateId();
  const t3 = generateId();
  const t4 = generateId();
  const t5 = generateId();
  const t6 = generateId();
  const t7 = generateId();
  const t8 = generateId();
  const t9 = generateId();
  const t10 = generateId();
  const t11 = generateId();
  const t12 = generateId();

  const tasksList: Task[] = [
    { id: t1, title: "Review project proposal", createdAt: now - 90000, dueDate: todayEnd, completedAt: null, isFocus: true, isImportant: true, projectId: p1Id, tags: [tag3, tag4], notes: "Check the budget section carefully" },
    { id: t2, title: "Send weekly report", createdAt: now - 80000, dueDate: todayEnd, completedAt: null, isFocus: true, isImportant: false, projectId: p1Id, tags: [tag3], notes: "" },
    { id: t3, title: "Update team documentation", createdAt: now - 70000, dueDate: tomorrow, completedAt: null, isFocus: false, isImportant: false, projectId: p1Id, tags: [], notes: "" },
    { id: t4, title: "Buy groceries", createdAt: now - 60000, dueDate: todayEnd, completedAt: null, isFocus: true, isImportant: false, projectId: p3Id, tags: [tag1], notes: "Check the pantry first" },
    { id: t5, title: "Schedule dentist appointment", createdAt: now - 50000, dueDate: yesterday, completedAt: null, isFocus: false, isImportant: true, projectId: p2Id, tags: [tag1, tag4], notes: "" },
    { id: t6, title: "Read a new book chapter", createdAt: now - 40000, dueDate: null, completedAt: null, isFocus: false, isImportant: false, projectId: null, tags: [], notes: "Currently reading Atomic Habits" },
    { id: t7, title: "Call the plumber", createdAt: now - 35000, dueDate: tomorrow, completedAt: null, isFocus: false, isImportant: false, projectId: p2Id, tags: [tag2, tag1], notes: "Kitchen sink is leaking" },
    { id: t8, title: "Plan weekend trip", createdAt: now - 32000, dueDate: nextWeek, completedAt: null, isFocus: false, isImportant: false, projectId: p2Id, tags: [], notes: "" },
    { id: t9, title: "Research fitness tracker API", createdAt: now - 28000, dueDate: nextWeek, completedAt: null, isFocus: false, isImportant: false, projectId: p4Id, tags: [tag5], notes: "" },
    { id: t10, title: "Get birthday present for Mom", createdAt: now - 25000, dueDate: tomorrow, completedAt: null, isFocus: false, isImportant: true, projectId: p3Id, tags: [tag1], notes: "" },
    { id: t11, title: "Finish Q3 presentation slides", createdAt: twoDaysAgo, dueDate: twoDaysAgo, completedAt: twoDaysAgo + 36000000, isFocus: false, isImportant: false, projectId: p1Id, tags: [tag3], notes: "" },
    { id: t12, title: "Clean out garage", createdAt: twoDaysAgo - 86400000, dueDate: null, completedAt: yesterday + 10000000, isFocus: false, isImportant: false, projectId: p2Id, tags: [tag2], notes: "" },
  ];

  const subtasksList: Subtask[] = [
    { id: generateId(), title: "Read through proposal", isDone: true, taskId: t1 },
    { id: generateId(), title: "Add feedback notes", isDone: false, taskId: t1 },
    { id: generateId(), title: "Check budget numbers", isDone: false, taskId: t1 },
    { id: generateId(), title: "Milk", isDone: false, taskId: t4 },
    { id: generateId(), title: "Eggs", isDone: false, taskId: t4 },
    { id: generateId(), title: "Bread", isDone: false, taskId: t4 },
    { id: generateId(), title: "Fruit", isDone: false, taskId: t4 },
  ];

  await setAll(KEYS.projects, projectsList);
  await setAll(KEYS.tasks, tasksList);
  await setAll(KEYS.subtasks, subtasksList);
  await setAll(KEYS.listGroups, groupsList);
  await setAll(KEYS.tags, tagsList);
  await setSetting("hasSeeded", "true");
}
