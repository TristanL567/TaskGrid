(function initApp(global) {
  const {
    EPIC_ITEM_STATUSES,
    IDEA_STATUSES,
    EPIC_STAGES,
    TASK_PRIORITIES,
    TASK_STATUSES,
    TICKET_TYPES,
    addDays,
    createId,
    formatShortDate,
    normalizeTags,
    parseDateKey,
    startOfWeek,
    toDateKey,
  } = global.TaskGridDomain;
  const {
    createStateSnapshot,
    getSnapshots,
    getStorageStatus,
    loadState,
    normalizeState,
    resetState,
    restoreSnapshot,
    saveState,
  } = global.TaskGridStorage;

  let state = loadState();
  let storageStatus = getStorageStatus(state);
  let selectedWeekStart = startOfWeek(new Date());

  const navItems = document.querySelectorAll("[data-view]");
  const views = document.querySelectorAll(".view");
  const taskPanel = document.querySelector("#task-panel");
  const ideaPanel = document.querySelector("#idea-panel");
  const ideasLayout = document.querySelector(".ideas-layout");
  const ideasPanel = document.querySelector("#ideas-panel");
  const projectsLayout = document.querySelector(".projects-layout");
  const projectPanel = document.querySelector("#project-panel");
  const taskForm = document.querySelector("#task-form");
  const ideaForm = document.querySelector("#idea-form");
  const ideasForm = document.querySelector("#ideas-form");
  const projectForm = document.querySelector("#project-form");
  const inboxList = document.querySelector("#inbox-list");
  const inboxFilterProject = document.querySelector("#inbox-filter-project");
  const ideasList = document.querySelector("#ideas-list");
  const ideasCount = document.querySelector("#ideas-count");
  const clearButton = document.querySelector("#clear-demo");
  const exportButton = document.querySelector("#export-data");
  const importInput = document.querySelector("#import-data");
  const backupMessage = document.querySelector("#backup-message");
  const storageStatusContainer = document.querySelector("#storage-status");
  const snapshotList = document.querySelector("#snapshot-list");
  const projectOptions = document.querySelector("#project-options");
  const metaGroupForm = document.querySelector("#meta-group-form");
  const metaGroupList = document.querySelector("#meta-group-list");
  const ticketTaxonomyList = document.querySelector("#ticket-taxonomy-list");
  const newIdeaToggle = document.querySelector("#new-idea-toggle");
  const cancelIdeasFormButton = document.querySelector("#cancel-ideas-form");
  const newProjectToggle = document.querySelector("#new-project-toggle");
  const cancelProjectButton = document.querySelector("#cancel-project");
  const projectsKanban = document.querySelector("#projects-kanban");
  const projectsFilterGroup = document.querySelector("#projects-filter-group");
  const previousWeekButton = document.querySelector("#previous-week");
  const currentWeekButton = document.querySelector("#current-week");
  const nextWeekButton = document.querySelector("#next-week");
  const weekRange = document.querySelector("#week-range");
  const weekGrid = document.querySelector("#week-grid");
  const overdueList = document.querySelector("#overdue-list");
  const overdueCount = document.querySelector("#overdue-count");
  const weekFilterGroup = document.querySelector("#week-filter-group");
  const weekFilterStatus = document.querySelector("#week-filter-status");
  const weekFilterPriority = document.querySelector("#week-filter-priority");
  const weekFilterProject = document.querySelector("#week-filter-project");
  const calendarEntryForm = document.querySelector("#calendar-entry-form");
  const taskDetailDialog = document.querySelector("#task-detail-dialog");
  const taskDetailForm = document.querySelector("#task-detail-form");
  const taskDetailClose = document.querySelector("#task-detail-close");
  const taskDetailCancel = document.querySelector("#task-detail-cancel");
  const ideaDetailDialog = document.querySelector("#idea-detail-dialog");
  const ideaDetailForm = document.querySelector("#idea-detail-form");
  const ideaDetailClose = document.querySelector("#idea-detail-close");
  const ideaDetailCancel = document.querySelector("#idea-detail-cancel");
  const ideaDetailPromote = document.querySelector("#idea-detail-promote");
  const ideaDetailPreview = document.querySelector("#idea-detail-preview");
  const ideaFilterSearch = document.querySelector("#idea-filter-search");
  const ideaFilterStatus = document.querySelector("#idea-filter-status");
  const ideaFilterGroup = document.querySelector("#idea-filter-group");
  const ideaFilterProject = document.querySelector("#idea-filter-project");
  const ideaFilterTag = document.querySelector("#idea-filter-tag");
  const ideaSortOrder = document.querySelector("#idea-sort-order");
  let activeTaskId = null;
  let activeIdeaId = null;

function renderOptions(select, options, selectedValue) {
  if (!select) {
    return;
  }

  select.innerHTML = "";
  options.forEach((option) => {
    const node = document.createElement("option");
    node.value = option.id ?? option;
    node.textContent = option.name ?? option;
    node.selected = node.value === selectedValue;
    select.append(node);
  });
}

function getActiveGroups() {
  return state.groups.filter((group) => !group.retired);
}

function getDefaultGroupId() {
  return getActiveGroups()[0]?.id ?? state.groups[0]?.id ?? "private";
}

function getGroupLabel(group) {
  return group.retired ? `${group.name} (retired)` : group.name;
}

function renderGroupOptions(select, selectedValue, options = {}) {
  const groups = options.includeRetired ? state.groups : getActiveGroups();
  const selectedGroup = selectedValue ? state.groups.find((group) => group.id === selectedValue) : null;
  const list = selectedGroup && !groups.some((group) => group.id === selectedGroup.id)
    ? [...groups, selectedGroup]
    : groups;
  const renderedOptions = list.map((group) => ({ id: group.id, name: getGroupLabel(group) }));

  if (options.includeAll) {
    renderedOptions.unshift({ id: "all", name: options.allLabel ?? "All groups" });
  }

  renderOptions(select, renderedOptions, selectedValue);
}

function getFormControl(form, name) {
  return form.querySelector(`[name="${name}"]`);
}

function renderFormDefaults() {
  renderGroupOptions(getFormControl(taskForm, "group"), getDefaultGroupId());
  renderOptions(taskForm.elements.priority, TASK_PRIORITIES, "Normal");
  renderOptions(taskForm.elements.status, TASK_STATUSES, "Planned");
  renderGroupOptions(getFormControl(ideaForm, "group"), getDefaultGroupId());
  renderOptions(ideasForm.elements.status, IDEA_STATUSES, "Captured");
  renderGroupOptions(getFormControl(ideasForm, "group"), getDefaultGroupId());
  renderGroupOptions(getFormControl(projectForm, "group"), getDefaultGroupId());
  renderProjectDatalist();
}

function renderInboxFilterDefaults() {
  const projectValue = inboxFilterProject.value || "All epics";
  renderOptions(inboxFilterProject, ["All epics", ...getProjectOptions()], projectValue);
}

function renderWeekFilterDefaults() {
  const groupValue = weekFilterGroup.value || "all";
  renderGroupOptions(weekFilterGroup, groupValue, { includeAll: true, includeRetired: true });
  renderOptions(weekFilterStatus, ["All statuses", ...TASK_STATUSES], "All statuses");
  renderOptions(weekFilterPriority, ["All priorities", ...TASK_PRIORITIES], "All priorities");
  renderOptions(weekFilterProject, ["All epics", ...getProjectOptions()], "All epics");
}

function renderIdeaFilterDefaults() {
  const statusValue = ideaFilterStatus.value || "All statuses";
  const groupValue = ideaFilterGroup.value || "all";
  const projectValue = ideaFilterProject.value || "All epics";
  const tagValue = ideaFilterTag.value || "All tags";
  renderOptions(ideaFilterStatus, ["All statuses", ...IDEA_STATUSES], statusValue);
  renderGroupOptions(ideaFilterGroup, groupValue, { includeAll: true, includeRetired: true });
  renderOptions(ideaFilterProject, ["All epics", ...getProjectOptions()], projectValue);
  renderOptions(ideaFilterTag, ["All tags", ...getIdeaTagOptions()], tagValue);
}

function renderProjectFilterDefaults() {
  const groupValue = projectsFilterGroup.value || "all";
  renderGroupOptions(projectsFilterGroup, groupValue, { includeAll: true, includeRetired: true });
}

function getNextGroupColor() {
  const palette = ["#4f46e5", "#0891b2", "#15803d", "#c2410c", "#be185d", "#6d28d9", "#0f766e"];
  return palette[state.groups.length % palette.length];
}

function renderProjectDatalist() {
  projectOptions.innerHTML = "";
  getProjectOptions().forEach((project) => {
    const option = document.createElement("option");
    option.value = project;
    projectOptions.append(option);
  });
}

function renderTaskDetailOptions(task) {
  renderGroupOptions(getFormControl(taskDetailForm, "group"), task.groupId);
  renderOptions(taskDetailForm.elements.priority, TASK_PRIORITIES, task.priority);
  renderOptions(taskDetailForm.elements.status, TASK_STATUSES, task.status);
}

function renderIdeaDetailOptions(idea) {
  renderGroupOptions(getFormControl(ideaDetailForm, "group"), idea.groupId ?? getDefaultGroupId());
  renderOptions(ideaDetailForm.elements.status, IDEA_STATUSES, idea.status ?? "Captured");
}

function getPromotionPathLabel(path) {
  const labels = {
    explore: "Explore",
    "link-epic": "Link to Epic",
    "promote-ticket": "Promote to idea ticket",
  };

  return labels[path] ?? labels.explore;
}

function renderCalendarEntryDefaults() {
  renderGroupOptions(getFormControl(calendarEntryForm, "group"), getDefaultGroupId());
  if (!calendarEntryForm.elements.date.value) {
    calendarEntryForm.elements.date.value = toDateKey(new Date());
  }
}

function getIdeaStatus(idea) {
  return IDEA_STATUSES.includes(idea.status) ? idea.status : "Captured";
}

function getProjectOptions() {
  return [
    ...new Set([
      ...state.projects.map((project) => project.title).filter(Boolean),
      ...state.tasks.map((task) => task.project).filter(Boolean),
      ...state.ideas.map((idea) => idea.project).filter(Boolean),
    ]),
  ].sort((left, right) => left.localeCompare(right));
}

function getIdeaTagOptions() {
  return [...new Set(state.ideas.flatMap((idea) => idea.tags ?? []))]
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));
}

function switchView(viewName) {
  navItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.view === viewName);
  });
  views.forEach((view) => {
    view.classList.toggle("is-active", view.id === `view-${viewName}`);
  });
}

function showPanel(panelName) {
  taskPanel.classList.toggle("is-hidden", panelName !== "task");
  ideaPanel.classList.toggle("is-hidden", panelName !== "idea");
}

function showProjectPanel(show) {
  projectsLayout.classList.toggle("is-form-open", show);
  projectPanel.classList.toggle("is-hidden", !show);
  newProjectToggle.setAttribute("aria-expanded", String(show));
}

function findGroupName(groupId) {
  const group = state.groups.find((item) => item.id === groupId);
  return group ? getGroupLabel(group) : "No group";
}

function getProjectStages() {
  return state.epicStages?.length ? state.epicStages : state.projectStages?.length ? state.projectStages : EPIC_STAGES;
}

function formatTags(tags = []) {
  if (!tags.length) {
    return "";
  }

  return tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getStorageSourceLabel(source) {
  const labels = {
    "fresh-default": "Fresh default",
    "stored-state": "Stored state",
    "stored-empty": "Stored empty state",
    "malformed-storage": "Malformed storage",
  };

  return labels[source] ?? "Unknown";
}

function formatTimestamp(value) {
  if (!value) {
    return "Not saved yet";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function persistState() {
  storageStatus = saveState(state);
  if (storageStatus.snapshotResult?.created) {
    setBackupMessage("Protective snapshot created before replacing malformed storage.", "success");
  } else if (storageStatus.snapshotResult) {
    setBackupMessage("Snapshot could not be created before replacing malformed storage; save continued.", "error");
  }
  renderStorageStatus();
  renderSnapshotList();
}

function renderStorageStatus() {
  if (!storageStatusContainer || !storageStatus) {
    return;
  }

  const counts = storageStatus.counts;
  storageStatusContainer.innerHTML = `
    <p class="storage-status-summary">${escapeHtml(storageStatus.detail)}</p>
    <dl class="storage-status-grid">
      <div><dt>Origin</dt><dd>${escapeHtml(storageStatus.origin)}</dd></div>
      <div><dt>Key</dt><dd>${escapeHtml(storageStatus.storageKey)}</dd></div>
      <div><dt>Source</dt><dd>${escapeHtml(getStorageSourceLabel(storageStatus.stateSource))}</dd></div>
      <div><dt>Last saved</dt><dd>${escapeHtml(formatTimestamp(storageStatus.lastSavedAt))}</dd></div>
      <div><dt>Tasks</dt><dd>${counts.tasks}</dd></div>
      <div><dt>Ideas</dt><dd>${counts.ideas}</dd></div>
      <div><dt>Custom entries</dt><dd>${counts.calendarEntries ?? 0}</dd></div>
      <div><dt>Epics</dt><dd>${counts.epics ?? counts.projects}</dd></div>
      <div><dt>Groups</dt><dd>${counts.groups}</dd></div>
      <div><dt>Epic stages</dt><dd>${counts.epicStages ?? counts.projectStages}</dd></div>
    </dl>
  `;
}

function formatSnapshotReason(reason) {
  const labels = {
    "before-import": "Before import",
    "before-reset": "Before reset",
    "before-snapshot-restore": "Before snapshot restore",
    "before-malformed-storage-overwrite": "Before malformed overwrite",
  };

  return labels[reason] ?? reason;
}

function formatSnapshotCounts(counts) {
  return [
    `Tasks ${counts.tasks}`,
    `Ideas ${counts.ideas}`,
    `Custom ${counts.calendarEntries ?? 0}`,
    `Epics ${counts.epics ?? counts.projects}`,
    `Groups ${counts.groups}`,
    `Stages ${counts.epicStages ?? counts.projectStages}`,
  ].join(", ");
}

function renderTicketTaxonomy() {
  if (!ticketTaxonomyList) {
    return;
  }

  ticketTaxonomyList.innerHTML = "";
  TICKET_TYPES.forEach((ticketType) => {
    const item = document.createElement("div");
    item.className = "taxonomy-item";
    item.innerHTML = `
      <strong>${escapeHtml(ticketType.name)}</strong>
      <span>${escapeHtml(ticketType.description)}</span>
    `;
    ticketTaxonomyList.append(item);
  });
}

function getGroupUsageCounts(groupId) {
  return {
    epics: state.projects.filter((project) => project.groupId === groupId).length,
    tasks: state.tasks.filter((task) => task.groupId === groupId).length,
    ideas: state.ideas.filter((idea) => idea.groupId === groupId).length,
  };
}

function renderMetaGroups() {
  if (!metaGroupList) {
    return;
  }

  metaGroupList.innerHTML = "";
  state.groups.forEach((group) => {
    const counts = getGroupUsageCounts(group.id);
    const item = document.createElement("article");
    item.className = `meta-group-item${group.retired ? " is-retired" : ""}`;
    item.innerHTML = `
      <div class="meta-group-swatch" style="background:${escapeHtml(group.color)}"></div>
      <label>
        <span>${group.retired ? "Retired group" : "Active group"}</span>
        <input value="${escapeHtml(group.name)}" aria-label="Rename ${escapeHtml(group.name)}">
      </label>
      <p>${counts.epics} Epics, ${counts.tasks} tasks, ${counts.ideas} ideas</p>
    `;

    const actions = document.createElement("div");
    actions.className = "meta-group-actions";

    const renameButton = document.createElement("button");
    renameButton.className = "secondary-action";
    renameButton.type = "button";
    renameButton.textContent = "Rename";
    renameButton.addEventListener("click", () => renameMetaGroup(group.id, item.querySelector("input").value));
    actions.append(renameButton);

    const retireButton = document.createElement("button");
    retireButton.className = "secondary-action";
    retireButton.type = "button";
    retireButton.textContent = group.retired ? "Retired" : "Retire";
    retireButton.disabled = group.retired;
    retireButton.addEventListener("click", () => retireMetaGroup(group.id));
    actions.append(retireButton);

    item.append(actions);
    metaGroupList.append(item);
  });
}

function handleMetaGroupSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(metaGroupForm)) {
    return;
  }

  const form = new FormData(metaGroupForm);
  const name = form.get("name").trim();
  const duplicate = state.groups.some((group) => group.name.toLocaleLowerCase() === name.toLocaleLowerCase());

  if (duplicate) {
    metaGroupForm.elements.name.setCustomValidity("Group names must be unique.");
    metaGroupForm.reportValidity();
    return;
  }

  state.groups.push({
    id: createId("group"),
    name,
    color: getNextGroupColor(),
    retired: false,
  });
  persistState();
  metaGroupForm.reset();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderPlanningViews();
}

function renameMetaGroup(groupId, nextName) {
  const group = state.groups.find((item) => item.id === groupId);
  const name = nextName.trim();

  if (!group || !name) {
    return;
  }

  const duplicate = state.groups.some(
    (item) => item.id !== groupId && item.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  );

  if (duplicate) {
    setBackupMessage("Meta group names must be unique.", "error");
    renderMetaGroups();
    return;
  }

  group.name = name;
  persistState();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderPlanningViews();
  setBackupMessage(`Meta group renamed to ${name}.`, "success");
}

function retireMetaGroup(groupId) {
  const group = state.groups.find((item) => item.id === groupId);

  if (!group || group.retired) {
    return;
  }

  const activeCount = getActiveGroups().length;
  if (activeCount <= 1) {
    setBackupMessage("Keep at least one active meta group for new records.", "error");
    renderMetaGroups();
    return;
  }

  const confirmed = window.confirm(
    `Retire ${group.name}? Existing records keep this group, but new records will not offer it.`
  );

  if (!confirmed) {
    return;
  }

  group.retired = true;
  persistState();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderPlanningViews();
  setBackupMessage(`${group.name} retired. Existing records remain readable.`, "success");
}

function renderSnapshotList() {
  if (!snapshotList) {
    return;
  }

  const snapshots = getSnapshots();
  snapshotList.innerHTML = "";

  if (!snapshots.length) {
    const empty = document.createElement("p");
    empty.className = "snapshot-empty";
    empty.textContent = "No local snapshots yet.";
    snapshotList.append(empty);
    return;
  }

  snapshots.forEach((snapshot) => {
    const item = document.createElement("article");
    item.className = "snapshot-item";
    item.innerHTML = `
      <p class="snapshot-title">${escapeHtml(formatSnapshotReason(snapshot.reason))}</p>
      <p>${escapeHtml(formatTimestamp(snapshot.createdAt))}</p>
      <p>${escapeHtml(snapshot.origin)}</p>
      <p>${escapeHtml(formatSnapshotCounts(snapshot.counts))}</p>
    `;

    const restoreButton = document.createElement("button");
    restoreButton.className = "secondary-action snapshot-restore";
    restoreButton.type = "button";
    restoreButton.textContent = snapshot.state ? "Restore" : "Raw only";
    restoreButton.disabled = !snapshot.state;
    restoreButton.addEventListener("click", () => restoreFromSnapshot(snapshot.id));
    item.append(restoreButton);
    snapshotList.append(item);
  });
}

function renderMarkdownPreview(markdown) {
  const escaped = escapeHtml(markdown.trim());
  return escaped
    .replace(/^### (.*)$/gm, "<strong>$1</strong>")
    .replace(/^## (.*)$/gm, "<strong>$1</strong>")
    .replace(/^# (.*)$/gm, "<strong>$1</strong>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}

function renderTaskCard(task) {
  const article = document.createElement("article");
  article.className = "item-card task-card";
  article.dataset.taskId = task.id;
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Task</span>
      <span class="priority priority-${task.priority.toLowerCase()}">${escapeHtml(task.priority)}</span>
    </div>
    <h4>${escapeHtml(task.title)}</h4>
    <dl class="meta-grid">
      <div><dt>Group</dt><dd>${escapeHtml(findGroupName(task.groupId))}</dd></div>
      <div><dt>Status</dt><dd>${escapeHtml(task.status)}</dd></div>
      <div><dt>Date</dt><dd>${task.date ? escapeHtml(task.date) : "Unscheduled"}</dd></div>
      <div><dt>Epic</dt><dd>${task.project ? escapeHtml(task.project) : "None"}</dd></div>
    </dl>
    <div class="tag-row">${formatTags(task.tags)}</div>
  `;

  if (task.notes) {
    const notes = document.createElement("p");
    notes.className = "task-note-preview";
    notes.textContent = task.notes;
    article.append(notes);
  }

  const actions = document.createElement("div");
  actions.className = "card-actions";
  const detailButton = document.createElement("button");
  detailButton.className = "text-action";
  detailButton.type = "button";
  detailButton.textContent = "Open details";
  detailButton.addEventListener("click", () => openTaskDetails(task.id));
  actions.append(detailButton);
  article.append(actions);

  return article;
}

function renderWeekTaskCard(task, options = {}) {
  const article = renderTaskCard(task);
  article.classList.add("week-task-card");

  if (options.overdue) {
    const badge = document.createElement("span");
    badge.className = "overdue-badge";
    badge.textContent = `Overdue from ${task.date}`;
    article.querySelector(".card-topline").append(badge);
  }

  const actions = article.querySelector(".card-actions");

  if (task.status !== "Done") {
    const doneButton = document.createElement("button");
    doneButton.className = "text-action";
    doneButton.type = "button";
    doneButton.textContent = "Mark Done";
    doneButton.addEventListener("click", () => updateTaskStatus(task.id, "Done"));
    actions.append(doneButton);
  }

  if (task.status !== "In Progress" && task.status !== "Done") {
    const progressButton = document.createElement("button");
    progressButton.className = "text-action";
    progressButton.type = "button";
    progressButton.textContent = "Start";
    progressButton.addEventListener("click", () => updateTaskStatus(task.id, "In Progress"));
    actions.append(progressButton);
  }

  return article;
}

function renderWeekEpicTicketCard(project, item, options = {}) {
  const ticketType = getTicketType(item.type);
  const article = document.createElement("article");
  article.className = "item-card calendar-card epic-ticket-calendar-card";
  article.dataset.epicItemId = item.id;
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Epic ticket</span>
      <span class="epic-code">${escapeHtml(item.subnumber)}</span>
      <span>${escapeHtml(ticketType.name)}</span>
    </div>
    <h4>${escapeHtml(item.title)}</h4>
    <dl class="meta-grid">
      <div><dt>Epic</dt><dd>${escapeHtml(project.title)}</dd></div>
      <div><dt>Group</dt><dd>${escapeHtml(findGroupName(project.groupId))}</dd></div>
      <div><dt>Status</dt><dd>${escapeHtml(getEpicItemStatus(item.status))}</dd></div>
      <div><dt>Date</dt><dd>${escapeHtml(item.date)}</dd></div>
    </dl>
  `;

  if (options.overdue) {
    const badge = document.createElement("span");
    badge.className = "overdue-badge";
    badge.textContent = `Overdue from ${item.date}`;
    article.querySelector(".card-topline").append(badge);
  }

  return article;
}

function renderCustomCalendarEntryCard(entry) {
  const article = document.createElement("article");
  article.className = "item-card calendar-card custom-calendar-card";
  article.dataset.calendarEntryId = entry.id;
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Custom entry</span>
      <span>${escapeHtml(findGroupName(entry.groupId))}</span>
    </div>
    <h4>${escapeHtml(entry.title)}</h4>
    <dl class="meta-grid">
      <div><dt>Group</dt><dd>${escapeHtml(findGroupName(entry.groupId))}</dd></div>
      <div><dt>Date</dt><dd>${escapeHtml(entry.date)}</dd></div>
      <div><dt>Epic</dt><dd>None</dd></div>
    </dl>
  `;

  if (entry.notes) {
    const notes = document.createElement("p");
    notes.className = "task-note-preview";
    notes.textContent = entry.notes;
    article.append(notes);
  }

  return article;
}

function renderIdeaCard(idea) {
  const article = document.createElement("article");
  article.className = "item-card idea-card";
  article.dataset.ideaId = idea.id;
  const preview = idea.body ? renderMarkdownPreview(idea.body) : "No markdown body yet.";
  const hasTaskConversion = Boolean(getIdeaConvertedTask(idea));
  const hasProjectConversion = Boolean(getIdeaConvertedProject(idea));
  const promotedTicket = getIdeaPromotedEpicItem(idea);
  const promotionLabel = promotedTicket
    ? `${promotedTicket.item.subnumber} in ${promotedTicket.project.title}`
    : getPromotionPathLabel(idea.promotionPath);
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Idea</span>
      <span class="status-pill">${escapeHtml(getIdeaStatus(idea))}</span>
    </div>
    <h4>${escapeHtml(idea.title)}</h4>
    <dl class="meta-grid idea-meta">
      <div><dt>Epic</dt><dd>${idea.project ? escapeHtml(idea.project) : "None"}</dd></div>
      <div><dt>Group</dt><dd>${escapeHtml(findGroupName(idea.groupId))}</dd></div>
      <div><dt>Status</dt><dd>${escapeHtml(getIdeaStatus(idea))}</dd></div>
      <div><dt>Promotion</dt><dd>${escapeHtml(promotionLabel)}</dd></div>
    </dl>
    <div class="markdown-preview">${preview}</div>
    <div class="tag-row">${formatTags(idea.tags)}</div>
  `;

  const actions = document.createElement("div");
  actions.className = "card-actions";
  const detailButton = document.createElement("button");
  detailButton.className = "text-action";
  detailButton.type = "button";
  detailButton.textContent = "Edit idea";
  detailButton.addEventListener("click", () => openIdeaDetails(idea.id));
  actions.append(detailButton);

  const taskButton = document.createElement("button");
  taskButton.className = "text-action";
  taskButton.type = "button";
  taskButton.textContent = hasTaskConversion ? "Open Task" : "Convert to Task";
  taskButton.addEventListener("click", () => convertIdeaToTask(idea.id));
  actions.append(taskButton);

  const projectButton = document.createElement("button");
  projectButton.className = "text-action";
  projectButton.type = "button";
  projectButton.textContent = hasProjectConversion ? "Open Epic" : "Convert to Epic";
  projectButton.addEventListener("click", () => convertIdeaToProject(idea.id));
  actions.append(projectButton);

  const promoteButton = document.createElement("button");
  promoteButton.className = "text-action";
  promoteButton.type = "button";
  promoteButton.textContent = promotedTicket ? "Open Idea Ticket" : "Promote to Idea Ticket";
  promoteButton.addEventListener("click", () => promoteIdeaToEpicTicket(idea.id));
  actions.append(promoteButton);

  article.append(actions);

  return article;
}

function normalizeProjectName(value) {
  return (value ?? "").trim().toLocaleLowerCase();
}

function getProjectWorkCounts(project) {
  const projectName = normalizeProjectName(project.title);
  return {
    tasks: state.tasks.filter((task) => normalizeProjectName(task.project) === projectName).length,
    ideas: state.ideas.filter((idea) => normalizeProjectName(idea.project) === projectName).length,
  };
}

function getTicketType(typeId) {
  return TICKET_TYPES.find((ticketType) => ticketType.id === typeId) ?? TICKET_TYPES[0];
}

function getEpicItems(project) {
  return Array.isArray(project.items) ? project.items : [];
}

function getEpicItemStatus(status) {
  return EPIC_ITEM_STATUSES.includes(status) ? status : EPIC_ITEM_STATUSES[0];
}

function getEpicItemCounts(project) {
  const counts = Object.fromEntries(TICKET_TYPES.map((ticketType) => [ticketType.id, 0]));
  getEpicItems(project).forEach((item) => {
    const type = getTicketType(item.type);
    counts[type.id] += 1;
  });
  return counts;
}

function getNextEpicNumber() {
  return state.projects.reduce((highest, project) => Math.max(highest, Number(project.epicNumber) || 0), 0) + 1;
}

function getNextEpicItemSequence(project) {
  return getEpicItems(project).reduce((highest, item) => Math.max(highest, Number(item.sequence) || 0), 0) + 1;
}

function createEpicIdentity() {
  const epicNumber = getNextEpicNumber();
  return {
    epicNumber,
    epicCode: `E-${epicNumber}`,
  };
}

function renderEpicTypeBoxes(project) {
  const counts = getEpicItemCounts(project);
  const container = document.createElement("div");
  container.className = "epic-type-boxes";

  TICKET_TYPES.forEach((ticketType) => {
    const button = document.createElement("button");
    button.className = "epic-type-box";
    button.type = "button";
    button.innerHTML = `
      <strong>${escapeHtml(ticketType.name)}</strong>
      <span>${counts[ticketType.id]} item${counts[ticketType.id] === 1 ? "" : "s"}</span>
      <small>${escapeHtml(ticketType.description)}</small>
    `;
    button.addEventListener("click", () => addEpicItem(project.id, ticketType.id));
    container.append(button);
  });

  return container;
}

function renderEpicItems(project) {
  const section = document.createElement("section");
  section.className = "epic-item-list";
  section.setAttribute("aria-label", `Items under ${project.title}`);

  const items = getEpicItems(project)
    .slice()
    .sort((left, right) => (Number(left.sequence) || 0) - (Number(right.sequence) || 0));

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "epic-item-empty";
    empty.textContent = "No Epic items yet.";
    section.append(empty);
    return section;
  }

  items.forEach((item) => {
    const ticketType = getTicketType(item.type);
    const row = document.createElement("article");
    row.className = "epic-item-row";
    row.innerHTML = `
      <span class="epic-item-type">${escapeHtml(ticketType.name)}</span>
      <strong>${escapeHtml(item.subnumber)}</strong>
      <span>${escapeHtml(item.title)}</span>
      <em>${escapeHtml(getEpicItemStatus(item.status))}</em>
    `;
    const scheduleLabel = document.createElement("label");
    scheduleLabel.className = "epic-item-schedule";
    scheduleLabel.textContent = "Calendar";
    const scheduleInput = document.createElement("input");
    scheduleInput.type = "date";
    scheduleInput.value = item.date ?? "";
    scheduleInput.addEventListener("change", () => updateEpicItemDate(project.id, item.id, scheduleInput.value));
    scheduleLabel.append(scheduleInput);
    row.append(scheduleLabel);
    section.append(row);
  });

  return section;
}

function renderProjectCard(project) {
  const article = document.createElement("article");
  article.className = "item-card project-card";
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Epic</span>
      <span class="epic-code">${escapeHtml(project.epicCode ?? "E")}</span>
      <span>${escapeHtml(findGroupName(project.groupId))}</span>
    </div>
    <h4>${escapeHtml(project.title)}</h4>
    <p class="project-goal">${escapeHtml(project.goal)}</p>
    <dl class="meta-grid project-meta">
      <div><dt>Deadline</dt><dd>${project.deadline ? escapeHtml(project.deadline) : "No deadline"}</dd></div>
      <div><dt>Group</dt><dd>${escapeHtml(findGroupName(project.groupId))}</dd></div>
    </dl>
    <div class="tag-row">${formatTags(project.tags)}</div>
  `;

  if (project.notes) {
    const notes = document.createElement("div");
    notes.className = "markdown-preview";
    notes.innerHTML = renderMarkdownPreview(project.notes);
    article.append(notes);
  }

  article.append(renderEpicTypeBoxes(project));
  article.append(renderEpicItems(project));

  const stageLabel = document.createElement("label");
  stageLabel.className = "stage-move";
  stageLabel.textContent = "Move to";

  const stageSelect = document.createElement("select");
  renderOptions(stageSelect, getProjectStages(), project.stage);
  stageSelect.addEventListener("change", () => updateProjectStage(project.id, stageSelect.value));
  stageLabel.append(stageSelect);
  article.append(stageLabel);

  return article;
}

function renderProjects() {
  projectsKanban.innerHTML = "";
  const groupValue = projectsFilterGroup.value || "all";

  getProjectStages().forEach((stage) => {
    const column = document.createElement("section");
    column.className = "kanban-column";
    column.setAttribute("aria-labelledby", `project-stage-${stage.toLowerCase().replaceAll(" ", "-")}`);
    column.innerHTML = `
      <header class="kanban-header">
        <h3 id="project-stage-${stage.toLowerCase().replaceAll(" ", "-")}">${escapeHtml(stage)}</h3>
        <span>0</span>
      </header>
      <div class="project-list"></div>
    `;

    const list = column.querySelector(".project-list");
    const projects = state.projects
      .filter((project) => project.stage === stage)
      .filter((project) => groupValue === "all" || project.groupId === groupValue)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

    column.querySelector(".kanban-header span").textContent = `${projects.length}`;

    if (!projects.length) {
      renderEmptyWeekList(list, "No epics.");
    } else {
      projects.forEach((project) => list.append(renderProjectCard(project)));
    }

    projectsKanban.append(column);
  });
}

function renderInbox() {
  renderInboxFilterDefaults();
  const projectValue = inboxFilterProject.value;
  const unscheduledTasks = state.tasks.filter((task) => !task.date);
  const looseIdeas = state.ideas.filter((idea) => isLooseInboxIdea(idea));
  const items = [
    ...unscheduledTasks.map((task) => ({ type: "task", createdAt: task.createdAt, value: task })),
    ...looseIdeas.map((idea) => ({ type: "idea", createdAt: idea.createdAt, value: idea })),
  ]
    .filter((item) => projectValue === "All epics" || item.value.project === projectValue)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  inboxList.innerHTML = "";
  const renderedKeys = new Set();

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Capture a task or idea to start planning.";
    inboxList.append(empty);
    return;
  }

  items.forEach((item) => {
    const key = `${item.type}:${item.value.id}`;
    if (renderedKeys.has(key)) {
      return;
    }
    renderedKeys.add(key);
    inboxList.append(item.type === "task" ? renderTaskCard(item.value) : renderIdeaCard(item.value));
  });
}

function isLooseInboxIdea(idea) {
  return !idea.project && !getIdeaConvertedTask(idea) && !getIdeaConvertedProject(idea);
}

function passesIdeaFilters(idea) {
  const query = ideaFilterSearch.value.trim().toLocaleLowerCase();
  const statusValue = ideaFilterStatus.value;
  const groupValue = ideaFilterGroup.value;
  const projectValue = ideaFilterProject.value;
  const tagValue = ideaFilterTag.value;
  const searchableText = [
    idea.title,
    idea.project,
    idea.body,
    getIdeaStatus(idea),
    ...(idea.tags ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase();

  return (
    (!query || searchableText.includes(query)) &&
    (statusValue === "All statuses" || getIdeaStatus(idea) === statusValue) &&
    (groupValue === "all" || idea.groupId === groupValue) &&
    (projectValue === "All epics" || idea.project === projectValue) &&
    (tagValue === "All tags" || (idea.tags ?? []).includes(tagValue))
  );
}

function sortIdeas(ideas) {
  const sortValue = ideaSortOrder.value;
  const dateValue = (idea) => idea.updatedAt ?? idea.createdAt;
  const titleValue = (idea) => idea.title.toLocaleLowerCase();
  const projectValue = (idea) => (idea.project || "zzz").toLocaleLowerCase();

  return [...ideas].sort((left, right) => {
    if (sortValue === "oldest") {
      return dateValue(left).localeCompare(dateValue(right));
    }

    if (sortValue === "title") {
      return titleValue(left).localeCompare(titleValue(right)) || dateValue(right).localeCompare(dateValue(left));
    }

    if (sortValue === "project") {
      return projectValue(left).localeCompare(projectValue(right)) || titleValue(left).localeCompare(titleValue(right));
    }

    return dateValue(right).localeCompare(dateValue(left));
  });
}

function renderIdeas() {
  renderIdeaFilterDefaults();
  ideasList.innerHTML = "";

  const ideas = sortIdeas(state.ideas.filter(passesIdeaFilters));

  ideasCount.textContent = `${ideas.length}`;

  if (!ideas.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = state.ideas.length
      ? "No ideas match the current filters."
      : "Capture a markdown idea to build the library.";
    ideasList.append(empty);
    return;
  }

  ideas.forEach((idea) => ideasList.append(renderIdeaCard(idea)));
}

function getWeekDays() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(selectedWeekStart, index);
    return {
      date,
      key: toDateKey(date),
      label: formatShortDate(date),
    };
  });
}

function isTaskActive(task) {
  return task.status !== "Done" && task.status !== "Dropped";
}

function passesWeekFilters(task) {
  const groupValue = weekFilterGroup.value;
  const statusValue = weekFilterStatus.value;
  const priorityValue = weekFilterPriority.value;
  const projectValue = weekFilterProject.value;

  return (
    (groupValue === "all" || task.groupId === groupValue) &&
    (statusValue === "All statuses" || task.status === statusValue) &&
    (priorityValue === "All priorities" || task.priority === priorityValue) &&
    (projectValue === "All epics" || task.project === projectValue)
  );
}

function getScheduledEpicTickets() {
  return state.projects.flatMap((project) =>
    getEpicItems(project)
      .filter((item) => item.date)
      .map((item) => ({ project, item }))
  );
}

function passesEpicTicketWeekFilters(project, item) {
  const groupValue = weekFilterGroup.value;
  const statusValue = weekFilterStatus.value;
  const projectValue = weekFilterProject.value;

  return (
    (groupValue === "all" || project.groupId === groupValue) &&
    (statusValue === "All statuses" || getEpicItemStatus(item.status) === statusValue) &&
    (projectValue === "All epics" || project.title === projectValue)
  );
}

function passesCustomCalendarFilters(entry) {
  const groupValue = weekFilterGroup.value;

  return groupValue === "all" || entry.groupId === groupValue;
}

function renderEmptyWeekList(container, message) {
  const empty = document.createElement("div");
  empty.className = "empty-state compact";
  empty.textContent = message;
  container.append(empty);
}

function renderWeek() {
  const weekDays = getWeekDays();
  const weekStartKey = weekDays[0].key;
  const weekEndKey = weekDays[6].key;
  weekRange.textContent = `${formatShortDate(weekDays[0].date)} - ${formatShortDate(weekDays[6].date)}`;

  overdueList.innerHTML = "";
  weekGrid.innerHTML = "";

  const overdueTasks = state.tasks
    .filter((task) => task.date && task.date < weekStartKey && isTaskActive(task) && passesWeekFilters(task))
    .sort((left, right) => left.date.localeCompare(right.date));

  overdueCount.textContent = `${overdueTasks.length}`;

  if (!overdueTasks.length) {
    renderEmptyWeekList(overdueList, "No overdue tasks match the current filters.");
  } else {
    overdueTasks.forEach((task) => overdueList.append(renderWeekTaskCard(task, { overdue: true })));
  }

  weekDays.forEach((day) => {
    const column = document.createElement("section");
    column.className = "day-column";
    column.setAttribute("aria-labelledby", `day-${day.key}`);
    column.innerHTML = `
      <header class="day-header">
        <h3 id="day-${day.key}">${escapeHtml(day.label)}</h3>
        <span>${escapeHtml(day.key)}</span>
      </header>
      <button class="day-create-task" type="button">Create Task</button>
      <div class="week-task-list"></div>
    `;

    column.querySelector(".day-create-task").addEventListener("click", () => createTaskForDate(day.key));

    const list = column.querySelector(".week-task-list");
    const dayTasks = state.tasks
      .filter((task) => task.date === day.key && passesWeekFilters(task))
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
    const dayEpicTickets = getScheduledEpicTickets()
      .filter(({ project, item }) => item.date === day.key && passesEpicTicketWeekFilters(project, item))
      .sort((left, right) => left.item.createdAt.localeCompare(right.item.createdAt));
    const dayCustomEntries = state.calendarEntries
      .filter((entry) => entry.date === day.key && passesCustomCalendarFilters(entry))
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

    if (!dayTasks.length && !dayEpicTickets.length && !dayCustomEntries.length) {
      renderEmptyWeekList(list, "No calendar items.");
    } else {
      dayTasks.forEach((task) => {
        list.append(renderWeekTaskCard(task, { overdue: task.date < toDateKey(new Date()) && isTaskActive(task) }));
      });
      dayEpicTickets.forEach(({ project, item }) => {
        list.append(renderWeekEpicTicketCard(project, item, { overdue: item.date < toDateKey(new Date()) }));
      });
      dayCustomEntries.forEach((entry) => list.append(renderCustomCalendarEntryCard(entry)));
    }

    weekGrid.append(column);
  });
}

function renderPlanningViews() {
  renderStorageStatus();
  renderSnapshotList();
  renderTicketTaxonomy();
  renderMetaGroups();
  renderProjectDatalist();
  renderInbox();
  renderWeekFilterDefaults();
  renderWeek();
  renderProjectFilterDefaults();
  renderProjects();
  renderIdeas();
}

function findTask(taskId) {
  return state.tasks.find((item) => item.id === taskId);
}

function findIdea(ideaId) {
  return state.ideas.find((item) => item.id === ideaId);
}

function getIdeaConvertedTask(idea) {
  if (idea.convertedToTaskId) {
    const task = findTask(idea.convertedToTaskId);
    if (task) {
      return task;
    }
  }

  return state.tasks.find((task) => task.sourceIdeaId === idea.id);
}

function getIdeaConvertedProject(idea) {
  if (idea.convertedToProjectId) {
    const project = state.projects.find((item) => item.id === idea.convertedToProjectId);
    if (project) {
      return project;
    }
  }

  return state.projects.find((project) => project.sourceIdeaId === idea.id);
}

function findProjectByTitle(title) {
  const normalizedTitle = normalizeProjectName(title);
  return state.projects.find((project) => normalizeProjectName(project.title) === normalizedTitle);
}

function getIdeaPromotedEpicItem(idea) {
  if (!idea.promotedToEpicItemId) {
    return null;
  }

  const project = state.projects.find((item) => item.id === idea.promotedToProjectId)
    ?? state.projects.find((item) => getEpicItems(item).some((epicItem) => epicItem.id === idea.promotedToEpicItemId));
  const item = project ? getEpicItems(project).find((epicItem) => epicItem.id === idea.promotedToEpicItemId) : null;

  return project && item ? { project, item } : null;
}

function renderIdeaDetailPreview() {
  const markdown = ideaDetailForm.elements.body.value.trim();
  ideaDetailPreview.innerHTML = markdown ? renderMarkdownPreview(markdown) : "No markdown body yet.";
}

function openTaskDetails(taskId) {
  const task = findTask(taskId);

  if (!task) {
    return;
  }

  activeTaskId = task.id;
  renderTaskDetailOptions(task);
  taskDetailForm.elements.title.value = task.title;
  getFormControl(taskDetailForm, "group").value = task.groupId;
  taskDetailForm.elements.priority.value = task.priority;
  taskDetailForm.elements.status.value = task.status;
  taskDetailForm.elements.date.value = task.date ?? "";
  taskDetailForm.elements.project.value = task.project ?? "";
  taskDetailForm.elements.tags.value = (task.tags ?? []).join(", ");
  taskDetailForm.elements.notes.value = task.notes ?? "";

  if (typeof taskDetailDialog.showModal === "function") {
    taskDetailDialog.showModal();
  } else {
    taskDetailDialog.setAttribute("open", "");
  }
}

function closeTaskDetails() {
  activeTaskId = null;

  if (typeof taskDetailDialog.close === "function") {
    taskDetailDialog.close();
  } else {
    taskDetailDialog.removeAttribute("open");
  }
}

function openIdeaDetails(ideaId) {
  const idea = findIdea(ideaId);

  if (!idea) {
    return;
  }

  activeIdeaId = idea.id;
  renderIdeaDetailOptions(idea);
  ideaDetailForm.elements.title.value = idea.title;
  ideaDetailForm.elements.status.value = getIdeaStatus(idea);
  getFormControl(ideaDetailForm, "group").value = idea.groupId ?? getDefaultGroupId();
  ideaDetailForm.elements.project.value = idea.project ?? "";
  ideaDetailForm.elements.promotionPath.value = idea.promotionPath ?? "explore";
  ideaDetailForm.elements.tags.value = (idea.tags ?? []).join(", ");
  ideaDetailForm.elements.body.value = idea.body ?? "";
  renderIdeaDetailPreview();

  if (typeof ideaDetailDialog.showModal === "function") {
    ideaDetailDialog.showModal();
  } else {
    ideaDetailDialog.setAttribute("open", "");
  }
}

function closeIdeaDetails() {
  activeIdeaId = null;

  if (typeof ideaDetailDialog.close === "function") {
    ideaDetailDialog.close();
  } else {
    ideaDetailDialog.removeAttribute("open");
  }
}

function updateTaskStatus(taskId, status) {
  const task = findTask(taskId);

  if (!task) {
    return;
  }

  task.status = status;
  task.updatedAt = new Date().toISOString();
  persistState();
  renderPlanningViews();
}

function updateProjectStage(projectId, stage) {
  const project = state.projects.find((item) => item.id === projectId);

  if (!project || !getProjectStages().includes(stage)) {
    return;
  }

  project.stage = stage;
  project.updatedAt = new Date().toISOString();
  persistState();
  renderProjects();
}

function updateEpicItemDate(projectId, itemId, date) {
  const project = state.projects.find((item) => item.id === projectId);
  const epicItem = project ? getEpicItems(project).find((item) => item.id === itemId) : null;

  if (!project || !epicItem) {
    return;
  }

  const now = new Date().toISOString();
  epicItem.date = date;
  epicItem.updatedAt = now;
  project.updatedAt = now;
  persistState();
  renderPlanningViews();
}

function createTaskRecord({
  title,
  groupId = getDefaultGroupId(),
  priority = "Normal",
  status = "Planned",
  date = "",
  project = "",
  tags = [],
  notes = "",
  sourceIdeaId = "",
}) {
  const now = new Date().toISOString();
  const task = {
    id: createId("task"),
    title,
    groupId,
    priority,
    status,
    project,
    date,
    tags,
    notes,
    sourceIdeaId,
    createdAt: now,
    updatedAt: now,
  };
  state.tasks.push(task);
  return task;
}

function createProjectRecord({ title, goal, tags = [], notes = "", sourceIdeaId = "" }) {
  const now = new Date().toISOString();
  const epicIdentity = createEpicIdentity();
  const project = {
    id: createId("epic"),
    ...epicIdentity,
    title,
    goal,
    deadline: "",
    groupId: state.ideas.find((idea) => idea.id === sourceIdeaId)?.groupId ?? getDefaultGroupId(),
    tags,
    notes,
    stage: getProjectStages()[0],
    items: [],
    sourceIdeaId,
    createdAt: now,
    updatedAt: now,
  };
  state.projects.push(project);
  return project;
}

function addEpicItem(projectId, typeId) {
  const project = state.projects.find((item) => item.id === projectId);
  const ticketType = getTicketType(typeId);

  if (!project) {
    return;
  }

  const title = window.prompt(`Add ${ticketType.name} to ${project.epicCode}:`);

  if (!title || !title.trim()) {
    return;
  }

  const sequence = getNextEpicItemSequence(project);
  const now = new Date().toISOString();
  project.items = getEpicItems(project);
  project.items.push({
    id: createId("epic-item"),
    type: ticketType.id,
    sequence,
    subnumber: `${project.epicCode}.${sequence}`,
    title: title.trim(),
    status: EPIC_ITEM_STATUSES[0],
    date: "",
    createdAt: now,
    updatedAt: now,
  });
  project.updatedAt = now;
  persistState();
  renderProjects();
}

function createTaskForDate(dateKey) {
  const title = window.prompt(`Create task for ${dateKey}`);

  if (!title || !title.trim()) {
    return;
  }

  createTaskRecord({ title: title.trim(), date: dateKey });
  persistState();
  renderPlanningViews();
}

function createCalendarEntry({ title, date, groupId, notes = "" }) {
  const now = new Date().toISOString();
  state.calendarEntries.push({
    id: createId("calendar-entry"),
    title,
    date,
    groupId,
    notes,
    createdAt: now,
    updatedAt: now,
  });
}

function convertIdeaToTask(ideaId) {
  const idea = findIdea(ideaId);

  if (!idea) {
    return;
  }

  let task = getIdeaConvertedTask(idea);

  if (!task) {
    task = createTaskRecord({
      title: idea.title,
      groupId: idea.groupId ?? getDefaultGroupId(),
      project: idea.project ?? "",
      date: "",
      tags: [...(idea.tags ?? [])],
      notes: idea.body ?? "",
      sourceIdeaId: idea.id,
    });
  }

  idea.convertedToTaskId = task.id;
  idea.updatedAt = new Date().toISOString();
  persistState();
  renderPlanningViews();
  switchView("inbox");
  openTaskDetails(task.id);
}

function convertIdeaToProject(ideaId) {
  const idea = findIdea(ideaId);

  if (!idea) {
    return;
  }

  let project = getIdeaConvertedProject(idea);

  if (!project) {
    project = createProjectRecord({
      title: idea.title,
      goal: idea.body ? idea.body.split("\n").find(Boolean) ?? idea.title : idea.title,
      tags: [...(idea.tags ?? [])],
      notes: idea.body ?? "",
      sourceIdeaId: idea.id,
    });
  }

  idea.convertedToProjectId = project.id;
  idea.project = idea.project || project.title;
  idea.updatedAt = new Date().toISOString();
  persistState();
  renderPlanningViews();
  switchView("projects");
}

function promoteIdeaToEpicTicket(ideaId) {
  const idea = findIdea(ideaId);

  if (!idea) {
    return;
  }

  if (activeIdeaId === idea.id && ideaDetailDialog.open) {
    const form = new FormData(ideaDetailForm);
    idea.title = form.get("title").trim() || idea.title;
    idea.status = form.get("status") || getIdeaStatus(idea);
    idea.groupId = form.get("group") || idea.groupId || getDefaultGroupId();
    idea.project = form.get("project").trim();
    idea.promotionPath = form.get("promotionPath") || "promote-ticket";
    idea.tags = normalizeTags(form.get("tags"));
    idea.body = form.get("body").trim();
  }

  const existingPromotion = getIdeaPromotedEpicItem(idea);
  if (existingPromotion) {
    closeIdeaDetails();
    renderPlanningViews();
    switchView("projects");
    return;
  }

  const project = findProjectByTitle(idea.project);

  if (!project) {
    window.alert("Link this Idea to an existing Epic before promoting it to an idea-type ticket.");
    return;
  }

  const sequence = getNextEpicItemSequence(project);
  const now = new Date().toISOString();
  project.items = getEpicItems(project);
  const epicItem = {
    id: createId("epic-item"),
    type: "idea",
    sequence,
    subnumber: `${project.epicCode}.${sequence}`,
    title: idea.title,
    status: EPIC_ITEM_STATUSES[0],
    date: "",
    sourceIdeaId: idea.id,
    notes: idea.body ?? "",
    createdAt: now,
    updatedAt: now,
  };
  project.items.push(epicItem);
  project.updatedAt = now;
  idea.promotedToEpicItemId = epicItem.id;
  idea.promotedToProjectId = project.id;
  idea.promotionPath = "promote-ticket";
  idea.updatedAt = now;
  persistState();
  closeIdeaDetails();
  renderPlanningViews();
}

function setBackupMessage(message, type = "info") {
  backupMessage.textContent = message;
  backupMessage.dataset.type = type;
}

function restoreFromSnapshot(snapshotId) {
  const snapshot = getSnapshots().find((item) => item.id === snapshotId);

  if (!snapshot?.state) {
    setBackupMessage("Snapshot is not restorable because it only contains raw malformed storage.", "error");
    return;
  }

  const confirmed = window.confirm(
    "Restore this snapshot? Current local TaskGrid data will be snapshotted first."
  );

  if (!confirmed) {
    setBackupMessage("Snapshot restore cancelled. Current data was preserved.");
    return;
  }

  const result = restoreSnapshot(snapshot.id, state);

  if (!result.restored) {
    setBackupMessage(result.error || "Snapshot restore failed. Current data was preserved.", "error");
    renderSnapshotList();
    return;
  }

  state = result.state;
  storageStatus = result.status;
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderWeekFilterDefaults();
  renderPlanningViews();
  setBackupMessage("Snapshot restored. Current pre-restore state was saved as a protective snapshot.", "success");
}

function getSnapshotMessage(snapshotResult, action) {
  if (snapshotResult?.created) {
    return `Protective snapshot created before ${action}.`;
  }

  return `Snapshot could not be created before ${action}; current action continued.`;
}

function getSnapshotMessageType(snapshotResult) {
  return snapshotResult?.created ? "success" : "error";
}

function buildBackupPayload() {
  return {
    app: "TaskGrid",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    storageKey: global.TaskGridDomain.STORAGE_KEY,
    state,
  };
}

function exportData() {
  const payload = buildBackupPayload();
  const content = JSON.stringify(payload, null, 2);
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const timestamp = payload.exportedAt.replaceAll(":", "-").replace(/\.\d{3}Z$/, "Z");
  const link = document.createElement("a");
  link.href = url;
  link.download = `taskgrid-backup-${timestamp}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setBackupMessage("Export prepared as JSON.", "success");
}

function parseBackup(text) {
  const payload = JSON.parse(text);
  const candidate = payload?.state ?? payload;

  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    throw new Error("Backup does not contain a TaskGrid state object.");
  }

  const hasRecords =
    Array.isArray(candidate.tasks) ||
    Array.isArray(candidate.ideas) ||
    Array.isArray(candidate.calendarEntries) ||
    Array.isArray(candidate.epics) ||
    Array.isArray(candidate.projects) ||
    Array.isArray(candidate.groups);

  if (!hasRecords) {
    throw new Error("Backup is missing TaskGrid records.");
  }

  return normalizeState(candidate);
}

async function importData(file) {
  if (!file) {
    return;
  }

  try {
    const restoredState = parseBackup(await file.text());
    const confirmed = window.confirm(
      "Importing this backup will replace the current local TaskGrid data. Continue?"
    );

    if (!confirmed) {
      setBackupMessage("Import cancelled. Current data was preserved.");
      return;
    }

    const snapshotResult = createStateSnapshot(state, "before-import");
    state = restoredState;
    persistState();
    renderFormDefaults();
    renderCalendarEntryDefaults();
    renderPlanningViews();
    setBackupMessage(
      `${getSnapshotMessage(snapshotResult, "import")} Import complete. Restored data is now active.`,
      getSnapshotMessageType(snapshotResult)
    );
  } catch (error) {
    setBackupMessage(error.message || "Import failed. Current data was preserved.", "error");
  } finally {
    importInput.value = "";
  }
}

function setupValidationMessages(form) {
  form.querySelectorAll("[required]").forEach((field) => {
    const message = field.dataset.requiredMessage || "Complete this field before saving.";
    field.addEventListener("invalid", () => {
      if (!field.value.trim()) {
        field.setCustomValidity(message);
      }
    });
    field.addEventListener("input", () => field.setCustomValidity(""));
  });
}

function validateRequiredForm(form) {
  form.querySelectorAll("[required]").forEach((field) => {
    if (!field.value.trim()) {
      field.setCustomValidity(field.dataset.requiredMessage || "Complete this field before saving.");
    } else {
      field.setCustomValidity("");
    }
  });

  return form.reportValidity();
}

function handleTaskSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(taskForm)) {
    return;
  }
  const form = new FormData(taskForm);
  createTaskRecord({
    title: form.get("title").trim(),
    groupId: form.get("group"),
    priority: form.get("priority"),
    status: form.get("status"),
    project: form.get("project").trim(),
    date: form.get("date"),
    tags: normalizeTags(form.get("tags")),
    notes: "",
  });

  persistState();
  taskForm.reset();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderPlanningViews();
}

function handleTaskDetailSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(taskDetailForm)) {
    return;
  }
  const task = findTask(activeTaskId);

  if (!task) {
    closeTaskDetails();
    return;
  }

  const form = new FormData(taskDetailForm);
  task.title = form.get("title").trim();
  task.groupId = form.get("group");
  task.priority = form.get("priority");
  task.status = form.get("status");
  task.date = form.get("date");
  task.project = form.get("project").trim();
  task.tags = normalizeTags(form.get("tags"));
  task.notes = form.get("notes").trim();
  task.updatedAt = new Date().toISOString();

  persistState();
  closeTaskDetails();
  renderPlanningViews();
}

function createIdeaFromForm(form) {
  const now = new Date().toISOString();

  state.ideas.push({
    id: createId("idea"),
    title: form.get("title").trim(),
    status: form.get("status") || "Captured",
    groupId: form.get("group") || getDefaultGroupId(),
    project: form.get("project").trim(),
    promotionPath: form.get("promotionPath") || "explore",
    promotedToEpicItemId: "",
    promotedToProjectId: "",
    tags: normalizeTags(form.get("tags")),
    body: form.get("body").trim(),
    createdAt: now,
    updatedAt: now,
  });

  persistState();
}

function handleIdeaSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(ideaForm)) {
    return;
  }
  const form = new FormData(ideaForm);

  createIdeaFromForm(form);
  ideaForm.reset();
  renderPlanningViews();
}

function handleIdeasSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(ideasForm)) {
    return;
  }
  const form = new FormData(ideasForm);

  createIdeaFromForm(form);
  ideasForm.reset();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderPlanningViews();
  showIdeasPanel(false);
}

function handleIdeaDetailSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(ideaDetailForm)) {
    return;
  }
  const idea = findIdea(activeIdeaId);

  if (!idea) {
    closeIdeaDetails();
    return;
  }

  const form = new FormData(ideaDetailForm);
  idea.title = form.get("title").trim();
  idea.status = form.get("status") || "Captured";
  idea.groupId = form.get("group") || idea.groupId || getDefaultGroupId();
  idea.project = form.get("project").trim();
  idea.promotionPath = form.get("promotionPath") || "explore";
  idea.tags = normalizeTags(form.get("tags"));
  idea.body = form.get("body").trim();
  idea.updatedAt = new Date().toISOString();

  persistState();
  closeIdeaDetails();
  renderPlanningViews();
}

function handleCalendarEntrySubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(calendarEntryForm)) {
    return;
  }

  const form = new FormData(calendarEntryForm);
  createCalendarEntry({
    title: form.get("title").trim(),
    date: form.get("date"),
    groupId: form.get("group") || getDefaultGroupId(),
    notes: form.get("notes").trim(),
  });

  persistState();
  calendarEntryForm.reset();
  renderCalendarEntryDefaults();
  renderPlanningViews();
}

function handleProjectSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(projectForm)) {
    return;
  }
  const form = new FormData(projectForm);
  const now = new Date().toISOString();
  const epicIdentity = createEpicIdentity();

  state.projects.push({
    id: createId("epic"),
    ...epicIdentity,
    title: form.get("title").trim(),
    goal: form.get("goal").trim(),
    deadline: form.get("deadline"),
    groupId: form.get("group"),
    tags: normalizeTags(form.get("tags")),
    notes: form.get("notes").trim(),
    stage: getProjectStages()[0],
    items: [],
    createdAt: now,
    updatedAt: now,
  });

  persistState();
  projectForm.reset();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderWeekFilterDefaults();
  renderProjects();
  showProjectPanel(false);
}

function showIdeasPanel(show) {
  ideasLayout.classList.toggle("is-form-open", show);
  ideasPanel.classList.toggle("is-hidden", !show);
  newIdeaToggle.setAttribute("aria-expanded", String(show));
}

navItems.forEach((item) => {
  item.addEventListener("click", () => switchView(item.dataset.view));
});

document.querySelectorAll("[data-open-panel]").forEach((button) => {
  button.addEventListener("click", () => showPanel(button.dataset.openPanel));
});

taskForm.addEventListener("submit", handleTaskSubmit);
taskDetailForm.addEventListener("submit", handleTaskDetailSubmit);
taskDetailClose.addEventListener("click", closeTaskDetails);
taskDetailCancel.addEventListener("click", closeTaskDetails);
ideaForm.addEventListener("submit", handleIdeaSubmit);
ideasForm.addEventListener("submit", handleIdeasSubmit);
ideaDetailForm.addEventListener("submit", handleIdeaDetailSubmit);
ideaDetailClose.addEventListener("click", closeIdeaDetails);
ideaDetailCancel.addEventListener("click", closeIdeaDetails);
ideaDetailPromote.addEventListener("click", () => promoteIdeaToEpicTicket(activeIdeaId));
ideaDetailForm.elements.body.addEventListener("input", renderIdeaDetailPreview);
projectForm.addEventListener("submit", handleProjectSubmit);
metaGroupForm.addEventListener("submit", handleMetaGroupSubmit);
calendarEntryForm.addEventListener("submit", handleCalendarEntrySubmit);
newIdeaToggle.addEventListener("click", () => showIdeasPanel(ideasPanel.classList.contains("is-hidden")));
cancelIdeasFormButton.addEventListener("click", () => {
  ideasForm.reset();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  showIdeasPanel(false);
});
newProjectToggle.addEventListener("click", () => showProjectPanel(projectPanel.classList.contains("is-hidden")));
cancelProjectButton.addEventListener("click", () => {
  projectForm.reset();
  renderFormDefaults();
  renderCalendarEntryDefaults();
  showProjectPanel(false);
});
clearButton.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Reset local TaskGrid data? A protective snapshot will be saved first."
  );

  if (!confirmed) {
    setBackupMessage("Reset cancelled. Current data was preserved.");
    return;
  }

  const snapshotResult = createStateSnapshot(state, "before-reset");
  state = resetState();
  storageStatus = getStorageStatus(state);
  renderFormDefaults();
  renderCalendarEntryDefaults();
  renderWeekFilterDefaults();
  renderPlanningViews();
  setBackupMessage(
    `${getSnapshotMessage(snapshotResult, "reset")} Local data reset.`,
    getSnapshotMessageType(snapshotResult)
  );
});
exportButton.addEventListener("click", exportData);
importInput.addEventListener("change", () => importData(importInput.files?.[0]));

previousWeekButton.addEventListener("click", () => {
  selectedWeekStart = addDays(selectedWeekStart, -7);
  renderWeek();
});

currentWeekButton.addEventListener("click", () => {
  selectedWeekStart = startOfWeek(new Date());
  renderWeek();
});

nextWeekButton.addEventListener("click", () => {
  selectedWeekStart = addDays(selectedWeekStart, 7);
  renderWeek();
});

[weekFilterGroup, weekFilterStatus, weekFilterPriority, weekFilterProject].forEach((filter) => {
  filter.addEventListener("change", renderWeek);
});

[inboxFilterProject].forEach((filter) => {
  filter.addEventListener("change", renderInbox);
});

[ideaFilterSearch, ideaFilterStatus, ideaFilterGroup, ideaFilterProject, ideaFilterTag, ideaSortOrder].forEach((filter) => {
  filter.addEventListener("input", renderIdeas);
  filter.addEventListener("change", renderIdeas);
});

projectsFilterGroup.addEventListener("change", renderProjects);

[taskForm, ideaForm, ideasForm, projectForm, metaGroupForm, calendarEntryForm, taskDetailForm, ideaDetailForm].forEach(setupValidationMessages);

renderFormDefaults();
renderCalendarEntryDefaults();
renderPlanningViews();
})(window);
