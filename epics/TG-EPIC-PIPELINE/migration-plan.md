# TG-EPIC-PIPELINE-001 Migration Plan

## Scope

This ticket migrates TaskGrid's user-facing project-development container from
Projects to Epics while preserving existing local data.

## Data Model

- `epics` is the canonical project-development container collection.
- Legacy `projects` records are normalized into `epics` during storage load.
- Saved state keeps `projects` as a compatibility alias so older backups,
  snapshots, and existing app paths continue to work.
- `epicStages` is the canonical stage list, with `projectStages` retained as a
  compatibility alias.

## Link Compatibility

Existing tasks and ideas may still contain a `project` text field. During
normalization, the app mirrors that text to `epic` and keeps `project` populated,
so existing links continue to resolve against Epic titles.

## Ticket Taxonomy

- `user-story`: a specific need.
- `bug`: a defect.
- `feature`: an enhancement.
- `idea`: a novel solution.

The Ideas library remains separate from idea-type Epic tickets.
