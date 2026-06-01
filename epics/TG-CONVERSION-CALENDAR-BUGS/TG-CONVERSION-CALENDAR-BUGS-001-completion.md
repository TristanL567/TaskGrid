# TG-CONVERSION-CALENDAR-BUGS-001 Completion

status: completed

summary:
- Idea conversion now records `convertedToTaskId` and `convertedToProjectId` metadata on the source idea.
- Conversion is idempotent: repeated clicks reuse the existing created task/project instead of creating duplicates.
- Conversion routes to Inbox for tasks and Projects for projects so the result is visible.

verification:
- `node --check src\app.js` passed.
- `node --check src\domain.js` passed.
- `node --check src\storage.js` passed.
- Source validation confirmed conversion handlers create or reuse target records and store conversion metadata on the source idea.

changed_files:
- src/app.js

residual_risks:
- Project conversion routes to the Projects board, but there is no project detail dialog to focus a specific project.
