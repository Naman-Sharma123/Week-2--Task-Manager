import { createDefaultTask, getFilteredTasks } from "./utils.js";
import {
  loadTaskArray,
  saveTaskArray,
  applyThemeFromStorage,
  toggleDocumentTheme,
  buildExportPayload,
  parseBackupTasks,
} from "./storage.js";
import { showToast, buildTaskListHtml, updateStatsPanel } from "./ui.js";

class TaskManager {
  constructor() {
    this.tasks = [];
    this.currentFilter = "all";
    this.searchQuery = "";
    this.editingId = null;
    this.draggedId = null;

    this.elements = {
      form: document.getElementById("taskForm"),
      taskInput: document.getElementById("taskInput"),
      taskInputError: document.getElementById("taskInputError"),
      dueDate: document.getElementById("dueDate"),
      priority: document.getElementById("priority"),
      taskList: document.getElementById("taskList"),
      emptyState: document.getElementById("emptyState"),
      totalTasks: document.getElementById("totalTasks"),
      activeTasks: document.getElementById("activeTasks"),
      completedTasks: document.getElementById("completedTasks"),
      completionRate: document.getElementById("completionRate"),
      overdueActive: document.getElementById("overdueActive"),
      highPriorityActive: document.getElementById("highPriorityActive"),
      searchInput: document.getElementById("searchInput"),
      clearCompleted: document.getElementById("clearCompleted"),
      exportBackup: document.getElementById("exportBackup"),
      importBackup: document.getElementById("importBackup"),
      themeToggle: document.getElementById("themeToggle"),
    };

    this.init();
  }

  init() {
    applyThemeFromStorage();
    this.loadTasks();
    this.setupEventListeners();
    this.renderTasks();
  }

  loadTasks() {
    const { tasks, loadError } = loadTaskArray();
    this.tasks = tasks;
    if (loadError) {
      showToast("Could not load saved tasks. Starting fresh.");
    }
  }

  saveTasks() {
    const { ok } = saveTaskArray(this.tasks);
    if (!ok) {
      showToast("Storage full or unavailable. Changes may not persist.");
    }
  }

  setupEventListeners() {
    const { form, taskList, searchInput, clearCompleted, exportBackup, importBackup, themeToggle } =
      this.elements;

    form.addEventListener("submit", (e) => this.onFormSubmit(e));
    taskList.addEventListener("dblclick", (e) => this.onTaskListDblClick(e));
    taskList.addEventListener("click", (e) => this.onTaskListClick(e));
    taskList.addEventListener("change", (e) => this.onTaskListChange(e));
    taskList.addEventListener("keydown", (e) => this.onTaskListKeydown(e));
    taskList.addEventListener("focusout", (e) => this.onTaskListFocusOut(e));

    taskList.addEventListener("dragstart", (e) => this.onDragStart(e));
    taskList.addEventListener("dragend", (e) => this.onDragEnd(e));
    taskList.addEventListener("dragover", (e) => this.onDragOver(e));
    taskList.addEventListener("dragleave", (e) => this.onDragLeave(e));
    taskList.addEventListener("drop", (e) => this.onDrop(e));

    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value;
      this.renderTasks();
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        this.currentFilter = btn.dataset.filter || "all";
        this.renderTasks();
      });
    });

    clearCompleted.addEventListener("click", () => this.clearCompleted());
    exportBackup.addEventListener("click", () => this.exportBackup());
    importBackup.addEventListener("change", (e) => this.importBackup(e));
    themeToggle.addEventListener("click", () => {
      toggleDocumentTheme();
    });

    document.addEventListener("keydown", (e) => this.onGlobalKeydown(e));
  }

  onFormSubmit(e) {
    e.preventDefault();
    const { taskInput, taskInputError, dueDate, priority } = this.elements;
    const text = taskInput.value;
    taskInputError.textContent = "";

    const trimmed = text.trim();
    if (!trimmed) {
      taskInputError.textContent = "Please enter a task description.";
      taskInput.focus();
      return;
    }
    if (trimmed.length > 500) {
      taskInputError.textContent = "Task is too long (max 500 characters).";
      taskInput.focus();
      return;
    }

    const due = dueDate.value || null;
    const pri = priority.value;

    this.addTask(trimmed, { dueDate: due, priority: pri });
    taskInput.value = "";
    dueDate.value = "";
    priority.value = "medium";
    taskInput.focus();
  }

  addTask(text, options = {}) {
    const task = createDefaultTask(text, {
      dueDate: options.dueDate ?? null,
      priority: options.priority ?? "medium",
    });
    this.tasks.push(task);
    this.saveTasks();
    this.renderTasks();
  }

  deleteTask(id, { animate = true } = {}) {
    const li = this.elements.taskList.querySelector(`[data-id="${id}"]`);
    if (animate && li) {
      li.classList.add("removing");
      const done = () => {
        li.removeEventListener("animationend", done);
        this.tasks = this.tasks.filter((t) => t.id !== id);
        if (this.editingId === id) this.editingId = null;
        this.saveTasks();
        this.renderTasks();
      };
      li.addEventListener("animationend", done);
      return;
    }
    this.tasks = this.tasks.filter((t) => t.id !== id);
    if (this.editingId === id) this.editingId = null;
    this.saveTasks();
    this.renderTasks();
  }

  toggleComplete(id) {
    this.tasks = this.tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task,
    );
    this.saveTasks();
    this.renderTasks();
  }

  startEdit(id) {
    this.editingId = id;
    this.renderTasks();
    requestAnimationFrame(() => {
      const input = this.elements.taskList.querySelector(`[data-edit-id="${id}"]`);
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  commitEdit(id, newText) {
    const trimmed = newText.trim();
    if (!trimmed) {
      showToast("Task text cannot be empty.");
      this.editingId = id;
      this.renderTasks();
      return;
    }
    this.tasks = this.tasks.map((t) => (t.id === id ? { ...t, text: trimmed } : t));
    this.editingId = null;
    this.saveTasks();
    this.renderTasks();
  }

  cancelEdit() {
    this.editingId = null;
    this.renderTasks();
  }

  clearCompleted() {
    const count = this.tasks.filter((t) => t.completed).length;
    if (count === 0) {
      showToast("No completed tasks to clear.");
      return;
    }
    if (!window.confirm(`Remove ${count} completed task(s)?`)) return;
    this.tasks = this.tasks.filter((t) => !t.completed);
    this.saveTasks();
    this.renderTasks();
  }

  exportBackup() {
    const payload = buildExportPayload(this.tasks);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tasks-backup-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded.");
  }

  importBackup(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const normalized = parseBackupTasks(String(reader.result));
        if (normalized.length === 0) {
          showToast("Backup contained no valid tasks.");
          return;
        }
        if (
          !window.confirm(
            `Import ${normalized.length} task(s)? This will replace your current list.`,
          )
        ) {
          return;
        }
        this.tasks = normalized;
        this.editingId = null;
        this.saveTasks();
        this.renderTasks();
        showToast("Backup imported successfully.");
      } catch (err) {
        console.error(err);
        showToast("Invalid or corrupted backup file.");
      }
    };
    reader.onerror = () => showToast("Could not read file.");
    reader.readAsText(file);
  }

  canReorder() {
    return this.currentFilter === "all" && !this.searchQuery.trim();
  }

  onDragStart(e) {
    if (!this.canReorder()) {
      e.preventDefault();
      return;
    }
    const li = e.target.closest(".task-item");
    if (!li || !e.target.closest(".drag-handle")) {
      e.preventDefault();
      return;
    }
    this.draggedId = Number(li.dataset.id);
    li.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(this.draggedId));
  }

  onDragEnd(e) {
    const li = e.target.closest(".task-item");
    if (li) li.classList.remove("is-dragging");
    this.elements.taskList.querySelectorAll(".task-item.is-drag-over").forEach((el) => {
      el.classList.remove("is-drag-over");
    });
    this.draggedId = null;
  }

  onDragOver(e) {
    if (!this.canReorder() || this.draggedId == null) return;
    e.preventDefault();
    const li = e.target.closest(".task-item");
    if (!li || Number(li.dataset.id) === this.draggedId) return;
    li.classList.add("is-drag-over");
  }

  onDragLeave(e) {
    const li = e.target.closest(".task-item");
    if (li) li.classList.remove("is-drag-over");
  }

  onDrop(e) {
    if (!this.canReorder() || this.draggedId == null) return;
    e.preventDefault();
    const targetLi = e.target.closest(".task-item");
    if (!targetLi) return;
    const targetId = Number(targetLi.dataset.id);
    const draggedId = this.draggedId;
    targetLi.classList.remove("is-drag-over");

    if (targetId === draggedId) return;

    const ids = [...this.elements.taskList.children].map((child) => Number(child.dataset.id));
    const from = ids.indexOf(draggedId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;

    const nextIds = [...ids];
    const [moved] = nextIds.splice(from, 1);
    nextIds.splice(to, 0, moved);

    const byId = new Map(this.tasks.map((t) => [t.id, t]));
    this.tasks = nextIds.map((id) => byId.get(id)).filter(Boolean);
    this.saveTasks();
    this.renderTasks();
  }

  getFilteredTasks() {
    return getFilteredTasks(this.tasks, this.currentFilter, this.searchQuery);
  }

  renderTasks() {
    const { taskList, emptyState } = this.elements;
    const filtered = this.getFilteredTasks();

    emptyState.hidden = filtered.length > 0;
    taskList.innerHTML = buildTaskListHtml(filtered, {
      editingId: this.editingId,
      canReorder: this.canReorder(),
    });

    updateStatsPanel(this.tasks, this.elements);
  }

  onTaskListDblClick(e) {
    const textEl = e.target.closest(".task-text");
    if (!textEl) return;
    const li = textEl.closest(".task-item");
    if (!li) return;
    const id = Number(li.dataset.id);
    if (!Number.isFinite(id)) return;
    e.preventDefault();
    this.startEdit(id);
  }

  onTaskListClick(e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;
    if (action === "delete") this.deleteTask(id);
    if (action === "edit") this.startEdit(id);
  }

  onTaskListChange(e) {
    const cb = e.target.closest('input[type="checkbox"][data-action="toggle"]');
    if (!cb) return;
    this.toggleComplete(Number(cb.dataset.id));
  }

  onTaskListKeydown(e) {
    const input = e.target.closest(".task-edit-input");
    if (!input) return;
    const id = Number(input.dataset.editId);
    if (e.key === "Enter") {
      e.preventDefault();
      this.commitEdit(id, input.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.cancelEdit();
    }
  }

  onTaskListFocusOut(e) {
    const input = e.target.closest(".task-edit-input");
    if (!input) return;
    const id = Number(input.dataset.editId);
    const row = input.closest(".task-item");
    const rt = e.relatedTarget;
    if (rt && row && row.contains(rt) && rt.closest('button[data-action="delete"]')) {
      this.editingId = null;
      return;
    }
    window.setTimeout(() => {
      if (this.editingId !== id) return;
      const active = document.activeElement;
      if (active && active.classList && active.classList.contains("task-edit-input")) return;
      this.commitEdit(id, input.value);
    }, 0);
  }

  onGlobalKeydown(e) {
    const tag = (e.target && e.target.tagName) || "";
    const inField =
      tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target.isContentEditable;

    if (e.key === "Escape" && this.editingId != null) {
      if (e.target.classList && e.target.classList.contains("task-edit-input")) return;
      this.cancelEdit();
    }

    if (e.key === "/" && !inField) {
      e.preventDefault();
      this.elements.searchInput.focus();
    }

    if ((e.key === "t" || e.key === "T") && !inField) {
      e.preventDefault();
      toggleDocumentTheme();
    }
  }
}

window.taskManager = new TaskManager();
