# Platform Spec Entries - MCP Tools F

Platform-specific entries for the platform-specific lane. Batch 156, file 3 of 3: MCP tool groups (share-channels, study-session, system, tasks-organize, tasks-reports). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1745 MCP share channels tools contract

What it does: Shared Material Channels (lh-share/v2) MCP tools. Lets external AI agents create, publish, inspect, verify and merge versioned shared-material channels: decks and courses whose updates propagate to subscribers without overwriting learner state.

Repo placement: `apps/mcp/src/tools/share-channels.ts` (518 lines).

Rules:

- Capabilities: create, publish, inspect, verify, merge.
- Version tag lh-share/v2.
- Updates propagate to subscribers without overwriting learner state.

Acceptance:

- [x] Five channel capabilities exposed
- [x] Learner-state preservation on updates

Baseline: Implemented. Share channels MCP tools shipped.

Dependencies: share-channels repo PLAT-1694 and family (publish PLAT-1693, import PLAT-1691).

Notes: Learner-state preservation on merge is the same invariant the import repo enforces with sourceKey upserts.

### PLAT-1746 MCP study session tool contract

What it does: MCP study session tool. Read-only, and the same pipeline as GET /api/study-session/preview and the CLI, via `runStudySession` from @learning-hub/db. It picks at most 100 cards and returns the review link for exactly that list. It never schedules or reviews anything, so no answer is simulated into history.

Repo placement: `apps/mcp/src/tools/study-session.ts` (32 lines).

Rules:

- Read-only; same pipeline as API preview and CLI via `runStudySession`.
- Picks at most 100 cards; returns the review link for exactly that list.
- Never schedules or reviews; nothing simulated into history.

Acceptance:

- [x] Shared `runStudySession` pipeline
- [x] 100-card pick cap
- [x] No scheduling or review side effects

Baseline: Implemented. Study session MCP tool shipped.

Dependencies: study-session repo PLAT-1698.

Notes: Returning a review link (not performing a review) keeps the tool purely advisory.

### PLAT-1747 MCP system tools contract

What it does: System MCP tools - cross-cutting, already-shared capabilities that needed no SQL migration: full-text search (repos/search), FSRS-6 status/optimizer (repos/fsrs), the starter library, cloud sync, and the random quote (repos/quotes).

Repo placement: `apps/mcp/src/tools/system.ts` (92 lines).

Rules:

- Capabilities: search, FSRS-6 status/optimizer, starter library, cloud sync, random quote.
- Everything delegates to the named shared repos; no new SQL here.

Acceptance:

- [x] Five cross-cutting capabilities over shared repos
- [x] No tool-local SQL

Baseline: Implemented. System MCP tools shipped.

Dependencies: search DISC-1183, fsrs DISC-1167, quotes DISC-1176 repos; starter catalog and cloud sync modules.

Notes: "Needed no SQL migration" is the header's way of saying these tools existed as soon as the repos did.

### PLAT-1748 MCP tasks organize tools contract

What it does: Task organisation MCP tools: tags, projects, sections and counters, over the same repo functions the /api/tasks-tags, -projects, -sections and -counters web handlers run. Failures the web handlers map to 4xx (invalid input, unknown id, duplicate name) come back as `{ ok: false, error }`. Uses core `TaskDomainError` and `dayKeySchema`.

Repo placement: `apps/mcp/src/tools/tasks-organize.ts` (198 lines).

Rules:

- Tags, projects, sections and counters via the same repo functions as the web handlers.
- Web-4xx failures map to `{ ok: false, error }` results.
- Domain errors and day keys typed from core.

Acceptance:

- [x] Four organisation families over shared repo functions
- [x] 4xx-equivalent failures returned as ok:false results

Baseline: Implemented. Tasks organize MCP tools shipped.

Dependencies: tasks repo PLAT-1701; tasks core DISC-1155.

Notes: The ok:false mapping keeps agent callers from throwing on ordinary validation failures.

### PLAT-1749 MCP tasks reports tools contract

What it does: Task reporting MCP tools: saved views, worklog rollup, daily metrics and the finish-day pass, over the same repo functions the /api/tasks-views, -worklog, -metrics and -finish-day web handlers use. Day keys validated via core `dayKeySchema`.

Repo placement: `apps/mcp/src/tools/tasks-reports.ts` (108 lines).

Rules:

- Saved views, worklog rollup, daily metrics and finish-day via the same repo functions as the web handlers.
- Day keys validated with core `dayKeySchema`.

Acceptance:

- [x] Four reporting families over shared repo functions
- [x] Core day-key validation

Baseline: Implemented. Tasks reports MCP tools shipped.

Dependencies: tasks repo PLAT-1701; tasks-rollups PLAT-1700.

Notes: With this group the MCP tools vein is complete: all 32 tool files are specced across batches 155-156.

---

_Batch 156, file 3 of 3. Entries PLAT-1745 through PLAT-1749. Sources: apps/mcp/src/tools heads (share-channels.ts, study-session.ts, system.ts, tasks-organize.ts, tasks-reports.ts), 2026-11-29._
