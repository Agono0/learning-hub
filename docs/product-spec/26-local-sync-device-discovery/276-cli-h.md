# Device & Sync Spec Entries - CLI H

Device-sync lane entries for local-sync and device-discovery concerns. Batch 159, file 2 of 3: CLI commands (share-channels, study-session, tasks-organize, tasks-reports, tasks). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1251 CLI share channels command contract

What it does: Shared Material Channels (lh-share/v2) CLI command. Recorded subcommands: create (create a channel manifest from --data/--file/stdin), publish (publish a new version of a channel), apply (merge a channel version into local items), verify (verify manifest checksums), and the remainder of the channel management surface.

Repo placement: `apps/cli/src/commands/share-channels.ts` (771 lines).

Rules:

- create/publish/apply/verify with bounded manifest inputs.
- Version tag lh-share/v2.

Acceptance:

- [x] Recorded channel grammar with bounded inputs
- [x] Checksum verification subcommand

Baseline: Implemented. Share channels CLI command shipped.

Dependencies: share-channels repo PLAT-1694; MCP share-channels PLAT-1745.

Notes: verify-from-terminal gives hosts a checksum audit without opening the app.

### DISC-1252 CLI study session command contract

What it does: `study-session` CLI command: pick a bounded set of cards by deck, tag, state, lapses, due window and estimated recall. Read-only: it never schedules or reviews anything. Uses the same pipeline as GET /api/study-session/preview and the MCP study_session_preview tool (repos/study-session.runStudySession). Assumptions print under the list.

Repo placement: `apps/cli/src/commands/study-session.ts` (114 lines).

Rules:

- Selection filters: deck, tag, state, lapses, due window, estimated recall.
- Read-only shared pipeline; assumptions printed.

Acceptance:

- [x] Six-dimension card selection over the shared pipeline
- [x] No scheduling or review side effects

Baseline: Implemented. Study-session CLI command shipped.

Dependencies: study-session repo PLAT-1698; MCP study-session PLAT-1746.

Notes: The six selection dimensions are the full filter set of the preview API.

### DISC-1253 CLI tasks organize command contract

What it does: Task organisation CLI: tags, projects, sections and counters, over the same repo functions the /api/tasks-tags, -projects, -sections and -counters web handlers run. Recorded grammar: `task-tags [list | add "<name>" [--color c] | rm <id> | set <taskId> [tagId ...]]`, `task-projects [list | add "<title>" [--color c] [--backlog] | archive <id> | restore <id> | rm <id>]`, continuing across sections and counters.

Repo placement: `apps/cli/src/commands/tasks-organize.ts` (292 lines).

Rules:

- Four families with full lifecycle grammar (add/archive/restore/rm for projects).
- Same repo functions as the web handlers.

Acceptance:

- [x] Recorded task-tags/task-projects grammar over shared repos
- [x] Archive/restore lifecycle for projects

Baseline: Implemented. Tasks organize CLI shipped.

Dependencies: tasks repo PLAT-1701; MCP tasks-organize PLAT-1748.

Notes: Archive/restore parity with the web keeps project lifecycle identical across hosts.

### DISC-1254 CLI tasks reports command contract

What it does: Task reporting CLI: saved views, worklog, daily metrics and the finish-day pass, over the same repo functions the /api/tasks-views, -worklog, -metrics and -finish-day web handlers use. Recorded grammar: `task-views [list | add "<name>" [--kind kanban|eisenhower|custom] | rm <id>]`, `worklog [--from YYYY-MM-DD] [--to YYYY-MM-DD]` (default: last 7 days), continuing across metrics and finish-day.

Repo placement: `apps/cli/src/commands/tasks-reports.ts` (215 lines).

Rules:

- View kinds constrained to kanban/eisenhower/custom.
- Worklog defaults to the last 7 days.
- Same repo functions as the web handlers.

Acceptance:

- [x] Recorded task-views/worklog grammar
- [x] 7-day default worklog window

Baseline: Implemented. Tasks reports CLI shipped.

Dependencies: tasks repo PLAT-1701, tasks-rollups PLAT-1700; MCP tasks-reports PLAT-1749.

Notes: The 7-day default matches the worklog rollup's usual window.

### DISC-1255 CLI tasks command contract

What it does: `tasks` CLI command - the task manager over the shared tasks repository (repos/tasks), the same functions the web /api/tasks* handlers run. Recorded grammar: `tasks list [--project <id>|inbox] [--all] [--limit N]`, `tasks add "<title>" [--project <id>] [--priority none|low|medium|high] [--due YYYY-MM-DD]`, continuing across the task management surface.

Repo placement: `apps/cli/src/commands/tasks.ts` (186 lines).

Rules:

- Same repo functions as the web /api/tasks* handlers.
- Priority constrained to none/low/medium/high; due dates as YYYY-MM-DD.

Acceptance:

- [x] Recorded tasks list/add grammar over the shared repo
- [x] Priority and due-date flag constraints

Baseline: Implemented. Tasks CLI command shipped.

Dependencies: tasks repo PLAT-1701; tasks core DISC-1155.

Notes: With this file the CLI commands vein is complete: all 37 command files plus entry/flags/input/registry/ui are specced across batches 157-159.

---

_Batch 159, file 2 of 3. Entries DISC-1251 through DISC-1255. Sources: apps/cli/src/commands heads (share-channels.ts, study-session.ts, tasks-organize.ts, tasks-reports.ts, tasks.ts), 2026-11-29._
