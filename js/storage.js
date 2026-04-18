import { normalizeTask } from "./utils.js";

export const STORAGE_TASKS = "tasks";
export const STORAGE_THEME = "taskManager_theme";

export function loadTaskArray() {
  try {
    const raw = localStorage.getItem(STORAGE_TASKS);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) {
      return { tasks: [], loadError: false };
    }
    return {
      tasks: parsed.map((t) => normalizeTask(t)).filter(Boolean),
      loadError: false,
    };
  } catch {
    return { tasks: [], loadError: true };
  }
}

/** @param {import('./utils.js').Task[]} tasks */
export function saveTaskArray(tasks) {
  try {
    localStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks));
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false };
  }
}

export function applyThemeFromStorage() {
  const stored = localStorage.getItem(STORAGE_THEME);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = stored === "dark" || stored === "light" ? stored : prefersDark ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
}

/** @param {'light' | 'dark'} theme */
export function persistTheme(theme) {
  localStorage.setItem(STORAGE_THEME, theme);
}

export function getDocumentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function toggleDocumentTheme() {
  const next = getDocumentTheme() === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  persistTheme(next);
}

/** @param {import('./utils.js').Task[]} tasks */
export function buildExportPayload(tasks) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
  };
}

/** @param {string} jsonString @returns {import('./utils.js').Task[]} */
export function parseBackupTasks(jsonString) {
  const data = JSON.parse(jsonString);
  let list = [];
  if (Array.isArray(data)) list = data;
  else if (data && Array.isArray(data.tasks)) list = data.tasks;
  else throw new Error("Invalid backup format");
  return list.map((t) => normalizeTask(t)).filter((t) => t && t.text);
}
