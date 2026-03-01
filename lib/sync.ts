import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiUrl } from "./query-client";
import { fetch } from "expo/fetch";

const SYNC_EMAIL_KEY = "@simplrr_sync_email";

export async function getSyncEmail(): Promise<string | null> {
  return AsyncStorage.getItem(SYNC_EMAIL_KEY);
}

export async function setSyncEmail(email: string): Promise<void> {
  await AsyncStorage.setItem(SYNC_EMAIL_KEY, email.toLowerCase().trim());
}

export async function clearSyncEmail(): Promise<void> {
  await AsyncStorage.removeItem(SYNC_EMAIL_KEY);
}

export async function registerUser(profile: {
  email: string;
  password: string;
  name: string;
  photoUri?: string | null;
  mobile?: string;
  inspirationMode?: string;
  dataConsent?: boolean;
  createdAt?: number;
}): Promise<{ success: boolean; isExisting: boolean; email: string }> {
  const baseUrl = getApiUrl();
  const res = await fetch(new URL("/api/auth/register", baseUrl).toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const err = new Error(data?.error || "Registration failed") as any;
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function loginUser(email: string, password: string): Promise<any> {
  const baseUrl = getApiUrl();
  const res = await fetch(new URL("/api/auth/login", baseUrl).toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || "Login failed");
  }
  return res.json();
}

export async function pushSync(email: string, data: {
  projects: any[];
  tasks: any[];
  subtasks: any[];
  listGroups: any[];
  tags: any[];
  settings: { key: string; value: string }[];
  profile: any;
}): Promise<void> {
  const baseUrl = getApiUrl();
  const res = await fetch(new URL("/api/sync/push", baseUrl).toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, ...data }),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("Push sync failed:", text);
  }
}

export async function deleteAccount(email: string, password: string): Promise<void> {
  const baseUrl = getApiUrl();
  const res = await fetch(new URL("/api/auth/delete-account", baseUrl).toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || "Failed to delete account");
  }
}

export async function pullSync(email: string): Promise<any> {
  const baseUrl = getApiUrl();
  const res = await fetch(new URL(`/api/sync/pull/${encodeURIComponent(email)}`, baseUrl).toString());
  if (!res.ok) {
    if (res.status === 404) return null;
    const text = await res.text();
    throw new Error(text);
  }
  return res.json();
}
