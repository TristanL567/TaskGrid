# TaskGrid

TaskGrid is a local-first personal execution planner. The MVP starts as a
single-device HTML app for a PC browser, with no accounts, backend, sync, build
step, or external calendar integration.

The product centers on:

- a mixed Inbox for unscheduled tasks and loose markdown ideas;
- a Calendar planner with larger day columns, direct dated task creation, filters, and a secondary carry-forward drawer for overdue dated tasks;
- an Epics dashboard with manual Kanban stages, epic cards, and local movement controls;
- a dedicated Ideas library for markdown-backed idea capture, review, and editing;
- Ideas organization controls for epic, status, tag, and sort order review;
- task status notes with concise previews on planning cards;
- epic linking across tasks and ideas, with idempotent manual idea conversion to tasks or epics;
- local JSON export/import for file-based backups and full-state restore;
- group, priority, status, epic, and tag organization;
- local browser storage for the first persistence layer.

## Run

Open `index.html` in a browser.

Data is stored in browser `localStorage` under the `taskgrid.state.v1` key.
TaskGrid now shows the active storage origin, storage key, loaded-state source,
last saved timestamp, and record counts in the Backup area of the app.
Protective local snapshots are stored separately under `taskgrid.snapshots.v1`.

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
  tasks, ideas, or epics. If it reports `Malformed storage`, a value exists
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
    "epicStages": [],
    "projectStages": [],
    "tasks": [],
    "ideas": [],
    "calendarEntries": [],
    "epics": [],
    "projects": []
  }
}
```

Imports replace the full local browser state after explicit confirmation. Invalid
JSON or files without TaskGrid records are rejected without changing current data.

## Epics and Ticket Types

TaskGrid now uses Epics as the project-development container. Existing local
records stored under the legacy `projects` key are normalized into the Epic model
when the app loads, while the legacy key is kept in saved state for backwards
compatibility with older backups and snapshots.

Tasks and Ideas still resolve their existing linked project text against Epic
titles, so old links continue to appear under the corresponding Epic after
migration.

Epic ticket taxonomy:

- `user-story`: a specific need.
- `bug`: a defect.
- `feature`: an enhancement.
- `idea`: a novel solution.

The Ideas library remains a creative capture surface. The `idea` ticket type is
for an Idea-shaped item inside an Epic and does not replace the separate Ideas
library.

Ideas are source notes: they keep their markdown body, status, meta group,
linked Epic, tags, and promotion path even after they are used to create
execution work. Promoting an Idea to an Epic ticket creates a new `idea` typed
ticket under the linked Epic and records the source relationship; it does not
delete or replace the original Idea.

## Epics Pipeline

The Epics view is the project-development board. Epics are the metaproject layer:
each card owns a goal, meta group, deadline, current pipeline stage, and
subordinate typed items.

Pipeline stages are:

- Intake
- Shaping
- Ready
- Building
- Validation
- Done
- Parked

Each Epic card has clickable boxes for `user-story`, `bug`, `feature`, and
`idea`. Using a box creates a subordinate item directly under that Epic. Items
receive Epic-relative subnumbers such as `E-1.1`, `E-1.2`, and `E-2.1`, then
render below the parent Epic with type, subnumber, title, and status.

Epic tickets can be assigned to a Calendar day from the ticket row on the Epic
card. Scheduled Epic tickets render on the Calendar as `Epic ticket` cards with
their type, subnumber, parent Epic, status, date, and meta group.

## Calendar Entries

The Calendar can also hold custom entries that are unrelated to any Epic. Use
the standalone entry form in the Calendar view for appointments, one-off work,
or other commitments that should not become Epic tickets. Custom entries store a
title, date, meta group, optional notes, and no Epic link.

Calendar cards distinguish scheduled Epic tickets from custom entries. Meta
group filtering applies to both. Epic, status, and priority filters continue to
target task-like or Epic-linked work and do not hide custom entries just because
they have no Epic.

## Creative Ideas Workflow

The Ideas view is a spacious markdown workspace for exploring novel solutions
before they become execution work. New Ideas and Idea details provide larger
writing areas, markdown preview, status, meta group, linked Epic, tags, and a
promotion path.

Use linked Epics when an Idea should stay as a creative note but remain attached
to a project container. Use `Promote to Idea Ticket` when the Idea should become
an actionable `idea` ticket inside that Epic. The source Idea remains available
for later editing and review after promotion.

## Meta Groups

Meta groups are top-level personal contexts for Epics, tasks, calendar items,
and Ideas. New local states start with Academic, Private, and Work. The Epics
view includes group controls for adding, renaming, and retiring groups, and the
task, Epic, and Idea forms read their group options from saved state rather than
from hard-coded labels.

Renaming a group keeps existing records readable because records store the
stable group id. Retiring a group removes it from new-record pickers while
preserving it on existing Epics, tasks, calendar items, and Ideas. Retired
groups remain visible in filters and record metadata so historical context is
not lost.

## Local Snapshots

Before an import replaces the current state, and before Reset local data clears
the current state, TaskGrid writes a protective snapshot to
`taskgrid.snapshots.v1`. Snapshot writes are local-only browser storage writes;
they do not send data anywhere and do not create files on disk.

Each snapshot stores:

- `reason`: why the snapshot was created, such as `before-import` or
  `before-reset`;
- `origin`: the browser origin that owned the state;
- `createdAt`: the snapshot timestamp;
- `counts`: task, idea, custom calendar entry, epic, group, and epic-stage counts from the prior
  state;
- `state`: the prior TaskGrid state when it could be parsed.

TaskGrid keeps the five most recent snapshots to avoid unbounded `localStorage`
growth. Recent snapshots are listed in the Backup area with timestamp, reason,
origin, and record counts. Restoring a snapshot requires confirmation and first
creates a new protective snapshot of the current state.

## Recovery

If data appears to disappear after switching how TaskGrid is opened, first check
the Storage status origin in the Backup area. `127.0.0.1`, `localhost`,
`file://` URLs, and different ports use separate browser storage. Reopen the app
with the same browser profile and origin that created the missing records.

When a recent local snapshot is available:

1. Open the Backup area.
2. Compare each snapshot's origin, reason, timestamp, and record counts.
3. Use Restore on the snapshot that matches the missing data.
4. Confirm the restore prompt.
5. Check the Inbox, Calendar, Epics, and Ideas views after restore.

Snapshots marked `Raw only` preserve malformed storage text for diagnostics and
cannot be restored directly from the app.

## Operator Safeguards

When validating or implementing TaskGrid changes:

- Never clear user storage unless there is an export or snapshot evidence for
  the current state.
- Prefer test origins, fresh browser profiles, or unused ports for validation.
- Record every manual data reset, import, or restore action in the completion
  report.
- Before testing destructive paths, note the current origin and storage key from
  the Backup area.

## Manual Validation

- Submit each create/edit form with an empty required title or goal and confirm browser validation appears.
- Reset local data and inspect Inbox, Calendar, Epics, and Ideas empty states.
- Temporarily place malformed JSON in `localStorage.taskgrid.state.v1` and confirm the app falls back without crashing.
- Create an epic, task, and idea; link both records to the epic; confirm counts and filters update after refresh.
- Convert an idea to a task and epic more than once; confirm only one linked task and one linked epic exist.
- Confirm Inbox shows one loose, unassigned, unconverted idea and hides it after assignment or conversion.
- Use each Calendar day column's Create Task button; confirm blank or cancelled titles do not create tasks.
- Export a backup, reset data, import the backup, and confirm records return.
- Inspect Inbox, Calendar, Epics, and Ideas at desktop and narrow widths; tab through controls and confirm visible focus.
