import { escapeHtml, isOverdue, dueLabel } from "./utils.js";

let toastTimer = 0;

export function showToast(message) {
  window.clearTimeout(toastTimer);
  let el = document.getElementById("taskManagerToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "taskManagerToast";
    el.setAttribute("role", "status");
    el.style.cssText =
      "position:fixed;bottom:1.25rem;left:50%;transform:translateX(-50%);background:var(--surface);color:var(--text);border:1px solid var(--border);padding:0.65rem 1rem;border-radius:10px;box-shadow:var(--shadow);font-size:0.9rem;z-index:1000;max-width:90%;";
    document.body.appendChild(el);
  }
  el.textContent = message;
  toastTimer = window.setTimeout(() => {
    el.textContent = "";
  }, 3200);
}

/**
 * @param {import('./utils.js').Task[]} filteredTasks
 * @param {{ editingId: number | null, canReorder: boolean }} ctx
 */
export function buildTaskListHtml(filteredTasks, ctx) {
  const { editingId, canReorder } = ctx;
  return filteredTasks
    .map((task) => {
      const overdue = isOverdue(task);
      const due = dueLabel(task);
      const isEditing = editingId === task.id;

      const body = isEditing
        ? `<input type="text" class="task-edit-input" data-edit-id="${task.id}" value="${escapeHtml(task.text)}" />`
        : `<span class="task-text" title="Double-click to edit">${escapeHtml(task.text)}</span>`;

      const metaParts = [
        `<span class="priority-badge priority-badge--${task.priority}">${task.priority}</span>`,
      ];
      if (due) {
        metaParts.push(`<span class="${due.className}">${escapeHtml(due.text)}</span>`);
      }

      return `
            <li
              class="task-item ${task.completed ? "completed" : ""} ${overdue ? "is-overdue" : ""}"
              data-id="${task.id}"
              ${canReorder ? 'draggable="true"' : 'draggable="false"'}
            >
              ${
                canReorder
                  ? `<span class="drag-handle" title="Drag to reorder" aria-hidden="true">⋮⋮</span>`
                  : `<span class="drag-handle" style="opacity:0.35;cursor:default" title="Reorder available in All view without search">⋮⋮</span>`
              }
              <input type="checkbox" class="task-check" data-action="toggle" data-id="${
                task.id
              }" ${task.completed ? "checked" : ""} aria-label="Mark complete" />
              <div class="task-body">
                ${body}
                <div class="task-meta">${metaParts.join("")}</div>
              </div>
              <div class="task-actions">
                <button type="button" class="btn btn-ghost btn-icon" data-action="edit" data-id="${
                  task.id
                }" title="Edit task (or double-click text)">✎</button>
                <button type="button" class="btn btn-danger" data-action="delete" data-id="${
                  task.id
                }">Delete</button>
              </div>
            </li>
          `;
    })
    .join("");
}

/**
 * @param {import('./utils.js').Task[]} tasks
 * @param {Record<string, HTMLElement | null>} el
 */
export function updateStatsPanel(tasks, el) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = total - completed;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  const overdue = tasks.filter((t) => !t.completed && isOverdue(t)).length;
  const highPri = tasks.filter((t) => !t.completed && t.priority === "high").length;

  if (el.totalTasks) el.totalTasks.textContent = String(total);
  if (el.activeTasks) el.activeTasks.textContent = String(active);
  if (el.completedTasks) el.completedTasks.textContent = String(completed);
  if (el.completionRate) el.completionRate.textContent = `${pct}%`;
  if (el.overdueActive) el.overdueActive.textContent = String(overdue);
  if (el.highPriorityActive) el.highPriorityActive.textContent = String(highPri);
}
