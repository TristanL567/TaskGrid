# TG-LINKING-002 Completion Report

status: completed
ticket_id: TG-LINKING-002
role: master-planner-remediation

## Summary

Added manual idea conversion actions from each idea card. Converting to a task or project creates a new linked record while preserving the source idea.

## Changed Files

- `src/app.js`
- `README.md`
- `epics/TG-LINKING/TG-LINKING-002-completion.md`

## Acceptance Coverage

- Convert to Task creates a persisted task with mapped title, notes/body, tags, and linked project.
- Convert to Project creates a persisted project with mapped title, goal/notes, tags, and source idea link.
- Source ideas remain available after conversion.
- Refresh preserves converted records and source ideas through localStorage.

## Verification

- `node --check src\app.js`: passed
- `node --check src\domain.js`: passed
- `node --check src\storage.js`: passed

## Blockers

None.

## Next Recommended Role

validator
