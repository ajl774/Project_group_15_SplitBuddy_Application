import { createMockData, type AppData } from "../data/mockData";

// Dashboard data is kept per user in this browser because the server has no group, expense or
// payment routes yet. Replace these two functions with fetch("/api/...") calls when they exist.
const keyFor = (userId: number) => `splitbuddy.data.v1.${userId}`;

export function loadData(userId: number): AppData {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    if (raw) return JSON.parse(raw) as AppData;
  } catch {
    // Fall through to sample data.
  }
  return createMockData();
}

export function saveData(userId: number, data: AppData) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(data));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}
