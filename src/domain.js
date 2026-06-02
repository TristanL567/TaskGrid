(function initDomain(global) {
  const STORAGE_KEY = "taskgrid.state.v1";
  const SNAPSHOT_STORAGE_KEY = "taskgrid.snapshots.v1";

  const DEFAULT_GROUPS = [
    { id: "academic", name: "Academic", color: "#8a5a9e" },
    { id: "private", name: "Private", color: "#2f7d6d" },
    { id: "work", name: "Work", color: "#4d6fb3" },
  ];

  const TASK_STATUSES = ["Planned", "In Progress", "Done", "On Hold", "Dropped"];
  const TASK_PRIORITIES = ["Normal", "High", "Critical"];
  const IDEA_STATUSES = ["Captured", "Exploring", "Parked", "Ready"];
  const EPIC_STAGES = [
    "Intake",
    "Shaping",
    "Ready",
    "Building",
    "Validation",
    "Done",
    "Parked",
  ];
  const PROJECT_STAGES = EPIC_STAGES;
  const EPIC_ITEM_STATUSES = ["Open", "In Progress", "Done"];
  const TICKET_TYPES = [
    { id: "user-story", name: "User story", description: "A specific need" },
    { id: "bug", name: "Bug", description: "A defect" },
    { id: "feature", name: "Feature", description: "An enhancement" },
    { id: "idea", name: "Idea", description: "A novel solution" },
  ];

  function createInitialState() {
    const epics = [];

    return {
      version: 1,
      metadata: {
        lastSavedAt: null,
      },
      groups: DEFAULT_GROUPS.map((group) => ({ ...group })),
      epicStages: [...EPIC_STAGES],
      projectStages: [...EPIC_STAGES],
      tasks: [],
      ideas: [],
      calendarEntries: [],
      epics,
      projects: epics,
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
    SNAPSHOT_STORAGE_KEY,
    DEFAULT_GROUPS,
    TASK_STATUSES,
    TASK_PRIORITIES,
    IDEA_STATUSES,
    EPIC_STAGES,
    EPIC_ITEM_STATUSES,
    PROJECT_STAGES,
    TICKET_TYPES,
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
