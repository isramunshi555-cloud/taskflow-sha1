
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
import "./App.css";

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

// GET A STABLE NOTIFICATION STORAGE KEY FOR THE LOGGED-IN USER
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
    console.error(
      "Unable to load saved notifications:",
      error
    );

    return [];
  }
};

function App() {
  const [tasks, setTasks] = useState({
    todo: [],
    progress: [],
    done: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // ACCOUNT MENU
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // LOGOUT
  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to log out?"
    );

    if (!confirmed) return;

    removeToken();
    window.location.reload();
  };

  // NOTIFICATIONS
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

  // SAVE NOTIFICATIONS AUTOMATICALLY
  useEffect(() => {
    try {
      const storageKey = getNotificationStorageKey();

      if (!storageKey) return;

      localStorage.setItem(
        storageKey,
        JSON.stringify(notifications)
      );
    } catch (err) {
      console.error(
        "Unable to save notifications:",
        err
      );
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

  // SEARCH
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // MULTI-SELECT FILTERS
  const [selectedPriorities, setSelectedPriorities] = useState([]);
  const [selectedColumns, setSelectedColumns] = useState([]);

  // MENUS
  const [openMenu, setOpenMenu] = useState(null);
  const [menuPlacement, setMenuPlacement] = useState("down");

  const menuContainerRef = useRef(null);

  // MODALS
  const [editingTask, setEditingTask] = useState(null);
  const [addingTask, setAddingTask] = useState(false);

  const [addForm, setAddForm] = useState(emptyTaskForm);

  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    priority: "Medium",
    columnId: "todo",
  });

  // DRAG AND DROP
  const [draggingTask, setDraggingTask] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  // THEME
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("taskflow-theme") === "dark";
    } catch {
      return false;
    }
  });

  // LOAD TASKS
  const loadTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTasks();
      setTasks(organizeTasks(data));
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

  // 300MS DEBOUNCED SEARCH
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase());
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  // THEME
  useEffect(() => {
    const theme = darkMode ? "dark" : "light";

    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [darkMode]);

  // CLOSE MENUS ON OUTSIDE CLICK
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

  // MULTI-SELECT FILTER HELPERS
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

  // FILTER TASKS
  const getFilteredTasks = (columnId) => {
    return tasks[columnId].filter((task) => {
      const searchableText =
        `${task.title || ""} ${task.description || ""}`.toLowerCase();

      const matchesSearch =
        searchableText.includes(debouncedSearch);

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

  // SEARCH AND FILTER COUNTS
  const totalTasks = Object.values(tasks).reduce(
    (total, list) => total + list.length,
    0
  );

  const filteredTotal = columns.reduce(
    (total, column) =>
      total + getFilteredTasks(column.id).length,
    0
  );

  // ADD TASK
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
      });

      const data = await getTasks();
      setTasks(organizeTasks(data));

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

  // MOVE AND REORDER TASKS
  const moveTask = async (
    taskId,
    from,
    to,
    destinationIndex = null
  ) => {
    const previousTasks = tasks;

    const sourceTasks = [...previousTasks[from]];

    const taskIndex = sourceTasks.findIndex(
      (item) => item._id === taskId
    );

    if (taskIndex === -1) return;

    const [task] = sourceTasks.splice(taskIndex, 1);

    const destinationTasks =
      from === to
        ? sourceTasks
        : [...previousTasks[to]];

    const targetIndex =
      destinationIndex === null
        ? destinationTasks.length
        : Math.max(
            0,
            Math.min(destinationIndex, destinationTasks.length)
          );

    destinationTasks.splice(targetIndex, 0, task);

    const optimisticTasks = {
      ...previousTasks,
      [from]: sourceTasks,
      [to]: destinationTasks,
    };

    setError("");
    setNotice("");
    setTasks(optimisticTasks);

    try {
      await moveTaskAPI(taskId, to, targetIndex);

      const data = await getTasks();
      setTasks(organizeTasks(data));

      const destination = columns.find(
        (column) => column.id === to
      );

      const isColumnChange = from !== to;

      addNotification(
        "moved",
        isColumnChange ? "Task moved" : "Task reordered",
        isColumnChange
          ? `"${task.title}" was moved to ${destination.title}.`
          : `"${task.title}" changed its position in ${destination.title}.`
      );

      setNotice(
        isColumnChange
          ? `Task moved to ${destination.title}.`
          : "Task position updated successfully."
      );
    } catch (err) {
      console.error("Moving task failed:", err);
      setTasks(previousTasks);

      setError(
        err.message ||
        "Task movement failed. Previous position restored."
      );
    }
  };

  // DRAG START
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

  // DRAG OVER COLUMN
  const handleDragOver = (event, columnId) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    setDragOverColumn(columnId);
  };

  // DROP ON A TASK CARD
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

  // DROP INTO COLUMN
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

  // EDIT TASK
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
      });

      if (originalColumn !== newColumn) {
        const destinationIndex = tasks[newColumn].length;

        await moveTaskAPI(
          editingTask._id,
          newColumn,
          destinationIndex
        );
      }

      const data = await getTasks();
      setTasks(organizeTasks(data));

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
        const data = await getTasks();
        setTasks(organizeTasks(data));
      } catch (refreshError) {
        console.error("Refreshing tasks failed:", refreshError);
      }
    } finally {
      setSaving(false);
    }
  };

  // DELETE TASK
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

  // TASK MENU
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

  // FILTER CHIP STYLES
  const chipStyle = (active) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 12px",
    borderRadius: "20px",
    border: active
      ? "1px solid #7061ed"
      : `1px solid ${darkMode ? "#414858" : "#e2e5ed"}`,
    background: active
      ? darkMode ? "#383052" : "#eeeaff"
      : darkMode ? "#202536" : "#ffffff",
    color: active
      ? darkMode ? "#c5baff" : "#6253dc"
      : "var(--text)",
    fontSize: "11px",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all .2s ease",
  });

  return (
    <div className={`app-shell ${darkMode ? "dark" : ""}`}>
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Zap size={21} />
          </div>
          <span>taskflow</span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <button className="nav-item active">
            <LayoutDashboard size={18} />
            <span>My Workspace</span>
          </button>
        </nav>

        {/* ACCOUNT SECTION */}
        <div className="sidebar-bottom">
          <div className="profile-avatar">IM</div>

          <div className="profile-info">
            <strong>My Account</strong>
            <span>Personal workspace</span>
          </div>

          <div
            className="account-menu-container"
            style={{ position: "relative" }}
          >
            <button
              type="button"
              className="icon-button"
              aria-label="Account options"
              aria-expanded={accountMenuOpen}
              onClick={() =>
                setAccountMenuOpen((current) => !current)
              }
            >
              <MoreHorizontal size={20} />
            </button>

            {accountMenuOpen && (
              <div
                className="account-dropdown"
                style={{
                  position: "absolute",
                  bottom: "45px",
                  right: "0",
                  width: "180px",
                  padding: "8px",
                  borderRadius: "10px",
                  background: "var(--card, #ffffff)",
                  border: "1px solid var(--border, #e2e5ed)",
                  boxShadow: "0 8px 25px rgba(0,0,0,0.15)",
                  zIndex: 1000,
                }}
              >
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    width: "100%",
                    padding: "11px",
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    border: "none",
                    borderRadius: "7px",
                    background: "transparent",
                    color: "#e05252",
                    fontWeight: 600,
                    cursor: "pointer",
                    textAlign: "left",
                    fontSize: "13px",
                  }}
                >
                  <span>↪</span>
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>
            <strong>My Board</strong>
          </div>

          <div className="topbar-actions">
            <button
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <NotificationBell
              notifications={notifications}
              onMarkAllRead={markAllNotificationsRead}
              onMarkRead={markNotificationRead}
              onClear={clearNotifications}
            />

            <div className="top-avatar">IM</div>
          </div>
        </header>

        <section className="board-section">
          {/* BOARD HEADING */}
          <div className="board-heading">
            <div>
              <div className="eyebrow">
                PROJECT MANAGEMENT
              </div>

              <h1>
                My Board <span className="board-dot" />
              </h1>

              <p>
                Plan, organize, and get things done.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => addTask("todo")}
              disabled={loading}
            >
              <Plus size={18} />
              Add task
            </button>
          </div>

          {/* SEARCH AND FILTER TOOLBAR */}
          <div
            className="board-toolbar"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <div className="search-box">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search task titles and descriptions..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "7px",
              }}
            >
              <Filter size={16} color="var(--muted)" />

              <span
                style={{
                  fontSize: "11px",
                  color: "var(--muted)",
                  fontWeight: 700,
                }}
              >
                Priority:
              </span>

              {priorities.map((priority) => {
                const active = selectedPriorities.includes(priority);

                return (
                  <button
                    key={priority}
                    type="button"
                    onClick={() => togglePriorityFilter(priority)}
                    style={chipStyle(active)}
                    aria-pressed={active}
                  >
                    {active && <CheckCircle2 size={13} />}
                    {priority}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "7px",
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  color: "var(--muted)",
                  fontWeight: 700,
                }}
              >
                Column:
              </span>

              {columns.map((column) => {
                const active = selectedColumns.includes(column.id);

                return (
                  <button
                    key={column.id}
                    type="button"
                    onClick={() => toggleColumnFilter(column.id)}
                    style={chipStyle(active)}
                    aria-pressed={active}
                  >
                    {active && <CheckCircle2 size={13} />}
                    {column.title}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  border: "none",
                  background: "transparent",
                  color: "#8173ef",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <X size={14} />
                Clear filters
              </button>
            )}

            <span className="task-total">
              {hasActiveFilters
                ? `${filteredTotal} of ${totalTasks} tasks`
                : `${totalTasks} tasks`}
            </span>
          </div>

          {/* STATUS MESSAGES */}
          {loading && (
            <p role="status">
              Loading tasks from MongoDB...
            </p>
          )}

          {error && (
            <div role="alert" className="error-message">
              {error}

              <button onClick={loadTasks}>
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          )}

          {notice && (
            <p role="status" className="success-message">
              {notice}
            </p>
          )}

          {/* KANBAN BOARD */}
          <div className="kanban-board">
            {columns.map((column, columnIndex) => {
              const Icon = column.icon;
              const visibleTasks = getFilteredTasks(column.id);

              return (
                <section
                  className="kanban-column"
                  key={column.id}
                  onDragOver={(event) =>
                    handleDragOver(event, column.id)
                  }
                  onDrop={(event) =>
                    handleDropOnColumn(event, column.id)
                  }
                  style={{
                    outline:
                      dragOverColumn === column.id
                        ? "2px dashed #8173ef"
                        : "none",
                    outlineOffset: "3px",
                    transition: "outline .2s",
                  }}
                >
                  <div className="column-heading">
                    <div className="column-title">
                      <Icon size={17} />
                      <h2>{column.title}</h2>

                      <span className="count">
                        {visibleTasks.length}
                      </span>
                    </div>

                    <button
                      className="icon-button small"
                      aria-label={`${column.title} options`}
                    >
                      <MoreHorizontal size={19} />
                    </button>
                  </div>

                  <div className="task-list">
                    {visibleTasks.map((task) => {
                      const actualTaskIndex =
                        tasks[column.id].findIndex(
                          (item) => item._id === task._id
                        );

                      const isMenuOpen =
                        openMenu === task._id;

                      const isDragging =
                        draggingTask?.taskId === task._id;

                      return (
                        <article
                          className={`task-card ${
                            isMenuOpen ? "task-card-menu-open" : ""
                          }`}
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
                            handleDropOnTask(
                              event,
                              task,
                              column.id
                            )
                          }
                          style={{
                            opacity: isDragging ? 0.4 : 1,
                            cursor: "grab",
                            borderColor:
                              draggingTask &&
                              draggingTask.taskId !== task._id
                                ? "#8173ef"
                                : undefined,
                          }}
                        >
                          <div className="task-card-top">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "7px",
                              }}
                            >
                              <GripVertical
                                size={14}
                                color="var(--muted)"
                                title="Drag to move task"
                              />

                              <span
                                className={`priority ${
                                  (task.priority || "medium").toLowerCase()
                                }`}
                              >
                                {task.priority}
                              </span>
                            </div>

                            <div
                              className="task-menu-container"
                              ref={
                                isMenuOpen
                                  ? menuContainerRef
                                  : null
                              }
                            >
                              <button
                                className="icon-button small"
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
                                  className={`task-dropdown ${
                                    menuPlacement === "up"
                                      ? "task-dropdown-up"
                                      : ""
                                  }`}
                                  role="menu"
                                >
                                  <button
                                    role="menuitem"
                                    onClick={() => editTask(task)}
                                    className="task-dropdown-item"
                                  >
                                    <Pencil size={15} />
                                    Edit task
                                  </button>

                                  <div className="task-dropdown-divider" />

                                  <div className="task-dropdown-label">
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
                                        className="task-dropdown-item"
                                      >
                                        <ArrowRight size={15} />
                                        {destination.title}
                                      </button>
                                    ))}

                                  <div className="task-dropdown-divider" />

                                  <button
                                    role="menuitem"
                                    onClick={() => removeTask(task)}
                                    className="task-dropdown-item delete-menu-item"
                                  >
                                    <Trash2 size={15} />
                                    Delete task
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <h3>{task.title}</h3>
                          <p>{task.description}</p>

                          <div className="task-card-footer">
                            <span>
                              <CalendarDays size={14} />

                              {new Date(
                                task.createdAt
                              ).toLocaleDateString("en-IN", {
                                month: "short",
                                day: "2-digit",
                              })}
                            </span>

                            <div className="task-move">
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
                                >
                                  <ChevronDown size={16} />
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}

                    {!loading && visibleTasks.length === 0 && (
                      <p className="empty-column">
                        {hasActiveFilters
                          ? "No matching tasks."
                          : "No tasks yet."}
                      </p>
                    )}

                    <button
                      className="add-card-button"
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
      {addingTask && (
        <div
          className="task-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAddModal();
            }
          }}
        >
          <div
            className={`task-modal ${
              darkMode ? "task-modal-dark" : ""
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-task-heading"
          >
            <div className="task-modal-header">
              <div>
                <span className="task-modal-eyebrow">
                  TASK MANAGEMENT
                </span>
                <h2 id="add-task-heading">Create New Task</h2>
                <p>Add details and organize your new task.</p>
              </div>

              <button
                type="button"
                className="task-modal-close"
                onClick={closeAddModal}
                disabled={saving}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={saveNewTask}
              className="task-edit-form"
            >
              <div className="task-form-field">
                <label htmlFor="add-title">Task Name *</label>

                <input
                  id="add-title"
                  type="text"
                  placeholder="Enter task name"
                  value={addForm.title}
                  onChange={(event) =>
                    handleAddChange("title", event.target.value)
                  }
                  maxLength={120}
                  required
                  autoFocus
                />
              </div>

              <div className="task-form-field">
                <label htmlFor="add-description">Description</label>

                <textarea
                  id="add-description"
                  placeholder="Describe your task..."
                  value={addForm.description}
                  onChange={(event) =>
                    handleAddChange(
                      "description",
                      event.target.value
                    )
                  }
                  rows={4}
                />
              </div>

              <div className="task-form-field">
                <label htmlFor="add-priority">Priority</label>

                <select
                  id="add-priority"
                  value={addForm.priority}
                  onChange={(event) =>
                    handleAddChange("priority", event.target.value)
                  }
                >
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              <div className="task-form-field">
                <label htmlFor="add-column">Board Column</label>

                <select
                  id="add-column"
                  value={addForm.columnId}
                  onChange={(event) =>
                    handleAddChange("columnId", event.target.value)
                  }
                >
                  {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="task-modal-footer">
                <button
                  type="button"
                  className="task-cancel-button"
                  onClick={closeAddModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="task-save-button"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="spin-icon" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Create Task
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TASK MODAL */}
      {editingTask && (
        <div
          className="task-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeEditModal();
            }
          }}
        >
          <div
            className={`task-modal ${
              darkMode ? "task-modal-dark" : ""
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-task-heading"
          >
            <div className="task-modal-header">
              <div>
                <span className="task-modal-eyebrow">
                  TASK MANAGEMENT
                </span>
                <h2 id="edit-task-heading">Edit Task</h2>
                <p>Update all task details in one place.</p>
              </div>

              <button
                type="button"
                className="task-modal-close"
                onClick={closeEditModal}
                disabled={saving}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={saveTaskChanges}
              className="task-edit-form"
            >
              <div className="task-form-field">
                <label htmlFor="edit-title">Task Name *</label>

                <input
                  id="edit-title"
                  type="text"
                  placeholder="Enter task name"
                  value={editForm.title}
                  onChange={(event) =>
                    handleEditChange("title", event.target.value)
                  }
                  maxLength={120}
                  required
                  autoFocus
                />
              </div>

              <div className="task-form-field">
                <label htmlFor="edit-description">Description</label>

                <textarea
                  id="edit-description"
                  placeholder="Describe your task..."
                  value={editForm.description}
                  onChange={(event) =>
                    handleEditChange(
                      "description",
                      event.target.value
                    )
                  }
                  rows={4}
                />
              </div>

              <div className="task-form-field">
                <label htmlFor="edit-priority">Priority</label>

                <select
                  id="edit-priority"
                  value={editForm.priority}
                  onChange={(event) =>
                    handleEditChange("priority", event.target.value)
                  }
                >
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              <div className="task-form-field">
                <label htmlFor="edit-column">Board Column</label>

                <select
                  id="edit-column"
                  value={editForm.columnId}
                  onChange={(event) =>
                    handleEditChange("columnId", event.target.value)
                  }
                >
                  {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="task-modal-footer">
                <button
                  type="button"
                  className="task-cancel-button"
                  onClick={closeEditModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="task-save-button"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="spin-icon" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
