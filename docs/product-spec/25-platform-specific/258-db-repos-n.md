# Platform Spec Entries - DB Repositories N

Platform-specific entries for the platform-specific lane. Batch 150, file 3 of 3: packages/db repositories (tasks-rollups, tasks, timeline, visual, workload). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1700 Tasks rollups contract

What it does: Read-side task rollups shared by the CLI and MCP. The header notes the web handlers `/api/tasks-worklog` and `/api/tasks-finish-day` compute the same shapes inline. Built by composing the tasks repository primitives (`getTaskItem`, `listTaskItems`, `listTimeLogs`, `runArchivePass`, `sumTimeLogs`). Exposes `WorklogRollup` with a `from` field.

Repo placement: `packages/db/src/repos/tasks-rollups.ts` (65 lines).

Rules:

- Rollups compose tasks-repo primitives only; no direct schema access.
- Shared by CLI and MCP; the web handlers compute the same shapes inline (recorded descriptively).

Acceptance:

- [x] Rollups composed from tasks repo primitives
- [x] `WorklogRollup` shape exported
- [x] CLI/MCP sharing recorded with the web-inline caveat

Baseline: Implemented. Tasks rollups shipped in packages/db.

Dependencies: tasks repository PLAT-1701.

Notes: The web-inline caveat is a known divergence risk the header records honestly.

### PLAT-1701 Tasks repository contract

What it does: Tasks repository - the Super Productivity-parity persistence layer (the header cites S3-15, recorded descriptively). One module over the whole `task_*` schema batch (migrations 031/032) so web handlers, MCP tools and the CLI share every query. Bridging rule: `task_items` rows map onto the core `TaskItem` with `tagIds` denormalized from `task_item_tags`. The largest repository at 2,002 lines.

Repo placement: `packages/db/src/repos/tasks.ts` (2,002 lines).

Rules:

- One module over the whole `task_*` schema batch so every host shares every query.
- Row-to-model bridge: `task_items` rows map to core `TaskItem`; `tagIds` denormalize from `task_item_tags`.
- Schema batch migrations 031/032 described as-is, never renumbered.

Acceptance:

- [x] Whole `task_*` schema covered by one module
- [x] `TaskItem` bridge with `tagIds` denormalized from `task_item_tags`
- [x] Shared by web handlers, MCP tools and CLI

Baseline: Implemented. Tasks repository shipped in packages/db.

Dependencies: tasks core DISC-1155; tasks route DISC-840; migrations 031/032.

Cross-references: Duplicate of DISC-826 (canonical) for the same subject.

Notes: Denormalized `tagIds` on read keeps the core model clean while the schema stays relational.

### PLAT-1702 Activity timeline repository contract

What it does: Activity timeline - one merged, read-only stream over the append-only ledgers (`xp_events`, `revlog`, `friction_events`, `forest_plots`, `study_coin_ledger`) plus focus sessions. No new writes: the timeline is a query over facts that already exist, which keeps it honest and free.

Repo placement: `packages/db/src/repos/timeline.ts` (142 lines).

Rules:

- Merged read-only stream over the five listed append-only ledgers plus focus sessions.
- No writes of any kind: the timeline is a query over existing facts.

Acceptance:

- [x] Merged stream over xp_events, revlog, friction_events, forest_plots, study_coin_ledger plus focus sessions
- [x] Read-only

Baseline: Implemented. Activity timeline shipped in packages/db.

Dependencies: timeline route DISC-886; the five ledger tables as sources.

Cross-references: Duplicate of DISC-828 (canonical) for the same subject.

Notes: Because the timeline writes nothing, it can never disagree with the ledgers it merges.

### PLAT-1703 Visual repository contract

What it does: Visual Learning repository - mind-maps, batch occlusion card generation, and handwritten review attempt storage. Occlusion expansion uses core `expandOcclusionToCards`.

Repo placement: `packages/db/src/repos/visual.ts` (259 lines).

Rules:

- Persists mind-maps, batch-generated occlusion cards and handwritten review attempts.
- Batch occlusion generation goes through core `expandOcclusionToCards`.

Acceptance:

- [x] Mind-maps, occlusion cards and handwritten attempts persist
- [x] Core `expandOcclusionToCards` used for batch generation

Baseline: Implemented. Visual repository shipped in packages/db.

Dependencies: visual core PLAT-1663; mindmap route DISC-925.

Cross-references: DISC-528 pins the test file.

Notes: Handwritten attempt storage is what lets the stroke-grading surface review past attempts.

### PLAT-1704 Workload repository contract

What it does: Workload repository - the unsuspended-card workload projection and the transactional due-date shifts that the forecast / balance / catch-up tools on every host (MCP `workload_balance`, CLI `workload`) share. One definition, every host: the header records that the MCP tool and CLI command previously carried verbatim duplicates of the card select and of the two due-shift transactions (`balanceWorkload` / `catchUpBacklog` outputs written row by row) before centralizing.

Repo placement: `packages/db/src/repos/workload.ts` (77 lines).

Rules:

- Projection is over unsuspended cards.
- Due-date shifts are transactional and shared by every host's forecast/balance/catch-up tools.
- `balanceWorkload` and `catchUpBacklog` write their outputs transactionally, one definition.

Acceptance:

- [x] Unsuspended-card workload projection shared across hosts
- [x] Transactional due-date shifts for balance and catch-up
- [x] Single definition replacing per-host duplicates (recorded descriptively)

Baseline: Implemented. Workload repository shipped in packages/db.

Dependencies: workload core PLAT-1666; MCP workload_balance tool and CLI workload command as consumers.

Cross-references: Duplicate of DISC-830 (canonical) for the same subject.

Notes: Transactional shifts matter: a half-applied rebalance would corrupt due dates, so the shift is all-or-nothing.

---

_Batch 150, file 3 of 3. Entries PLAT-1700 through PLAT-1704. Sources: packages/db/src/repos heads (tasks-rollups.ts, tasks.ts, timeline.ts, visual.ts, workload.ts), 2026-11-29._
