(function initStorage(global) {
  const { EPIC_STAGES, TICKET_TYPES, STORAGE_KEY, SNAPSHOT_STORAGE_KEY, createInitialState } = global.TaskGridDomain;
  const MAX_SNAPSHOTS = 5;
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
    const epicCount = Array.isArray(state.epics)
      ? state.epics.length
      : Array.isArray(state.projects)
        ? state.projects.length
        : 0;
    const epicStageCount = Array.isArray(state.epicStages)
      ? state.epicStages.length
      : Array.isArray(state.projectStages)
        ? state.projectStages.length
        : 0;

    return {
      tasks: Array.isArray(state.tasks) ? state.tasks.length : 0,
      ideas: Array.isArray(state.ideas) ? state.ideas.length : 0,
      calendarEntries: Array.isArray(state.calendarEntries) ? state.calendarEntries.length : 0,
      epics: epicCount,
      projects: epicCount,
      groups: Array.isArray(state.groups) ? state.groups.length : 0,
      epicStages: epicStageCount,
      projectStages: epicStageCount,
    };
  }

  function hasUserRecords(counts) {
    return counts.tasks > 0 || counts.ideas > 0 || counts.epics > 0 || counts.calendarEntries > 0;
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

  function createSnapshotId(timestamp) {
    const randomPart = Math.random().toString(36).slice(2, 8);
    return `snapshot-${timestamp.replace(/[^0-9a-z]/gi, "")}-${randomPart}`;
  }

  function readSnapshots() {
    const rawSnapshots = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);

    if (!rawSnapshots) {
      return [];
    }

    try {
      const parsed = JSON.parse(rawSnapshots);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeSnapshots(snapshots) {
    window.localStorage.setItem(
      SNAPSHOT_STORAGE_KEY,
      JSON.stringify(snapshots.slice(0, MAX_SNAPSHOTS))
    );
  }

  function createStateSnapshot(state, reason) {
    const normalizedState = normalizeState(state);
    const createdAt = new Date().toISOString();
    const snapshot = {
      id: createSnapshotId(createdAt),
      snapshotVersion: 1,
      storageKey: STORAGE_KEY,
      reason,
      origin: getCurrentOrigin(),
      createdAt,
      counts: countRecords(normalizedState),
      state: normalizedState,
    };

    try {
      writeSnapshots([snapshot, ...readSnapshots()]);
      return { created: true, snapshot };
    } catch (error) {
      return {
        created: false,
        snapshot,
        error: error?.message ?? "Snapshot storage failed.",
      };
    }
  }

  function createRawStorageSnapshot(rawState, reason) {
    if (!rawState) {
      return {
        created: false,
        snapshot: null,
        error: "No raw storage value to snapshot.",
      };
    }

    const createdAt = new Date().toISOString();
    const snapshot = {
      id: createSnapshotId(createdAt),
      snapshotVersion: 1,
      storageKey: STORAGE_KEY,
      reason,
      origin: getCurrentOrigin(),
      createdAt,
      counts: countRecords(createInitialState()),
      rawState,
    };

    try {
      writeSnapshots([snapshot, ...readSnapshots()]);
      return { created: true, snapshot };
    } catch (error) {
      return {
        created: false,
        snapshot,
        error: error?.message ?? "Snapshot storage failed.",
      };
    }
  }

  function normalizeSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
      return null;
    }

    const state = snapshot.state && typeof snapshot.state === "object" && !Array.isArray(snapshot.state)
      ? normalizeState(snapshot.state)
      : null;

    return {
      id: typeof snapshot.id === "string" ? snapshot.id : "",
      snapshotVersion: Number(snapshot.snapshotVersion) || 1,
      storageKey: typeof snapshot.storageKey === "string" ? snapshot.storageKey : STORAGE_KEY,
      reason: typeof snapshot.reason === "string" ? snapshot.reason : "unknown",
      origin: typeof snapshot.origin === "string" ? snapshot.origin : "unknown",
      createdAt: typeof snapshot.createdAt === "string" ? snapshot.createdAt : "",
      counts: snapshot.counts && typeof snapshot.counts === "object"
        ? {
            tasks: Number(snapshot.counts.tasks) || 0,
            ideas: Number(snapshot.counts.ideas) || 0,
            calendarEntries: Number(snapshot.counts.calendarEntries) || 0,
            epics: Number(snapshot.counts.epics ?? snapshot.counts.projects) || 0,
            projects: Number(snapshot.counts.epics ?? snapshot.counts.projects) || 0,
            groups: Number(snapshot.counts.groups) || 0,
            epicStages: Number(snapshot.counts.epicStages ?? snapshot.counts.projectStages) || 0,
            projectStages: Number(snapshot.counts.epicStages ?? snapshot.counts.projectStages) || 0,
          }
        : countRecords(state ?? createInitialState()),
      state,
      rawState: typeof snapshot.rawState === "string" ? snapshot.rawState : null,
    };
  }

  function getSnapshots() {
    return readSnapshots()
      .map(normalizeSnapshot)
      .filter(Boolean);
  }

  function restoreSnapshot(snapshotId, currentState) {
    const snapshot = getSnapshots().find((item) => item.id === snapshotId);

    if (!snapshot) {
      return { restored: false, error: "Snapshot was not found." };
    }

    if (!snapshot.state) {
      return { restored: false, error: "Snapshot does not contain restorable TaskGrid state." };
    }

    const snapshotResult = createStateSnapshot(currentState, "before-snapshot-restore");

    if (!snapshotResult.created) {
      return {
        restored: false,
        snapshotResult,
        error: "Current state could not be snapshotted before restore.",
      };
    }

    const restoredState = normalizeState(snapshot.state);

    try {
      const status = saveState(restoredState);
      return {
        restored: true,
        snapshot,
        snapshotResult,
        state: restoredState,
        status,
      };
    } catch (error) {
      return {
        restored: false,
        snapshot,
        snapshotResult,
        error: error?.message ?? "Snapshot restore failed.",
      };
    }
  }

  function normalizeEpicStage(stage) {
    if (EPIC_STAGES.includes(stage)) {
      return stage;
    }

    const legacyStageMap = {
      Planned: "Intake",
      Active: "Building",
      Critical: "Building",
      "On Hold": "Parked",
      Dropped: "Parked",
    };

    return legacyStageMap[stage] ?? EPIC_STAGES[0];
  }

  function normalizeEpicItem(item, index, epicCode) {
    const value = item && typeof item === "object" && !Array.isArray(item) ? item : {};
    const sequence = Number.isInteger(value.sequence) && value.sequence > 0 ? value.sequence : index + 1;
    const type = TICKET_TYPES.some((ticketType) => ticketType.id === value.type) ? value.type : "user-story";
    const now = new Date().toISOString();

    return {
      ...value,
      id: typeof value.id === "string" ? value.id : `${epicCode.toLowerCase()}-${sequence}`,
      type,
      sequence,
      subnumber: typeof value.subnumber === "string" ? value.subnumber : `${epicCode}.${sequence}`,
      title: typeof value.title === "string" && value.title.trim() ? value.title : `Item ${sequence}`,
      status: typeof value.status === "string" && value.status.trim() ? value.status : "Open",
      date: typeof value.date === "string" ? value.date : "",
      createdAt: typeof value.createdAt === "string" ? value.createdAt : now,
      updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : now,
    };
  }

  function normalizeCalendarEntry(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return null;
    }

    const now = new Date().toISOString();

    return {
      ...entry,
      id: typeof entry.id === "string" ? entry.id : `calendar-${Math.random().toString(36).slice(2, 8)}`,
      title: typeof entry.title === "string" && entry.title.trim() ? entry.title : "Untitled entry",
      date: typeof entry.date === "string" ? entry.date : "",
      groupId: typeof entry.groupId === "string" ? entry.groupId : "private",
      notes: typeof entry.notes === "string" ? entry.notes : "",
      createdAt: typeof entry.createdAt === "string" ? entry.createdAt : now,
      updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : now,
    };
  }

  function normalizeEpicRecord(epic, index) {
    if (!epic || typeof epic !== "object" || Array.isArray(epic)) {
      return null;
    }

    const now = new Date().toISOString();
    const epicNumber = Number.isInteger(epic.epicNumber) && epic.epicNumber > 0 ? epic.epicNumber : index + 1;
    const epicCode = typeof epic.epicCode === "string" && epic.epicCode.trim()
      ? epic.epicCode
      : `E-${epicNumber}`;
    const itemSource = Array.isArray(epic.items) ? epic.items : Array.isArray(epic.tickets) ? epic.tickets : [];

    return {
      ...epic,
      id: typeof epic.id === "string" ? epic.id : epicCode.toLowerCase(),
      epicNumber,
      epicCode,
      title: typeof epic.title === "string" && epic.title.trim() ? epic.title : "Untitled Epic",
      goal: typeof epic.goal === "string" ? epic.goal : "",
      deadline: typeof epic.deadline === "string" ? epic.deadline : "",
      groupId: typeof epic.groupId === "string" ? epic.groupId : "private",
      tags: Array.isArray(epic.tags) ? epic.tags : [],
      notes: typeof epic.notes === "string" ? epic.notes : "",
      stage: normalizeEpicStage(epic.stage),
      items: itemSource.map((item, itemIndex) => normalizeEpicItem(item, itemIndex, epicCode)),
      createdAt: typeof epic.createdAt === "string" ? epic.createdAt : now,
      updatedAt: typeof epic.updatedAt === "string" ? epic.updatedAt : now,
    };
  }

  function normalizeGroupRecord(group) {
    if (!group || typeof group !== "object" || Array.isArray(group)) {
      return null;
    }

    return {
      ...group,
      id: typeof group.id === "string" && group.id.trim() ? group.id : `group-${Math.random().toString(36).slice(2, 8)}`,
      name: typeof group.name === "string" && group.name.trim() ? group.name : "Unnamed group",
      color: typeof group.color === "string" && group.color.trim() ? group.color : "#62656a",
      retired: Boolean(group.retired),
    };
  }

  function normalizeState(value) {
    const initialState = createInitialState();

    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return initialState;
    }

    const epicSource = Array.isArray(value.epics) && value.epics.length
      ? value.epics
      : Array.isArray(value.projects)
        ? value.projects
        : initialState.epics;
    const epicStages = Array.isArray(value.epicStages) && value.epicStages.every((stage) => EPIC_STAGES.includes(stage))
      ? value.epicStages
      : initialState.epicStages;
    const normalizedEpics = epicSource.map(normalizeEpicRecord).filter(Boolean);
    const groups = Array.isArray(value.groups)
      ? value.groups.map(normalizeGroupRecord).filter(Boolean)
      : initialState.groups;
    const tasks = Array.isArray(value.tasks)
      ? value.tasks.map((task) => ({
          ...task,
          epic: typeof task.epic === "string" ? task.epic : task.project ?? "",
          project: typeof task.project === "string" ? task.project : task.epic ?? "",
          groupId: typeof task.groupId === "string" ? task.groupId : "private",
        }))
      : initialState.tasks;
    const ideas = Array.isArray(value.ideas)
      ? value.ideas.map((idea) => ({
          ...idea,
          epic: typeof idea.epic === "string" ? idea.epic : idea.project ?? "",
          project: typeof idea.project === "string" ? idea.project : idea.epic ?? "",
          groupId: typeof idea.groupId === "string" ? idea.groupId : "private",
          promotionPath: typeof idea.promotionPath === "string" ? idea.promotionPath : "explore",
          promotedToEpicItemId: typeof idea.promotedToEpicItemId === "string" ? idea.promotedToEpicItemId : "",
          promotedToProjectId: typeof idea.promotedToProjectId === "string" ? idea.promotedToProjectId : "",
        }))
      : initialState.ideas;
    const calendarEntries = Array.isArray(value.calendarEntries)
      ? value.calendarEntries.map(normalizeCalendarEntry).filter(Boolean)
      : initialState.calendarEntries;

    return {
      ...initialState,
      ...value,
      metadata: normalizeMetadata(value),
      groups,
      epicStages,
      projectStages: epicStages,
      tasks,
      ideas,
      calendarEntries,
      epics: normalizedEpics,
      projects: normalizedEpics,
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
        : "Loaded a saved state for this origin, but it has no tasks, ideas, or epics.";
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
    const rawState = window.localStorage.getItem(STORAGE_KEY);
    const malformedOverwrite = currentStatus?.stateSource === "malformed-storage" && rawState;
    let snapshotResult = null;

    if (malformedOverwrite) {
      snapshotResult = createRawStorageSnapshot(rawState, "before-malformed-storage-overwrite");
    }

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
    currentStatus.snapshotResult = snapshotResult;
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
    MAX_SNAPSHOTS,
    SNAPSHOT_STORAGE_KEY,
    countRecords,
    createStateSnapshot,
    getSnapshots,
    getStorageStatus,
    loadStateWithStatus,
    loadState,
    normalizeState,
    restoreSnapshot,
    saveState,
    resetState,
  };
})(window);
