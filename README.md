# TaskGrid

TaskGrid is a local-first personal execution planner. The MVP starts as a
single-device HTML app for a PC browser, with no accounts, backend, sync, build
step, or external calendar integration.

The product centers on:

- a mixed Inbox for unscheduled tasks and loose markdown ideas;
- a Calendar planner with larger day columns, direct dated task creation, filters, and a secondary carry-forward drawer for overdue dated tasks;
- a Projects dashboard with manual Kanban stages, project cards, and local movement controls;
- a dedicated Ideas library for markdown-backed idea capture, review, and editing;
- Ideas organization controls for project, status, tag, and sort order review;
- task status notes with concise previews on planning cards;
- project linking across tasks and ideas, with idempotent manual idea conversion to tasks or projects;
- local JSON export/import for file-based backups and full-state restore;
- group, priority, status, project, and tag organization;
- local browser storage for the first persistence layer.

## Run

Open `index.html` in a browser.

Data is stored in browser `localStorage` under the `taskgrid.state.v1` key.
TaskGrid now shows the active storage origin, storage key, loaded-state source,
last saved timestamp, and record counts in the Backup area of the app.

## Browser Storage Provenance

TaskGrid is local-first and stores data only in the current browser profile's
`localStorage`. Browser storage is scoped by origin, so the same files can show
different data when opened from different URLs or profiles.

- `http://127.0.0.1:8000`, `http://localhost:8000`, and `file://.../index.html`
  are different origins and have separate `taskgrid.state.v1` records.
- Different ports are also different origins. For example,
  `http://localhost:8000` and `http://localhost:3000` do not share storage.
- Different browser profiles, private windows, and different browsers have their
  own storage even when the visible URL is the same.
- If the app reports `Fresh default`, no saved TaskGrid state exists for that
  origin/profile. If it reports `Stored empty state`, storage exists but has no
  tasks, ideas, or projects. If it reports `Malformed storage`, a value exists
  at the key but could not be parsed as TaskGrid state.

Before assuming data is lost, reopen TaskGrid with the same browser, profile,
host name, port, and file/server method that was used when the records were
created.

## Backup Format

Exports are timestamped JSON files shaped as:

```json
{
  "app": "TaskGrid",
  "backupVersion": 1,
  "exportedAt": "ISO timestamp",
  "storageKey": "taskgrid.state.v1",
  "state": {
    "version": 1,
    "metadata": {
      "lastSavedAt": "ISO timestamp or null"
    },
    "groups": [],
    "projectStages": [],
    "tasks": [],
    "ideas": [],
    "projects": []
  }
}
```

Imports replace the full local browser state after explicit confirmation. Invalid
JSON or files without TaskGrid records are rejected without changing current data.

## Manual Validation

- Submit each create/edit form with an empty required title or goal and confirm browser validation appears.
- Reset local data and inspect Inbox, Calendar, Projects, and Ideas empty states.
- Temporarily place malformed JSON in `localStorage.taskgrid.state.v1` and confirm the app falls back without crashing.
- Create a project, task, and idea; link both records to the project; confirm counts and filters update after refresh.
- Convert an idea to a task and project more than once; confirm only one linked task and one linked project exist.
- Confirm Inbox shows one loose, unassigned, unconverted idea and hides it after assignment or conversion.
- Use each Calendar day column's Create Task button; confirm blank or cancelled titles do not create tasks.
- Export a backup, reset data, import the backup, and confirm records return.
- Inspect Inbox, Calendar, Projects, and Ideas at desktop and narrow widths; tab through controls and confirm visible focus.
