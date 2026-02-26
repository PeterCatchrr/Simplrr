export interface Project {
  id: string;
  name: string;
  emoji: string;
  notes: string;
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  createdAt: number;
  dueDate: number | null;
  completedAt: number | null;
  isFocus: boolean;
  projectId: string | null;
}

export interface Subtask {
  id: string;
  title: string;
  isDone: boolean;
  taskId: string;
}

export interface InspirationItem {
  type: "quote" | "verse";
  text: string;
  reference?: string;
}
