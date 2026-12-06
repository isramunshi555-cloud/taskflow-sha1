
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Search,
  Plus,
  Sun,
  Moon,
  MoreHorizontal,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Zap,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Pencil,
  Trash2,
  ArrowRight,
  X,
  Save,
  Filter,
  GripVertical,
} from "lucide-react";

import {
  getTasks,
  createTask,
  moveTaskAPI,
  updateTaskAPI,
  deleteTaskAPI,
  removeToken,
} from "./services/taskService";

import NotificationBell from "./NotificationBell";

const columns = [
  { id: "todo", title: "To Do", icon: Circle },
  { id: "progress", title: "In Progress", icon: Clock3 },
  { id: "done", title: "Done", icon: CheckCircle2 },
];

const priorities = ["Low", "Medium", "High"];

const emptyTaskForm = {
  title: "",
  description: "",
  priority: "Medium",
  columnId: "todo",
  dueDate: "",
};

const organizeTasks = (taskList) => {
  const organized = {
    todo: [],
    progress: [],
    done: [],
  };

  taskList.forEach((task) => {
    if (organized[task.columnId]) {
      organized[task.columnId].push(task);
    }
  });

  Object.keys(organized).forEach((columnId) => {
    organized[columnId].sort(
      (a, b) => a.orderIndex - b.orderIndex
    );
  });

  return organized;
};

const matchesSearchPattern = (text, pattern) => {
  if (!pattern) return true;

  const normalizedText = String(text || "").toLowerCase();
  const normalizedPattern = pattern.toLowerCase();

  if (!normalizedPattern.includes("*")) {
    return normalizedText.includes(normalizedPattern);
  }

  const escapedPattern = normalizedPattern
    .split("*")
    .map((part) =>
      part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    )
    .join(".*");

  const regex = new RegExp(`^${escapedPattern}$`, "i");

  return regex.test(normalizedText);
};

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDateInputValue = (date) => {
  if (!date) return "";
  return String(date).slice(0, 10);
};

const getNotificationStorageKey = () => {
  try {
    const token = localStorage.getItem("taskflow-token");

    if (!token) return null;

    const tokenParts = token.split(".");

    if (tokenParts.length < 2) {
      return `taskflow-notifications-${token}`;
    }

    const base64 = tokenParts[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const paddedBase64 = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const payload = JSON.parse(atob(paddedBase64));

    const userId =
      payload.id ||
      payload.userId ||
      payload._id;

    return userId
      ? `taskflow-notifications-${userId}`
      : `taskflow-notifications-${token}`;
  } catch (error) {
    console.error(
      "Unable to identify notification storage account:",
      error
    );

    const token = localStorage.getItem("taskflow-token");

    return token
      ? `taskflow-notifications-${token}`
      : null;
  }
};

const loadSavedNotifications = () => {
  try {
    const storageKey = getNotificationStorageKey();

    if (!storageKey) return [];

    const saved = localStorage.getItem(storageKey);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to load saved notifications:", error);
    return [];
  }
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500";

const labelClasses =
  "mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";

function App() {
  const [tasks, setTasks] = useState({
    todo: [],
    progress: [],
    done: [],
  });
  const boardRevisionRef = useRef(0);
  const moveQueueRef = useRef(Promise.resolve());
  const latestMoveIdRef = useRef(0);
  const loadRequestIdRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to log out?"
    );

    if (!confirmed) return;

    removeToken();
    window.location.reload();
  };

  const [notifications, setNotifications] = useState(
    loadSavedNotifications
  );

  const addNotification = (type, title, message) => {
    const newNotification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      title,
      message,
      date: new Date().toISOString(),
      read: false,
    };

    setNotifications((current) =>
      [newNotification, ...current].slice(0, 30)
    );
  };

  useEffect(() => {
    try {
      const storageKey = getNotificationStorageKey();

      if (!storageKey) return;

      localStorage.setItem(
        storageKey,
        JSON.stringify(notifications)
      );
    } catch (err) {
      console.error("Unable to save notifications:", err);
    }
  }, [notifications]);

  const markNotificationRead = (notificationId) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        read: true,
      }))
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [selectedPriorities, setSelectedPriorities] = useState([]);
  const [selectedColumns, setSelectedColumns] = useState([]);

  const [openMenu, setOpenMenu] = useState(null);
  const [menuPlacement, setMenuPlacement] = useState("down");

  const menuContainerRef = useRef(null);

  const [editingTask, setEditingTask] = useState(null);
  const [addingTask, setAddingTask] = useState(false);

  const [addForm, setAddForm] = useState(emptyTaskForm);

  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    priority: "Medium",
    columnId: "todo",
    dueDate: "",
  });

  const [draggingTask, setDraggingTask] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("taskflow-theme") === "dark";
    } catch {
      return false;
    }
  });

  const loadTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const requestId = ++loadRequestIdRef.current;
      const result = await getTasks();
      if (requestId !== loadRequestIdRef.current) return;
      boardRevisionRef.current = result.revision;
      setTasks(organizeTasks(result.tasks));
    } catch (err) {
      console.error("Loading tasks failed:", err);
      setError(err.message || "Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase());
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const theme = darkMode ? "dark" : "light";

    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [darkMode]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        openMenu &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setOpenMenu(null);
      }

      if (
        accountMenuOpen &&
        !event.target.closest(".account-menu-container")
      ) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, [openMenu, accountMenuOpen]);

  const toggleTheme = () => {
    const nextTheme = !darkMode;
    setDarkMode(nextTheme);

    try {
      localStorage.setItem(
        "taskflow-theme",
        nextTheme ? "dark" : "light"
      );
    } catch (err) {
      console.error("Unable to save theme:", err);
    }
  };

  const togglePriorityFilter = (priority) => {
    setSelectedPriorities((current) =>
      current.includes(priority)
        ? current.filter((item) => item !== priority)
        : [...current, priority]
    );
  };

  const toggleColumnFilter = (columnId) => {
    setSelectedColumns((current) =>
      current.includes(columnId)
        ? current.filter((item) => item !== columnId)
        : [...current, columnId]
    );
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSelectedPriorities([]);
    setSelectedColumns([]);
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    selectedPriorities.length > 0 ||
    selectedColumns.length > 0;

  const getFilteredTasks = (columnId) => {
    return tasks[columnId].filter((task) => {
      const matchesSearch =
        matchesSearchPattern(task.title, debouncedSearch) ||
        matchesSearchPattern(task.description, debouncedSearch);

      const matchesPriority =
        selectedPriorities.length === 0 ||
        selectedPriorities.includes(task.priority);

      const matchesColumn =
        selectedColumns.length === 0 ||
        selectedColumns.includes(task.columnId);

      return (
        matchesSearch &&
        matchesPriority &&
        matchesColumn
      );
    });
  };

  const totalTasks = Object.values(tasks).reduce(
    (total, list) => total + list.length,
    0
  );

  const filteredTotal = columns.reduce(
    (total, column) =>
      total + getFilteredTasks(column.id).length,
    0
  );

  const getDeadlineStatus = (task) => {
    if (!task.dueDate || task.columnId === "done") {
      return null;
    }

    const dueDate = getDateInputValue(task.dueDate);
    const today = getLocalDateString();

    if (dueDate < today) return "overdue";
    if (dueDate === today) return "today";

    return "upcoming";
  };

  const formatDueDate = (date) => {
    if (!date) return "";

    const dateValue = getDateInputValue(date);
    const [year, month, day] = dateValue.split("-").map(Number);

    const parsedDate = new Date(year, month - 1, day);

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const addTask = (columnId = "todo") => {
    setError("");
    setNotice("");

    setAddForm({
      ...emptyTaskForm,
      columnId,
    });

    setAddingTask(true);
  };

  const handleAddChange = (field, value) => {
    setAddForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const closeAddModal = () => {
    if (saving) return;

    setAddingTask(false);
    setAddForm(emptyTaskForm);
  };

  const saveNewTask = async (event) => {
    event.preventDefault();

    if (!addForm.title.trim()) {
      setError("Task title cannot be empty.");
      return;
    }

    if (!priorities.includes(addForm.priority)) {
      setError("Please select a valid priority.");
      return;
    }

    if (!columns.some((c) => c.id === addForm.columnId)) {
      setError("Please select a valid board column.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const taskTitle = addForm.title.trim();

      const destination = columns.find(
        (column) => column.id === addForm.columnId
      );

      await createTask({
        title: taskTitle,
        description: addForm.description.trim(),
        priority: addForm.priority,
        columnId: addForm.columnId,
        dueDate: addForm.dueDate || null,
      });

      const result = await getTasks();
      boardRevisionRef.current = result.revision;
      setTasks(organizeTasks(result.tasks));

      addNotification(
        "created",
        "Task created",
        `"${taskTitle}" was added to ${destination.title}.`
      );

      setAddingTask(false);
      setAddForm(emptyTaskForm);
      setNotice("Task created successfully.");
    } catch (err) {
      console.error("Creating task failed:", err);
      setError(err.message || "Unable to create task.");
    } finally {
      setSaving(false);
    }
  };

  const moveTask = async (
    taskId,
    from,
    to,
    destinationIndex = null
  ) => {
    const moveId = ++latestMoveIdRef.current;
    const previousTasks = tasks;
    const sourceTasks = [...previousTasks[from]];
    const taskIndex = sourceTasks.findIndex((item) => item._id === taskId);

    if (taskIndex === -1) return;

    const [task] = sourceTasks.splice(taskIndex, 1);
    const destinationTasks = from === to ? sourceTasks : [...previousTasks[to]];
    const targetIndex = destinationIndex === null
      ? destinationTasks.length
      : Math.max(0, Math.min(destinationIndex, destinationTasks.length));

    destinationTasks.splice(targetIndex, 0, task);
    setError("");
    setNotice("");
    setTasks({
      ...previousTasks,
      [from]: sourceTasks,
      [to]: destinationTasks,
    });

    const queuedMove = moveQueueRef.current.then(async () => {
      const expectedRevision = boardRevisionRef.current;
      try {
        const result = await moveTaskAPI(
          taskId,
          to,
          targetIndex,
          expectedRevision
        );
        boardRevisionRef.current = result.revision;

        // Only the newest queued move may publish a refreshed snapshot.
        const refreshed = await getTasks();
        if (refreshed.revision >= boardRevisionRef.current) {
          boardRevisionRef.current = refreshed.revision;
          if (moveId === latestMoveIdRef.current) {
            setTasks(organizeTasks(refreshed.tasks));
          }
        }

        const destination = columns.find((column) => column.id === to);
        const isColumnChange = from !== to;
        addNotification(
          "moved",
          isColumnChange ? "Task moved" : "Task reordered",
          isColumnChange
            ? `"${task.title}" was moved to ${destination.title}.`
            : `"${task.title}" changed its position in ${destination.title}.`
        );
        if (moveId === latestMoveIdRef.current) {
          setNotice(isColumnChange
            ? `Task moved to ${destination.title}.`
            : "Task position updated successfully.");
        }
      } catch (err) {
        console.error("Moving task failed:", err);
        // A failed queued move may follow earlier successful moves; never
        // restore its old captured snapshot. Reload the server's authority.
        try {
          const refreshed = await getTasks();
          boardRevisionRef.current = refreshed.revision;
          if (moveId === latestMoveIdRef.current) {
            setTasks(organizeTasks(refreshed.tasks));
          }
        } catch (reloadError) {
          console.error("Board reconciliation failed:", reloadError);
        }
        if (moveId === latestMoveIdRef.current) {
          setError(err.message || "Task movement failed. The board was reconciled with the server.");
        }
      }
    });

    // Keep the queue usable after a failed operation; each operation handles
    // its own error and reconciliation.
    moveQueueRef.current = queuedMove.catch((error) => {
      console.error("Task move queue failed:", error);
    });
    return queuedMove;
  };

  const handleDragStart = (event, task, columnId) => {
    const dragData = {
      taskId: task._id,
      from: columnId,
    };

    setDraggingTask(dragData);

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(
      "text/plain",
      JSON.stringify(dragData)
    );
  };

  const handleDragOver = (event, columnId) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    setDragOverColumn(columnId);
  };

  const handleDropOnTask = async (
    event,
    targetTask,
    targetColumn
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const dragData = draggingTask;

    setDragOverColumn(null);
    setDraggingTask(null);

    if (!dragData) return;

    const { taskId, from } = dragData;

    if (taskId === targetTask._id) return;

    const destinationTasks = [...tasks[targetColumn]];

    if (from === targetColumn) {
      const sourceIndex = destinationTasks.findIndex(
        (item) => item._id === taskId
      );

      if (sourceIndex === -1) return;

      destinationTasks.splice(sourceIndex, 1);
    }

    const targetIndex = destinationTasks.findIndex(
      (item) => item._id === targetTask._id
    );

    if (targetIndex === -1) return;

    await moveTask(
      taskId,
      from,
      targetColumn,
      targetIndex
    );
  };

  const handleDropOnColumn = async (event, columnId) => {
    event.preventDefault();

    const dragData = draggingTask;

    setDragOverColumn(null);
    setDraggingTask(null);

    if (!dragData) return;

    if (dragData.from === columnId) return;

    await moveTask(
      dragData.taskId,
      dragData.from,
      columnId,
      tasks[columnId].length
    );
  };

  const handleDragEnd = () => {
    setDraggingTask(null);
    setDragOverColumn(null);
  };

  const editTask = (task) => {
    setOpenMenu(null);
    setError("");
    setNotice("");

    setEditingTask(task);

    setEditForm({
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "Medium",
      columnId: task.columnId || "todo",
      dueDate: getDateInputValue(task.dueDate),
    });
  };

  const closeEditModal = () => {
    if (saving) return;

    setEditingTask(null);

    setEditForm({
      title: "",
      description: "",
      priority: "Medium",
      columnId: "todo",
      dueDate: "",
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const saveTaskChanges = async (event) => {
    event.preventDefault();

    if (!editingTask) return;

    if (!editForm.title.trim()) {
      setError("Task title cannot be empty.");
      return;
    }

    if (!priorities.includes(editForm.priority)) {
      setError("Please select a valid priority.");
      return;
    }

    if (!columns.some((c) => c.id === editForm.columnId)) {
      setError("Please select a valid board column.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const originalColumn = editingTask.columnId;
      const newColumn = editForm.columnId;
      const originalTitle = editingTask.title;
      const updatedTitle = editForm.title.trim();

      await updateTaskAPI(editingTask._id, {
        title: updatedTitle,
        description: editForm.description.trim(),
        priority: editForm.priority,
        dueDate: editForm.dueDate || null,
      });

      if (originalColumn !== newColumn) {
        const destinationIndex = tasks[newColumn].length;

        const moveResult = await moveTaskAPI(
          editingTask._id,
          newColumn,
          destinationIndex,
          boardRevisionRef.current
        );
        boardRevisionRef.current = moveResult.revision;
      }

      const result = await getTasks();
      boardRevisionRef.current = result.revision;
      setTasks(organizeTasks(result.tasks));

      if (originalColumn !== newColumn) {
        const destination = columns.find(
          (column) => column.id === newColumn
        );

        addNotification(
          "moved",
          "Task updated and moved",
          `"${updatedTitle}" was moved to ${destination.title}.`
        );
      } else {
        addNotification(
          "updated",
          "Task updated",
          `"${originalTitle}" was updated successfully.`
        );
      }

      setEditingTask(null);
      setNotice("Task updated successfully.");
    } catch (err) {
      console.error("Updating task failed:", err);

      setError(err.message || "Unable to update task.");

      try {
        const result = await getTasks();
        boardRevisionRef.current = result.revision;
        setTasks(organizeTasks(result.tasks));
      } catch (refreshError) {
        console.error("Refreshing tasks failed:", refreshError);
      }
    } finally {
      setSaving(false);
    }
  };

  const removeTask = async (task) => {
    setOpenMenu(null);

    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setNotice("");

      await deleteTaskAPI(task._id);

      const data = await getTasks();
      setTasks(organizeTasks(data));

      addNotification(
        "deleted",
        "Task deleted",
        `"${task.title}" was deleted from your board.`
      );

      setNotice("Task deleted successfully.");
    } catch (err) {
      console.error("Deleting task failed:", err);
      setError(err.message || "Unable to delete task.");
    }
  };

  const toggleTaskMenu = (taskId, event) => {
    if (openMenu === taskId) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    setMenuPlacement(
      spaceBelow < 230 && spaceAbove > spaceBelow
        ? "up"
        : "down"
    );

    setOpenMenu(taskId);
  };

  const chipClasses = (active) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition-all duration-200 ${
      active
        ? "border-violet-500 bg-violet-100 text-violet-700 dark:border-violet-400 dark:bg-violet-500/20 dark:text-violet-200"
        : "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-violet-500"
    }`;

  const iconButtonClasses =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-violet-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-violet-300";

  const primaryButtonClasses =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-violet-600/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0";

  const priorityClasses = {
    low: "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    medium:
      "border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
    high: "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  };

  const renderTaskModal = (isEdit) => {
    const form = isEdit ? editForm : addForm;
    const change = isEdit ? handleEditChange : handleAddChange;
    const close = isEdit ? closeEditModal : closeAddModal;
    const submit = isEdit ? saveTaskChanges : saveNewTask;

    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div
          className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 dark:border-slate-700 dark:bg-slate-900"
          role="dialog"
          aria-modal="true"
          aria-labelledby={isEdit ? "edit-task-heading" : "add-task-heading"}
        >
          <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-br from-violet-50 to-white p-6 dark:border-slate-800 dark:from-violet-950/30 dark:to-slate-900 sm:p-8">
            <div>
              <span className="text-[10px] font-extrabold tracking-[0.2em] text-violet-600 dark:text-violet-400">
                TASK MANAGEMENT
              </span>

              <h2
                id={isEdit ? "edit-task-heading" : "add-task-heading"}
                className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
              >
                {isEdit ? "Edit Task" : "Create New Task"}
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {isEdit
                  ? "Update all task details in one place."
                  : "Add details and organize your new task."}
              </p>
            </div>

            <button
              type="button"
              className={iconButtonClasses}
              onClick={close}
              disabled={saving}
              aria-label="Close modal"
            >
              <X size={21} />
            </button>
          </div>

          <form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
            <div>
              <label htmlFor={isEdit ? "edit-title" : "add-title"} className={labelClasses}>
                Task Name *
              </label>

              <input
                id={isEdit ? "edit-title" : "add-title"}
                type="text"
                placeholder="Enter task name"
                value={form.title}
                onChange={(event) => change("title", event.target.value)}
                maxLength={120}
                required
                autoFocus
                className={inputClasses}
              />
            </div>

            <div>
              <label htmlFor={isEdit ? "edit-description" : "add-description"} className={labelClasses}>
                Description
              </label>

              <textarea
                id={isEdit ? "edit-description" : "add-description"}
                placeholder="Describe your task..."
                value={form.description}
                onChange={(event) => change("description", event.target.value)}
                rows={4}
                className={`${inputClasses} resize-y`}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={isEdit ? "edit-priority" : "add-priority"} className={labelClasses}>
                  Priority
                </label>

                <select
                  id={isEdit ? "edit-priority" : "add-priority"}
                  value={form.priority}
                  onChange={(event) => change("priority", event.target.value)}
                  className={inputClasses}
                >
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={isEdit ? "edit-column" : "add-column"} className={labelClasses}>
                  Board Column
                </label>

                <select
                  id={isEdit ? "edit-column" : "add-column"}
                  value={form.columnId}
                  onChange={(event) => change("columnId", event.target.value)}
                  className={inputClasses}
                >
                  {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor={isEdit ? "edit-due-date" : "add-due-date"} className={labelClasses}>
                Due Date (Optional)
              </label>

              <input
                id={isEdit ? "edit-due-date" : "add-due-date"}
                type="date"
                value={form.dueDate}
                onChange={(event) => change("dueDate", event.target.value)}
                className={inputClasses}
              />
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className={primaryButtonClasses}
              >
                {saving ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    {isEdit ? "Saving..." : "Creating..."}
                  </>
                ) : (
                  <>
                    {isEdit ? <Save size={16} /> : <Plus size={16} />}
                    {isEdit ? "Save Changes" : "Create Task"}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="flex min-h-screen bg-[#f6f7fb] text-slate-800 transition-colors duration-300 dark:bg-[#111522] dark:text-slate-100">

        {/* SIDEBAR */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#171c2b] md:flex">
          <div className="flex h-20 items-center gap-3 px-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/25">
              <Zap size={22} fill="currentColor" />
            </div>

            <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              task<span className="text-violet-600">flow</span>
            </span>
          </div>

          <div className="px-7 pb-4 pt-8 text-[10px] font-extrabold tracking-[0.2em] text-slate-400">
            WORKSPACE
          </div>

          <nav className="px-4">
            <button className="flex w-full items-center gap-3 rounded-xl bg-violet-50 px-4 py-3 text-sm font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
              <LayoutDashboard size={19} />
              My Workspace
            </button>
          </nav>

          <div className="mt-auto border-t border-slate-100 p-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
                IM
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  My Account
                </p>
                <p className="text-xs text-slate-400">
                  Personal workspace
                </p>
              </div>

              <div className="account-menu-container relative">
                <button
                  type="button"
                  className={iconButtonClasses}
                  aria-label="Account options"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((current) => !current)}
                >
                  <MoreHorizontal size={20} />
                </button>

                {accountMenuOpen && (
                  <div className="absolute bottom-12 right-0 z-50 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <span>↪</span>
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 md:ml-64">
          {/* TOPBAR */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-[#171c2b]/90 sm:px-8">
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="text-slate-400">Workspace</span>
              <span className="text-slate-300">/</span>
              <strong className="text-slate-800 dark:text-white">
                My Board
              </strong>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button
                className={iconButtonClasses}
                onClick={toggleTheme}
                aria-label="Toggle theme"
                title="Toggle theme"
              >
                {darkMode ? <Sun size={19} /> : <Moon size={19} />}
              </button>

              <NotificationBell
                notifications={notifications}
                onMarkAllRead={markAllNotificationsRead}
                onMarkRead={markNotificationRead}
                onClear={clearNotifications}
              />

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white">
                IM
              </div>
            </div>
          </header>

          {/* BOARD */}
          <section className="mx-auto max-w-[1600px] px-4 py-8 sm:px-8 lg:px-10">
            {/* HEADING */}
            <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="mb-3 text-[10px] font-extrabold tracking-[0.22em] text-violet-600 dark:text-violet-400">
                  PROJECT MANAGEMENT
                </div>

                <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  My Board
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/40" />
                </h1>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Plan, organize, and get things done.
                </p>
              </div>

              <button
                className={primaryButtonClasses}
                onClick={() => addTask("todo")}
                disabled={loading}
              >
                <Plus size={18} />
                Add task
              </button>
            </div>

            {/* SEARCH AND FILTERS */}
            <div className="mb-7 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#171c2b]">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    placeholder="Search tasks... Use * for wildcards"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Filter size={16} className="text-slate-400" />

                  <span className="mr-1 text-[11px] font-bold text-slate-400">
                    Priority:
                  </span>

                  {priorities.map((priority) => {
                    const active = selectedPriorities.includes(priority);

                    return (
                      <button
                        key={priority}
                        type="button"
                        onClick={() => togglePriorityFilter(priority)}
                        className={chipClasses(active)}
                        aria-pressed={active}
                      >
                        {active && <CheckCircle2 size={13} />}
                        {priority}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400">
                  Column:
                </span>

                {columns.map((column) => {
                  const active = selectedColumns.includes(column.id);

                  return (
                    <button
                      key={column.id}
                      type="button"
                      onClick={() => toggleColumnFilter(column.id)}
                      className={chipClasses(active)}
                      aria-pressed={active}
                    >
                      {active && <CheckCircle2 size={13} />}
                      {column.title}
                    </button>
                  );
                })}

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ml-1 inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-violet-600 transition hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
                  >
                    <X size={14} />
                    Clear filters
                  </button>
                )}

                <span className="ml-auto text-xs font-semibold text-slate-400">
                  {hasActiveFilters
                    ? `${filteredTotal} of ${totalTasks} tasks`
                    : `${totalTasks} tasks`}
                </span>
              </div>
            </div>

            {/* STATUS MESSAGES */}
            {loading && (
              <div
                role="status"
                className="mb-5 flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm font-medium text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300"
              >
                <RefreshCw size={17} className="animate-spin" />
                Loading tasks from MongoDB...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <span>{error}</span>

                <button
                  onClick={loadTasks}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 font-bold transition hover:bg-rose-100 dark:hover:bg-rose-500/20"
                >
                  <RefreshCw size={14} />
                  Retry
                </button>
              </div>
            )}

            {notice && (
              <p
                role="status"
                className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                {notice}
              </p>
            )}

            {/* KANBAN BOARD */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
              {columns.map((column, columnIndex) => {
                const Icon = column.icon;
                const visibleTasks = getFilteredTasks(column.id);

                const columnColors = {
                  todo: "text-slate-500 bg-slate-100 dark:bg-slate-700/50 dark:text-slate-300",
                  progress:
                    "text-blue-600 bg-blue-50 dark:bg-blue-500/10 dark:text-blue-300",
                  done:
                    "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300",
                };

                return (
                  <section
                    key={column.id}
                    onDragOver={(event) => handleDragOver(event, column.id)}
                    onDrop={(event) => handleDropOnColumn(event, column.id)}
                    className={`min-w-0 rounded-2xl border p-3 transition-all duration-200 sm:p-4 ${
                      dragOverColumn === column.id
                        ? "border-2 border-dashed border-violet-400 bg-violet-50/70 dark:bg-violet-500/5"
                        : "border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-[#171c2b]"
                    }`}
                  >
                    {/* COLUMN HEADING */}
                    <div className="mb-4 flex items-center justify-between px-1">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${columnColors[column.id]}`}
                        >
                          <Icon size={17} />
                        </div>

                        <h2 className="text-sm font-extrabold text-slate-800 dark:text-white">
                          {column.title}
                        </h2>

                        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-2 text-[10px] font-bold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                          {visibleTasks.length}
                        </span>
                      </div>
                    </div>

                    {/* TASK LIST */}
                    <div className="space-y-3">
                      {visibleTasks.map((task) => {
                        const actualTaskIndex =
                          tasks[column.id].findIndex(
                            (item) => item._id === task._id
                          );

                        const isMenuOpen = openMenu === task._id;

                        const isDragging =
                          draggingTask?.taskId === task._id;

                        const deadlineStatus = getDeadlineStatus(task);

                        const priorityKey = (
                          task.priority || "Medium"
                        ).toLowerCase();

                        return (
                          <article
                            key={task._id}
                            draggable={!loading && !saving}
                            onDragStart={(event) =>
                              handleDragStart(event, task, column.id)
                            }
                            onDragEnd={handleDragEnd}
                            onDragOver={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                            }}
                            onDrop={(event) =>
                              handleDropOnTask(event, task, column.id)
                            }
                            className={`group relative rounded-xl border bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-violet-500/5 dark:bg-[#202638] dark:hover:border-violet-500/40 ${
                              isMenuOpen
                                ? "z-20 border-violet-300 shadow-lg dark:border-violet-500/40"
                                : "border-slate-200 dark:border-slate-700"
                            } ${
                              isDragging
                                ? "opacity-40"
                                : "cursor-grab active:cursor-grabbing"
                            } ${
                              draggingTask &&
                              draggingTask.taskId !== task._id
                                ? "border-violet-300 dark:border-violet-500"
                                : ""
                            }`}
                          >
                            {/* CARD TOP */}
                            <div className="mb-3 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <GripVertical
                                  size={15}
                                  className="text-slate-300"
                                  title="Drag to move task"
                                />

                                <span
                                  className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider ${
                                    priorityClasses[priorityKey] ||
                                    priorityClasses.medium
                                  }`}
                                >
                                  {task.priority || "Medium"}
                                </span>
                              </div>

                              <div
                                className="relative"
                                ref={isMenuOpen ? menuContainerRef : null}
                              >
                                <button
                                  className={iconButtonClasses}
                                  aria-label={`Options for ${task.title}`}
                                  title="Task options"
                                  aria-expanded={isMenuOpen}
                                  onClick={(event) =>
                                    toggleTaskMenu(task._id, event)
                                  }
                                  onMouseDown={(event) =>
                                    event.stopPropagation()
                                  }
                                >
                                  <MoreHorizontal size={18} />
                                </button>

                                {isMenuOpen && (
                                  <div
                                    className={`absolute right-0 z-50 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-800 ${
                                      menuPlacement === "up"
                                        ? "bottom-full mb-2"
                                        : "top-full mt-2"
                                    }`}
                                    role="menu"
                                  >
                                    <button
                                      role="menuitem"
                                      onClick={() => editTask(task)}
                                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
                                    >
                                      <Pencil size={15} />
                                      Edit task
                                    </button>

                                    <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                                    <div className="px-3 py-2 text-[9px] font-extrabold tracking-widest text-slate-400">
                                      MOVE TO
                                    </div>

                                    {columns
                                      .filter(
                                        (item) => item.id !== column.id
                                      )
                                      .map((destination) => (
                                        <button
                                          key={destination.id}
                                          role="menuitem"
                                          onClick={() => {
                                            setOpenMenu(null);
                                            moveTask(
                                              task._id,
                                              column.id,
                                              destination.id
                                            );
                                          }}
                                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
                                        >
                                          <ArrowRight size={15} />
                                          {destination.title}
                                        </button>
                                      ))}

                                    <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                                    <button
                                      role="menuitem"
                                      onClick={() => removeTask(task)}
                                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-500/10"
                                    >
                                      <Trash2 size={15} />
                                      Delete task
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* CARD CONTENT */}
                            <h3 className="break-words text-sm font-bold leading-relaxed text-slate-800 dark:text-white">
                              {task.title}
                            </h3>

                            <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                              {task.description || "No description provided."}
                            </p>

                            {/* DEADLINE */}
                            {task.dueDate && (
                              <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                                <CalendarDays
                                  size={14}
                                  className={
                                    deadlineStatus === "overdue"
                                      ? "text-rose-500"
                                      : deadlineStatus === "today"
                                        ? "text-amber-500"
                                        : "text-slate-400"
                                  }
                                />

                                <span
                                  className={
                                    deadlineStatus === "overdue"
                                      ? "text-rose-500"
                                      : deadlineStatus === "today"
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-slate-500 dark:text-slate-400"
                                  }
                                >
                                  Due: {formatDueDate(task.dueDate)}
                                </span>

                                {deadlineStatus === "overdue" && (
                                  <span className="rounded-full bg-rose-100 px-2 py-1 text-[9px] font-bold text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                                    Overdue
                                  </span>
                                )}

                                {deadlineStatus === "today" && (
                                  <span className="rounded-full bg-amber-100 px-2 py-1 text-[9px] font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                    Due today
                                  </span>
                                )}

                                {deadlineStatus === "upcoming" && (
                                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                    Upcoming
                                  </span>
                                )}

                                {column.id === "done" && (
                                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                    Completed
                                  </span>
                                )}
                              </div>
                            )}

                            {/* CARD FOOTER */}
                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-700">
                              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                                <CalendarDays size={13} />

                                {task.createdAt
                                  ? new Date(task.createdAt).toLocaleDateString(
                                      "en-IN",
                                      {
                                        month: "short",
                                        day: "2-digit",
                                      }
                                    )
                                  : ""}
                              </span>

                              <div className="flex items-center gap-1">
                                {columnIndex > 0 && (
                                  <button
                                    title="Move left"
                                    aria-label={`Move ${task.title} to previous column`}
                                    onClick={() =>
                                      moveTask(
                                        task._id,
                                        column.id,
                                        columns[columnIndex - 1].id
                                      )
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-violet-100 hover:text-violet-600 dark:hover:bg-violet-500/20 dark:hover:text-violet-300"
                                  >
                                    ←
                                  </button>
                                )}

                                {columnIndex < columns.length - 1 && (
                                  <button
                                    title="Move right"
                                    aria-label={`Move ${task.title} to next column`}
                                    onClick={() =>
                                      moveTask(
                                        task._id,
                                        column.id,
                                        columns[columnIndex + 1].id
                                      )
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-violet-100 hover:text-violet-600 dark:hover:bg-violet-500/20 dark:hover:text-violet-300"
                                  >
                                    →
                                  </button>
                                )}

                                {actualTaskIndex > 0 && (
                                  <button
                                    title="Move up"
                                    aria-label={`Move ${task.title} up`}
                                    onClick={() =>
                                      moveTask(
                                        task._id,
                                        column.id,
                                        column.id,
                                        actualTaskIndex - 1
                                      )
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-violet-100 hover:text-violet-600 dark:hover:bg-violet-500/20 dark:hover:text-violet-300"
                                  >
                                    <ChevronUp size={16} />
                                  </button>
                                )}

                                {actualTaskIndex <
                                  tasks[column.id].length - 1 && (
                                  <button
                                    title="Move down"
                                    aria-label={`Move ${task.title} down`}
                                    onClick={() =>
                                      moveTask(
                                        task._id,
                                        column.id,
                                        column.id,
                                        actualTaskIndex + 1
                                      )
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-violet-100 hover:text-violet-600 dark:hover:bg-violet-500/20 dark:hover:text-violet-300"
                                  >
                                    <ChevronDown size={16} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}

                      {/* EMPTY STATE */}
                      {!loading && visibleTasks.length === 0 && (
                        <div className="flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-800/30">
                          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-700">
                            <Circle size={17} />
                          </div>

                          <p className="text-xs font-semibold text-slate-400">
                            {hasActiveFilters
                              ? "No matching tasks."
                              : "No tasks yet."}
                          </p>
                        </div>
                      )}

                      {/* ADD CARD */}
                      <button
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/50 py-3 text-xs font-bold text-slate-400 transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-800/30 dark:hover:border-violet-500 dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
                        onClick={() => addTask(column.id)}
                        disabled={loading}
                      >
                        <Plus size={16} />
                        Add a task
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        </main>

        {/* ADD TASK MODAL */}
        {addingTask && renderTaskModal(false)}

        {/* EDIT TASK MODAL */}
        {editingTask && renderTaskModal(true)}
      </div>
    </div>
  );
}

export default App;
