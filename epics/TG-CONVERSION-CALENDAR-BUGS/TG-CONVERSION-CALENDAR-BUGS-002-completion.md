# TG-CONVERSION-CALENDAR-BUGS-002 Completion

status: completed

summary:
- Inbox now shows only loose ideas: ideas without a project and without conversion metadata.
- Inbox defensively deduplicates mixed task/idea cards by type and id.
- Assigned or converted ideas remain available in Ideas but no longer clutter Inbox.

verification:
- `node --check src\app.js` passed.
- `node --check src\domain.js` passed.
- `node --check src\storage.js` passed.
- Source validation confirmed Inbox filters ideas through `isLooseInboxIdea()` and deduplicates rendered mixed items by type/id.

changed_files:
- src/app.js

residual_risks:
- The Ideas library remains the complete archive by design.
