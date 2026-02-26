import * as SQLite from "expo-sqlite";
import * as Crypto from "expo-crypto";
import { Project, Task, Subtask } from "@/types";

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("simplrr.db");
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      createdAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      dueDate INTEGER,
      completedAt INTEGER,
      isFocus INTEGER NOT NULL DEFAULT 0,
      projectId TEXT,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS subtasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      isDone INTEGER NOT NULL DEFAULT 0,
      taskId TEXT NOT NULL,
      FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  return db;
}

export async function getAllProjects(): Promise<Project[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<Project>("SELECT * FROM projects ORDER BY createdAt DESC");
  return rows;
}

export async function getProject(id: string): Promise<Project | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<Project>("SELECT * FROM projects WHERE id = ?", [id]);
  return row || null;
}

export async function createProject(name: string, emoji: string, notes?: string): Promise<Project> {
  const database = await getDatabase();
  const id = Crypto.randomUUID();
  const createdAt = Date.now();
  await database.runAsync(
    "INSERT INTO projects (id, name, emoji, notes, createdAt) VALUES (?, ?, ?, ?, ?)",
    [id, name, emoji, notes || "", createdAt]
  );
  return { id, name, emoji, notes: notes || "", createdAt };
}

export async function updateProject(id: string, updates: Partial<Pick<Project, "name" | "emoji" | "notes">>): Promise<void> {
  const database = await getDatabase();
  const sets: string[] = [];
  const values: (string | number)[] = [];
  if (updates.name !== undefined) { sets.push("name = ?"); values.push(updates.name); }
  if (updates.emoji !== undefined) { sets.push("emoji = ?"); values.push(updates.emoji); }
  if (updates.notes !== undefined) { sets.push("notes = ?"); values.push(updates.notes); }
  if (sets.length === 0) return;
  values.push(id);
  await database.runAsync(`UPDATE projects SET ${sets.join(", ")} WHERE id = ?`, values);
}

export async function deleteProject(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("UPDATE tasks SET projectId = NULL WHERE projectId = ?", [id]);
  await database.runAsync("DELETE FROM projects WHERE id = ?", [id]);
}

export async function getAllTasks(): Promise<Task[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>("SELECT * FROM tasks ORDER BY createdAt DESC");
  return rows.map((r: any) => ({ ...r, isFocus: !!r.isFocus }));
}

export async function getTasksByProject(projectId: string): Promise<Task[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>("SELECT * FROM tasks WHERE projectId = ? ORDER BY createdAt DESC", [projectId]);
  return rows.map((r: any) => ({ ...r, isFocus: !!r.isFocus }));
}

export async function getInboxTasks(): Promise<Task[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>("SELECT * FROM tasks WHERE projectId IS NULL AND completedAt IS NULL ORDER BY createdAt DESC");
  return rows.map((r: any) => ({ ...r, isFocus: !!r.isFocus }));
}

export async function getTodayTasks(): Promise<Task[]> {
  const database = await getDatabase();
  const now = new Date();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const rows = await database.getAllAsync<any>(
    "SELECT * FROM tasks WHERE completedAt IS NULL AND dueDate IS NOT NULL AND dueDate <= ? ORDER BY dueDate ASC",
    [endOfDay]
  );
  return rows.map((r: any) => ({ ...r, isFocus: !!r.isFocus }));
}

export async function getFocusTasks(): Promise<Task[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>(
    "SELECT * FROM tasks WHERE isFocus = 1 AND completedAt IS NULL ORDER BY createdAt DESC"
  );
  return rows.map((r: any) => ({ ...r, isFocus: !!r.isFocus }));
}

export async function createTask(title: string, projectId?: string | null, dueDate?: number | null): Promise<Task> {
  const database = await getDatabase();
  const id = Crypto.randomUUID();
  const createdAt = Date.now();
  await database.runAsync(
    "INSERT INTO tasks (id, title, createdAt, dueDate, completedAt, isFocus, projectId) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, title, createdAt, dueDate || null, null, 0, projectId || null]
  );
  return { id, title, createdAt, dueDate: dueDate || null, completedAt: null, isFocus: false, projectId: projectId || null };
}

export async function updateTask(id: string, updates: Partial<Pick<Task, "title" | "dueDate" | "completedAt" | "isFocus" | "projectId">>): Promise<void> {
  const database = await getDatabase();
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  if (updates.title !== undefined) { sets.push("title = ?"); values.push(updates.title); }
  if (updates.dueDate !== undefined) { sets.push("dueDate = ?"); values.push(updates.dueDate); }
  if (updates.completedAt !== undefined) { sets.push("completedAt = ?"); values.push(updates.completedAt); }
  if (updates.isFocus !== undefined) { sets.push("isFocus = ?"); values.push(updates.isFocus ? 1 : 0); }
  if (updates.projectId !== undefined) { sets.push("projectId = ?"); values.push(updates.projectId); }
  if (sets.length === 0) return;
  values.push(id);
  await database.runAsync(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`, values);
}

export async function deleteTask(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM subtasks WHERE taskId = ?", [id]);
  await database.runAsync("DELETE FROM tasks WHERE id = ?", [id]);
}

export async function completeTask(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("UPDATE tasks SET completedAt = ?, isFocus = 0 WHERE id = ?", [Date.now(), id]);
}

export async function uncompleteTask(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("UPDATE tasks SET completedAt = NULL WHERE id = ?", [id]);
}

export async function toggleFocus(id: string): Promise<boolean> {
  const database = await getDatabase();
  const task = await database.getFirstAsync<any>("SELECT isFocus FROM tasks WHERE id = ?", [id]);
  if (!task) return false;
  const currentFocus = !!task.isFocus;
  if (!currentFocus) {
    const focusCount = await database.getFirstAsync<any>(
      "SELECT COUNT(*) as count FROM tasks WHERE isFocus = 1 AND completedAt IS NULL"
    );
    if (focusCount && focusCount.count >= 3) return false;
  }
  await database.runAsync("UPDATE tasks SET isFocus = ? WHERE id = ?", [currentFocus ? 0 : 1, id]);
  return true;
}

export async function getSubtasks(taskId: string): Promise<Subtask[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>("SELECT * FROM subtasks WHERE taskId = ? ORDER BY rowid ASC", [taskId]);
  return rows.map((r: any) => ({ ...r, isDone: !!r.isDone }));
}

export async function createSubtask(title: string, taskId: string): Promise<Subtask> {
  const database = await getDatabase();
  const id = Crypto.randomUUID();
  await database.runAsync(
    "INSERT INTO subtasks (id, title, isDone, taskId) VALUES (?, ?, ?, ?)",
    [id, title, 0, taskId]
  );
  return { id, title, isDone: false, taskId };
}

export async function toggleSubtask(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("UPDATE subtasks SET isDone = CASE WHEN isDone = 0 THEN 1 ELSE 0 END WHERE id = ?", [id]);
}

export async function deleteSubtask(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM subtasks WHERE id = ?", [id]);
}

export async function getProjectTaskCounts(projectId: string): Promise<{ total: number; completed: number }> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<any>(
    "SELECT COUNT(*) as total, SUM(CASE WHEN completedAt IS NOT NULL THEN 1 ELSE 0 END) as completed FROM tasks WHERE projectId = ?",
    [projectId]
  );
  return { total: result?.total || 0, completed: result?.completed || 0 };
}

export async function getSetting(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<any>("SELECT value FROM settings WHERE key = ?", [key]);
  return row?.value || null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
    [key, value]
  );
}

export async function resetAllData(): Promise<void> {
  const database = await getDatabase();
  await database.execAsync(`
    DELETE FROM subtasks;
    DELETE FROM tasks;
    DELETE FROM projects;
    DELETE FROM settings;
  `);
}

export async function exportAllData(): Promise<object> {
  const database = await getDatabase();
  const projects = await database.getAllAsync("SELECT * FROM projects");
  const tasks = await database.getAllAsync("SELECT * FROM tasks");
  const subtasks = await database.getAllAsync("SELECT * FROM subtasks");
  return { projects, tasks, subtasks, exportedAt: new Date().toISOString() };
}

export async function seedDemoData(): Promise<void> {
  const database = await getDatabase();
  const existingProjects = await database.getFirstAsync<any>("SELECT COUNT(*) as count FROM projects");
  if (existingProjects && existingProjects.count > 0) return;

  const now = Date.now();
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const todayEnd = today.getTime();
  const yesterday = todayEnd - 86400000;
  const tomorrow = todayEnd + 86400000;

  const p1Id = Crypto.randomUUID();
  const p2Id = Crypto.randomUUID();
  await database.runAsync("INSERT INTO projects VALUES (?, ?, ?, ?, ?)", [p1Id, "Work", "briefcase", "Important work tasks and deadlines", now - 100000]);
  await database.runAsync("INSERT INTO projects VALUES (?, ?, ?, ?, ?)", [p2Id, "Personal", "heart", "Personal goals and errands", now - 50000]);

  const t1 = Crypto.randomUUID();
  const t2 = Crypto.randomUUID();
  const t3 = Crypto.randomUUID();
  const t4 = Crypto.randomUUID();
  const t5 = Crypto.randomUUID();
  const t6 = Crypto.randomUUID();

  await database.runAsync("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)", [t1, "Review project proposal", now - 90000, todayEnd, null, 1, p1Id]);
  await database.runAsync("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)", [t2, "Send weekly report", now - 80000, todayEnd, null, 1, p1Id]);
  await database.runAsync("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)", [t3, "Update team documentation", now - 70000, tomorrow, null, 0, p1Id]);
  await database.runAsync("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)", [t4, "Buy groceries", now - 60000, todayEnd, null, 1, p2Id]);
  await database.runAsync("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)", [t5, "Schedule dentist appointment", now - 50000, yesterday, null, 0, p2Id]);
  await database.runAsync("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)", [t6, "Read a new book chapter", now - 40000, null, null, 0, null]);

  const s1 = Crypto.randomUUID();
  const s2 = Crypto.randomUUID();
  const s3 = Crypto.randomUUID();
  await database.runAsync("INSERT INTO subtasks VALUES (?, ?, ?, ?)", [s1, "Read through proposal", 1, t1]);
  await database.runAsync("INSERT INTO subtasks VALUES (?, ?, ?, ?)", [s2, "Add feedback notes", 0, t1]);
  await database.runAsync("INSERT INTO subtasks VALUES (?, ?, ?, ?)", [s3, "Get milk and eggs", 0, t4]);

  await database.runAsync("INSERT OR REPLACE INTO settings VALUES (?, ?)", ["hasSeeded", "true"]);
}
