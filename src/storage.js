(function initStorage(global) {
  const { STORAGE_KEY, createInitialState } = global.TaskGridDomain;
  let currentStatus = null;

  function getCurrentOrigin() {
    if (window.location.origin && window.location.origin !== "null") {
      return window.location.origin;
    }

    if (window.location.protocol === "file:") {
      return "file://";
    }

    return `${window.location.protocol}//${window.location.host}`;
  }

  function countRecords(state) {
    return {
      tasks: Array.isArray(state.tasks) ? state.tasks.length : 0,
      ideas: Array.isArray(state.ideas) ? state.ideas.length : 0,
      projects: Array.isArray(state.projects) ? state.projects.length : 0,
      groups: Array.isArray(state.groups) ? state.groups.length : 0,
      projectStages: Array.isArray(state.projectStages) ? state.projectStages.length : 0,
    };
  }

  function hasUserRecords(counts) {
    return counts.tasks > 0 || counts.ideas > 0 || counts.projects > 0;
  }

  function normalizeMetadata(value) {
    const metadata = value?.metadata && typeof value.metadata === "object" && !Array.isArray(value.metadata)
      ? value.metadata
      : {};

    return {
      lastSavedAt: typeof metadata.lastSavedAt === "string" ? metadata.lastSavedAt : null,
    };
  }

  function buildStorageStatus(state, stateSource, detail) {
    const counts = countRecords(state);

    return {
      origin: getCurrentOrigin(),
      storageKey: STORAGE_KEY,
      stateSource,
      detail,
      lastSavedAt: state.metadata?.lastSavedAt ?? null,
      counts,
      isEmptyState: !hasUserRecords(counts),
    };
  }

  function normalizeState(value) {
    const initialState = createInitialState();

    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return initialState;
    }

    return {
      ...initialState,
      ...value,
      metadata: normalizeMetadata(value),
      groups: Array.isArray(value.groups) ? value.groups : initialState.groups,
      projectStages: Array.isArray(value.projectStages) ? value.projectStages : initialState.projectStages,
      tasks: Array.isArray(value.tasks) ? value.tasks : initialState.tasks,
      ideas: Array.isArray(value.ideas) ? value.ideas : initialState.ideas,
      projects: Array.isArray(value.projects) ? value.projects : initialState.projects,
    };
  }

  function loadStateWithStatus() {
    const rawState = window.localStorage.getItem(STORAGE_KEY);

    if (!rawState) {
      const state = createInitialState();
      currentStatus = buildStorageStatus(
        state,
        "fresh-default",
        "No saved TaskGrid state exists for this browser origin."
      );
      return { state, status: currentStatus };
    }

    try {
      const state = normalizeState(JSON.parse(rawState));
      const counts = countRecords(state);
      const source = hasUserRecords(counts) ? "stored-state" : "stored-empty";
      const detail = hasUserRecords(counts)
        ? "Loaded TaskGrid state from this browser origin."
        : "Loaded a saved state for this origin, but it has no tasks, ideas, or projects.";
      currentStatus = buildStorageStatus(state, source, detail);
      return { state, status: currentStatus };
    } catch {
      const state = createInitialState();
      currentStatus = buildStorageStatus(
        state,
        "malformed-storage",
        "Saved state exists for this origin, but it is malformed. A fresh default state is loaded."
      );
      return { state, status: currentStatus };
    }
  }

  function loadState() {
    return loadStateWithStatus().state;
  }

  function saveState(state) {
    const timestamp = new Date().toISOString();
    const normalizedState = normalizeState(state);
    normalizedState.metadata.lastSavedAt = timestamp;
    Object.assign(state, normalizedState);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const counts = countRecords(state);
    const source = hasUserRecords(counts) ? "stored-state" : "stored-empty";
    const detail = hasUserRecords(counts)
      ? "Saved TaskGrid state for this browser origin."
      : "Saved an empty TaskGrid state for this browser origin.";
    currentStatus = buildStorageStatus(state, source, detail);
    return currentStatus;
  }

  function resetState() {
    const state = createInitialState();
    window.localStorage.removeItem(STORAGE_KEY);
    currentStatus = buildStorageStatus(
      state,
      "fresh-default",
      "No saved TaskGrid state exists for this browser origin. A fresh default state is loaded."
    );
    return state;
  }

  function getStorageStatus(state) {
    if (!currentStatus) {
      const statusSource = window.localStorage.getItem(STORAGE_KEY) ? "stored-state" : "fresh-default";
      currentStatus = buildStorageStatus(state ?? createInitialState(), statusSource, "Storage status initialized.");
    }

    return currentStatus;
  }

  global.TaskGridStorage = {
    countRecords,
    getStorageStatus,
    loadStateWithStatus,
    loadState,
    normalizeState,
    saveState,
    resetState,
  };
})(window);
