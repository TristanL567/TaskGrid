# TG-PROJECTS-UX-001 Completion

status: completed

summary:
- Projects board now uses the full workspace by default.
- New Project form toggles a form-open layout state only while visible.
- Kanban columns are slightly wider and horizontally scannable without clipping the board container.

verification:
- node --check src\app.js: passed
- node --check src\domain.js: passed
- node --check src\storage.js: passed
- Browser validation: Projects board uses the workspace when closed, New Project opens a form-visible layout, and Cancel returns the board to full width with no console errors.

changed_files:
- src/app.js
- styles/app.css

residual_risks:
- Visual density may need tuning after many real projects are added.
