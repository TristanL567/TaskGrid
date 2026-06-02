# TG-EPIC-PIPELINE-002 Pipeline Board Notes

## Epic Layer

Epics remain the metaproject layer. The board uses one visible Epic-layer box
above the pipeline and renders each Epic as a card in a stage column.

## Pipeline Stages

- Intake
- Shaping
- Ready
- Building
- Validation
- Done
- Parked

Legacy stages are mapped into these columns during storage normalization.

## Subordinate Items

Each Epic owns a local `items` array. Items have:

- `type`: `user-story`, `bug`, `feature`, or `idea`;
- `sequence`: the parent-local integer order;
- `subnumber`: the Epic-relative label, such as `E-1.1`;
- `title`;
- `status`.

Idea-type Epic items are subordinate work items and remain separate from the
broader Ideas library.
