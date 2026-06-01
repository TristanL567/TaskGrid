(function initApp(global) {
  const {
    IDEA_STATUSES,
    PROJECT_STAGES,
    TASK_PRIORITIES,
    TASK_STATUSES,
    addDays,
    createId,
    formatShortDate,
    normalizeTags,
    parseDateKey,
    startOfWeek,
    toDateKey,
  } = global.TaskGridDomain;
  const { getStorageStatus, loadState, normalizeState, resetState, saveState } = global.TaskGridStorage;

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
  const projectOptions = document.querySelector("#project-options");
  const newIdeaToggle = document.querySelector("#new-idea-toggle");
  const cancelIdeasFormButton = document.querySelector("#cancel-ideas-form");
  const newProjectToggle = document.querySelector("#new-project-toggle");
  const cancelProjectButton = document.querySelector("#cancel-project");
  const projectsKanban = document.querySelector("#projects-kanban");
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
  const taskDetailDialog = document.querySelector("#task-detail-dialog");
  const taskDetailForm = document.querySelector("#task-detail-form");
  const taskDetailClose = document.querySelector("#task-detail-close");
  const taskDetailCancel = document.querySelector("#task-detail-cancel");
  const ideaDetailDialog = document.querySelector("#idea-detail-dialog");
  const ideaDetailForm = document.querySelector("#idea-detail-form");
  const ideaDetailClose = document.querySelector("#idea-detail-close");
  const ideaDetailCancel = document.querySelector("#idea-detail-cancel");
  const ideaFilterSearch = document.querySelector("#idea-filter-search");
  const ideaFilterStatus = document.querySelector("#idea-filter-status");
  const ideaFilterProject = document.querySelector("#idea-filter-project");
  const ideaFilterTag = document.querySelector("#idea-filter-tag");
  const ideaSortOrder = document.querySelector("#idea-sort-order");
  let activeTaskId = null;
  let activeIdeaId = null;

function renderOptions(select, options, selectedValue) {
  select.innerHTML = "";
  options.forEach((option) => {
    const node = document.createElement("option");
    node.value = option.id ?? option;
    node.textContent = option.name ?? option;
    node.selected = node.value === selectedValue;
    select.append(node);
  });
}

function renderFormDefaults() {
  renderOptions(taskForm.elements.group, state.groups, "private");
  renderOptions(taskForm.elements.priority, TASK_PRIORITIES, "Normal");
  renderOptions(taskForm.elements.status, TASK_STATUSES, "Planned");
  renderOptions(ideasForm.elements.status, IDEA_STATUSES, "Captured");
  renderOptions(projectForm.elements.group, state.groups, "private");
  renderProjectDatalist();
}

function renderInboxFilterDefaults() {
  const projectValue = inboxFilterProject.value || "All projects";
  renderOptions(inboxFilterProject, ["All projects", ...getProjectOptions()], projectValue);
}

function renderWeekFilterDefaults() {
  renderOptions(weekFilterGroup, [{ id: "all", name: "All groups" }, ...state.groups], "all");
  renderOptions(weekFilterStatus, ["All statuses", ...TASK_STATUSES], "All statuses");
  renderOptions(weekFilterPriority, ["All priorities", ...TASK_PRIORITIES], "All priorities");
  renderOptions(weekFilterProject, ["All projects", ...getProjectOptions()], "All projects");
}

function renderIdeaFilterDefaults() {
  const statusValue = ideaFilterStatus.value || "All statuses";
  const projectValue = ideaFilterProject.value || "All projects";
  const tagValue = ideaFilterTag.value || "All tags";
  renderOptions(ideaFilterStatus, ["All statuses", ...IDEA_STATUSES], statusValue);
  renderOptions(ideaFilterProject, ["All projects", ...getProjectOptions()], projectValue);
  renderOptions(ideaFilterTag, ["All tags", ...getIdeaTagOptions()], tagValue);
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
  renderOptions(taskDetailForm.elements.group, state.groups, task.groupId);
  renderOptions(taskDetailForm.elements.priority, TASK_PRIORITIES, task.priority);
  renderOptions(taskDetailForm.elements.status, TASK_STATUSES, task.status);
}

function renderIdeaDetailOptions(idea) {
  renderOptions(ideaDetailForm.elements.status, IDEA_STATUSES, idea.status ?? "Captured");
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
  return state.groups.find((group) => group.id === groupId)?.name ?? "No group";
}

function getProjectStages() {
  return state.projectStages?.length ? state.projectStages : PROJECT_STAGES;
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
  renderStorageStatus();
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
      <div><dt>Projects</dt><dd>${counts.projects}</dd></div>
      <div><dt>Groups</dt><dd>${counts.groups}</dd></div>
      <div><dt>Project stages</dt><dd>${counts.projectStages}</dd></div>
    </dl>
  `;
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
      <div><dt>Project</dt><dd>${task.project ? escapeHtml(task.project) : "None"}</dd></div>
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

function renderIdeaCard(idea) {
  const article = document.createElement("article");
  article.className = "item-card idea-card";
  article.dataset.ideaId = idea.id;
  const preview = idea.body ? renderMarkdownPreview(idea.body) : "No markdown body yet.";
  const hasTaskConversion = Boolean(getIdeaConvertedTask(idea));
  const hasProjectConversion = Boolean(getIdeaConvertedProject(idea));
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Idea</span>
      <span class="status-pill">${escapeHtml(getIdeaStatus(idea))}</span>
    </div>
    <h4>${escapeHtml(idea.title)}</h4>
    <dl class="meta-grid idea-meta">
      <div><dt>Project</dt><dd>${idea.project ? escapeHtml(idea.project) : "None"}</dd></div>
      <div><dt>Status</dt><dd>${escapeHtml(getIdeaStatus(idea))}</dd></div>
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
  projectButton.textContent = hasProjectConversion ? "Open Project" : "Convert to Project";
  projectButton.addEventListener("click", () => convertIdeaToProject(idea.id));
  actions.append(projectButton);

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

function renderProjectCard(project) {
  const article = document.createElement("article");
  const counts = getProjectWorkCounts(project);
  article.className = "item-card project-card";
  article.innerHTML = `
    <div class="card-topline">
      <span class="type-pill">Project</span>
      <span>${escapeHtml(findGroupName(project.groupId))}</span>
    </div>
    <h4>${escapeHtml(project.title)}</h4>
    <p class="project-goal">${escapeHtml(project.goal)}</p>
    <dl class="meta-grid project-meta">
      <div><dt>Deadline</dt><dd>${project.deadline ? escapeHtml(project.deadline) : "No deadline"}</dd></div>
      <div><dt>Tasks</dt><dd>${counts.tasks}</dd></div>
      <div><dt>Ideas</dt><dd>${counts.ideas}</dd></div>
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
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

    column.querySelector(".kanban-header span").textContent = `${projects.length}`;

    if (!projects.length) {
      renderEmptyWeekList(list, "No projects.");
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
    .filter((item) => projectValue === "All projects" || item.value.project === projectValue)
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
    (projectValue === "All projects" || idea.project === projectValue) &&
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
    (projectValue === "All projects" || task.project === projectValue)
  );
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

    if (!dayTasks.length) {
      renderEmptyWeekList(list, "No dated tasks.");
    } else {
      dayTasks.forEach((task) => {
        list.append(renderWeekTaskCard(task, { overdue: task.date < toDateKey(new Date()) && isTaskActive(task) }));
      });
    }

    weekGrid.append(column);
  });
}

function renderPlanningViews() {
  renderStorageStatus();
  renderProjectDatalist();
  renderInbox();
  renderWeekFilterDefaults();
  renderWeek();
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

function openTaskDetails(taskId) {
  const task = findTask(taskId);

  if (!task) {
    return;
  }

  activeTaskId = task.id;
  renderTaskDetailOptions(task);
  taskDetailForm.elements.title.value = task.title;
  taskDetailForm.elements.group.value = task.groupId;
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
  ideaDetailForm.elements.project.value = idea.project ?? "";
  ideaDetailForm.elements.tags.value = (idea.tags ?? []).join(", ");
  ideaDetailForm.elements.body.value = idea.body ?? "";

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

function getDefaultGroupId() {
  return state.groups[0]?.id ?? "private";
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
  const project = {
    id: createId("project"),
    title,
    goal,
    deadline: "",
    groupId: getDefaultGroupId(),
    tags,
    notes,
    stage: getProjectStages()[0],
    sourceIdeaId,
    createdAt: now,
    updatedAt: now,
  };
  state.projects.push(project);
  return project;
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

function convertIdeaToTask(ideaId) {
  const idea = findIdea(ideaId);

  if (!idea) {
    return;
  }

  let task = getIdeaConvertedTask(idea);

  if (!task) {
    task = createTaskRecord({
      title: idea.title,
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

function setBackupMessage(message, type = "info") {
  backupMessage.textContent = message;
  backupMessage.dataset.type = type;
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

    state = restoredState;
    persistState();
    renderFormDefaults();
    renderPlanningViews();
    setBackupMessage("Import complete. Restored data is now active.", "success");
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
    project: form.get("project").trim(),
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
  idea.project = form.get("project").trim();
  idea.tags = normalizeTags(form.get("tags"));
  idea.body = form.get("body").trim();
  idea.updatedAt = new Date().toISOString();

  persistState();
  closeIdeaDetails();
  renderPlanningViews();
}

function handleProjectSubmit(event) {
  event.preventDefault();
  if (!validateRequiredForm(projectForm)) {
    return;
  }
  const form = new FormData(projectForm);
  const now = new Date().toISOString();

  state.projects.push({
    id: createId("project"),
    title: form.get("title").trim(),
    goal: form.get("goal").trim(),
    deadline: form.get("deadline"),
    groupId: form.get("group"),
    tags: normalizeTags(form.get("tags")),
    notes: form.get("notes").trim(),
    stage: getProjectStages()[0],
    createdAt: now,
    updatedAt: now,
  });

  persistState();
  projectForm.reset();
  renderFormDefaults();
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
projectForm.addEventListener("submit", handleProjectSubmit);
newIdeaToggle.addEventListener("click", () => showIdeasPanel(ideasPanel.classList.contains("is-hidden")));
cancelIdeasFormButton.addEventListener("click", () => {
  ideasForm.reset();
  renderFormDefaults();
  showIdeasPanel(false);
});
newProjectToggle.addEventListener("click", () => showProjectPanel(projectPanel.classList.contains("is-hidden")));
cancelProjectButton.addEventListener("click", () => {
  projectForm.reset();
  renderFormDefaults();
  showProjectPanel(false);
});
clearButton.addEventListener("click", () => {
  state = resetState();
  storageStatus = getStorageStatus(state);
  renderFormDefaults();
  renderWeekFilterDefaults();
  renderPlanningViews();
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

[ideaFilterSearch, ideaFilterStatus, ideaFilterProject, ideaFilterTag, ideaSortOrder].forEach((filter) => {
  filter.addEventListener("input", renderIdeas);
  filter.addEventListener("change", renderIdeas);
});

[taskForm, ideaForm, ideasForm, projectForm, taskDetailForm, ideaDetailForm].forEach(setupValidationMessages);

renderFormDefaults();
renderPlanningViews();
})(window);
