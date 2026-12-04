const STORAGE_KEY = "oibsip_todo_tasks_v1";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const prioritySelect = document.getElementById("prioritySelect");
const formFeedback = document.getElementById("formFeedback");
const pendingList = document.getElementById("pendingList");
const completedList = document.getElementById("completedList");
const pendingCount = document.getElementById("pendingCount");
const completedCount = document.getElementById("completedCount");
const pendingEmpty = document.getElementById("pendingEmpty");
const completedEmpty = document.getElementById("completedEmpty");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const progressText = document.getElementById("progressText");
const progressBar = document.getElementById("progressBar");

let tasks = loadTasks();
let editingTaskId = null;

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatTimestamp(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function addTask(text, priority = "Normal") {
  const newTask = {
    id: createTaskId(),
    text,
    priority,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
}

function toggleComplete(id) {
  const target = tasks.find((task) => task.id === id);
  if (!target) return;

  target.completed = !target.completed;
  target.completedAt = target.completed ? new Date().toISOString() : null;
  if (editingTaskId === id) {
    editingTaskId = null;
  }
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  if (editingTaskId === id) {
    editingTaskId = null;
  }
  saveTasks();
  renderTasks();
}

function updateTaskText(id, nextText) {
  const trimmed = nextText.trim();
  if (!trimmed) {
    formFeedback.textContent = "Task description cannot be empty.";
    return;
  }

  const target = tasks.find((task) => task.id === id);
  if (!target) return;

  target.text = trimmed;
  editingTaskId = null;
  formFeedback.textContent = "";
  saveTasks();
  renderTasks();
}

function buildTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " is-completed" : ""}`;

  if (editingTaskId === task.id) {
    const editRow = document.createElement("div");
    editRow.className = "inline-edit-row";

    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "inline-edit-input";
    editInput.value = task.text;
    editInput.maxLength = 140;
    editInput.setAttribute("aria-label", "Edit task text");

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn-sm btn-complete";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", () => updateTaskText(task.id, editInput.value));

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-sm";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      editingTaskId = null;
      formFeedback.textContent = "";
      renderTasks();
    });

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        updateTaskText(task.id, editInput.value);
      } else if (event.key === "Escape") {
        editingTaskId = null;
        renderTasks();
      }
    });

    editRow.append(editInput, saveBtn, cancelBtn);
    li.appendChild(editRow);
    setTimeout(() => editInput.focus(), 0);
    return li;
  }

  const mainRow = document.createElement("div");
  mainRow.className = "task-main";

  const textSpan = document.createElement("span");
  textSpan.className = "task-text";
  textSpan.textContent = task.text;

  const priority = task.priority || "Normal";
  const priorityBadge = document.createElement("span");
  priorityBadge.className = `priority-pill priority-${priority.toLowerCase()}`;
  priorityBadge.textContent = priority;

  mainRow.append(textSpan, priorityBadge);

  const meta = document.createElement("div");
  meta.className = "task-meta";
  meta.textContent = task.completed && task.completedAt
    ? `Added ${formatTimestamp(task.createdAt)} · Completed ${formatTimestamp(task.completedAt)}`
    : `Added ${formatTimestamp(task.createdAt)}`;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "btn-sm btn-complete";
  toggleBtn.textContent = task.completed ? "Mark Pending" : "Mark Complete";
  toggleBtn.addEventListener("click", () => toggleComplete(task.id));

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn-sm btn-edit";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => {
    editingTaskId = task.id;
    renderTasks();
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-sm btn-delete";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  actions.append(toggleBtn, editBtn, deleteBtn);
  li.append(mainRow, meta, actions);
  return li;
}

function renderTasks() {
  const pendingTasks = tasks.filter((task) => !task.completed);
  const completedTasks = tasks.filter((task) => task.completed);

  pendingList.innerHTML = "";
  completedList.innerHTML = "";

  pendingTasks.forEach((task) => pendingList.appendChild(buildTaskElement(task)));
  completedTasks.forEach((task) => completedList.appendChild(buildTaskElement(task)));

  pendingCount.textContent = `${pendingTasks.length} pending`;
  completedCount.textContent = `${completedTasks.length} completed`;

  pendingEmpty.hidden = pendingTasks.length > 0;
  completedEmpty.hidden = completedTasks.length > 0;
  clearCompletedBtn.hidden = completedTasks.length === 0;

  const total = tasks.length;
  const pct = total === 0 ? 0 : Math.round((completedTasks.length / total) * 100);
  if (progressText && progressBar) {
    progressText.textContent = `${completedTasks.length} of ${total} completed (${pct}%)`;
    progressBar.style.width = `${pct}%`;
  }
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = taskInput.value.trim();
  if (!value) {
    formFeedback.textContent = "Please enter a task before clicking Add Task.";
    taskInput.focus();
    return;
  }

  formFeedback.textContent = "";
  addTask(value, prioritySelect ? prioritySelect.value : "Normal");
  taskInput.value = "";
  taskInput.focus();
});

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
});

renderTasks();
