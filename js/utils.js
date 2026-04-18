/** @typedef {{ id: number, text: string, completed: boolean, createdAt: string, dueDate: string | null, priority: string }} Task */

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function createDefaultTask(text, overrides = {}) {
  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
    dueDate: null,
    priority: "medium",
    ...overrides,
  };
}

/** @param {unknown} t @returns {Task | null} */
export function normalizeTask(t) {
  if (!t || typeof t !== "object") return null;
  const o = /** @type {Record<string, unknown>} */ (t);
  const id =
    typeof o.id === "number" && !Number.isNaN(o.id) ? o.id : Date.now() + Math.floor(Math.random() * 10000);
  const text = typeof o.text === "string" ? o.text : "";
  const completed = Boolean(o.completed);
  const createdAt = typeof o.createdAt === "string" ? o.createdAt : new Date().toISOString();
  const dueDate =
    o.dueDate === null || o.dueDate === undefined || o.dueDate === ""
      ? null
      : typeof o.dueDate === "string"
        ? o.dueDate
        : null;
  const priority = ["low", "medium", "high"].includes(String(o.priority)) ? String(o.priority) : "medium";
  return { id, text, completed, createdAt, dueDate, priority };
}

/** @param {Task} task */
export function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const due = new Date(task.dueDate + "T23:59:59");
  return due < new Date();
}

/** @param {Task} task @returns {{ text: string, className: string } | ""} */
export function dueLabel(task) {
  if (!task.dueDate) return "";
  const d = new Date(task.dueDate + "T12:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(d);
  dueDay.setHours(0, 0, 0, 0);
  const diff = Math.round((dueDay - today) / 86400000);
  const fmt = d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  if (isOverdue(task)) return { text: `Overdue · ${fmt}`, className: "due-badge due-badge--overdue" };
  if (diff === 0) return { text: `Due today`, className: "due-badge due-badge--soon" };
  if (diff === 1) return { text: `Due tomorrow`, className: "due-badge due-badge--soon" };
  if (diff > 1 && diff <= 7) return { text: `Due in ${diff} days`, className: "due-badge due-badge--soon" };
  return { text: `Due ${fmt}`, className: "due-badge" };
}

/**
 * @param {Task[]} tasks
 * @param {string} currentFilter
 * @param {string} searchQuery
 */
export function getFilteredTasks(tasks, currentFilter, searchQuery) {
  let list = [...tasks];
  switch (currentFilter) {
    case "active":
      list = list.filter((t) => !t.completed);
      break;
    case "completed":
      list = list.filter((t) => t.completed);
      break;
    default:
      break;
  }
  const q = searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter((t) => t.text.toLowerCase().includes(q));
  }
  return list;
}
