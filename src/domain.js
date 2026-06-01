(function initDomain(global) {
  const STORAGE_KEY = "taskgrid.state.v1";

  const DEFAULT_GROUPS = [
    { id: "private", name: "Private", color: "#2f7d6d" },
    { id: "work", name: "Work", color: "#4d6fb3" },
    { id: "academic", name: "Academic", color: "#8a5a9e" },
  ];

  const TASK_STATUSES = ["Planned", "In Progress", "Done", "On Hold", "Dropped"];
  const TASK_PRIORITIES = ["Normal", "High", "Critical"];
  const IDEA_STATUSES = ["Captured", "Exploring", "Parked", "Ready"];
  const PROJECT_STAGES = [
    "Planned",
    "Active",
    "Critical",
    "On Hold",
    "Validation",
    "Done",
    "Dropped",
  ];

  function createInitialState() {
    return {
      version: 1,
      metadata: {
        lastSavedAt: null,
      },
      groups: DEFAULT_GROUPS,
      projectStages: PROJECT_STAGES,
      tasks: [],
      ideas: [],
      projects: [],
    };
  }

  function createId(prefix) {
    const randomPart = Math.random().toString(36).slice(2, 8);
    return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
  }

  function normalizeTags(value) {
    return value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  function toDateKey(date) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function parseDateKey(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function startOfWeek(date) {
    const value = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = value.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    value.setDate(value.getDate() + mondayOffset);
    return value;
  }

  function addDays(date, days) {
    const value = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    value.setDate(value.getDate() + days);
    return value;
  }

  function formatShortDate(date) {
    return new Intl.DateTimeFormat("en", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(date);
  }

  global.TaskGridDomain = {
    STORAGE_KEY,
    DEFAULT_GROUPS,
    TASK_STATUSES,
    TASK_PRIORITIES,
    IDEA_STATUSES,
    PROJECT_STAGES,
    createInitialState,
    createId,
    toDateKey,
    parseDateKey,
    startOfWeek,
    addDays,
    formatShortDate,
    normalizeTags,
  };
})(window);
