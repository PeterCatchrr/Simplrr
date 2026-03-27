export interface Project {
  id: string;
  name: string;
  emoji: string;
  notes: string;
  color: string;
  groupId: string | null;
  sortOrder: number;
  createdAt: number;
  backgroundTheme: string | null;
}

export interface ListGroup {
  id: string;
  name: string;
  color?: string;
  isExpanded: boolean;
  sortOrder: number;
  createdAt: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  createdAt: number;
  dueDate: number | null;
  completedAt: number | null;
  isFocus: boolean;
  isImportant: boolean;
  projectId: string | null;
  tags: string[];
  notes: string;
  images?: string[];
  lastInteractedAt?: number;
  declutterDismissedAt?: number;
}

export interface Subtask {
  id: string;
  title: string;
  isDone: boolean;
  taskId: string;
}

export interface UserProfile {
  name: string;
  email: string;
  photoUri: string | null;
  mobile: string;
  inspirationMode: "quote" | "verse";
  dataConsent: boolean;
  hasCompletedOnboarding: boolean;
  createdAt: number;
}

export interface InspirationItem {
  type: "quote" | "verse";
  text: string;
  reference?: string;
}
