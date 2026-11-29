# Core contracts: db repositories G (study session, sync meta, tasks, task rollups, timeline)

Grounded in `packages/db/src/repos/{study-session,sync-meta,tasks,tasks-rollups,timeline}.ts` (read this session).

### DISC-824 Study session repository contract

- **What it does:** repos/study-session.ts (168 lines) is one read-only pipeline for the API, CLI, and MCP: it reads card columns (never content) for every card in scope, runs core's pure selector, then fetches labels for the picked cards only.
- **Repo placement:** `packages/db/src/repos/study-session.ts` over cards, decks, and userSettings with core selectStudySession, parseStudySessionFilter, STUDY_SESSION_LIMITS, and decayFromWeights.
- **Rules:**
  - It never writes a card, a schedule, or a review; the fixed STUDY_SESSION_NOTE tells the user nothing is scheduled for them and the start link opens the real review queue.
  - Reads are bounded by honesty, not just size: if more than STUDY_SESSION_LIMITS.maxScan cards are in scope the request is refused (typed 400 or 422), because sampling would make "no card matched" and "these are the weakest cards" untrue; the user narrows by deck instead.
  - Content is read only for selected cards, via the shared cardLabel from exam-prep; the scan itself touches columns only.
  - The result carries the full audit trail: scanned, excluded, funnel, matched, truncated, noRecallEstimate, decaySource, a fingerprint, assumptions, and a startHref for exactly the picked cards in order.
- **Acceptance:**
  - [ ] An over-limit scope returns the typed refusal with no partial sample.
  - [ ] startHref contains exactly the selected cards in selection order.
- **Baseline:** [x] Implemented: `packages/db/src/repos/study-session.ts` shipped.
- **Dependencies:** DISC-743, DISC-808, PLAT-1030.
- **Cross-references:** PLAT-1698 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Refusing to sample is the contract: a wrong "weakest cards" answer is worse than no answer.

### DISC-825 Sync metadata repository contract

- **What it does:** repos/sync-meta.ts (335 lines) persists device-local cloud sync configuration, the device roster, and deletion tombstones for distributed multi-device LWW sync.
- **Repo placement:** `packages/db/src/repos/sync-meta.ts` over raw SQL through RawSqliteHandle (works on both drivers, like share-channels).
- **Rules:**
  - SECRET_CONFIG_KEYS (accessToken, refreshToken, token, password, clientSecret) are masked by getSyncConfig when maskSecrets is set; secrets never leave the device through a read API.
  - Provider kinds are exactly none, dropbox, github, gdrive, or webdav.
  - The device roster records per-device lastPushAt, lastPullAt, and lastRevision.
  - Tombstones record tableName, recordKey, and deletedAt; they are the deletion signal LWW sync replays (DISC-461).
- **Acceptance:**
  - [ ] A masked config read shows no secret values.
  - [ ] A tombstone round-trips table, key, and deletion time.
- **Baseline:** [x] Implemented: `packages/db/src/repos/sync-meta.ts` shipped.
- **Dependencies:** DISC-461, LSYN-250, PLAT-1327.
- **Notes:** This module is lane-adjacent to 26's sync surface: the config and roster live here, the transport contracts in the LSYN family.

### DISC-826 Tasks repository contract

- **What it does:** repos/tasks.ts (2002 lines) is the task persistence layer over the whole task_* schema batch, shared by web handlers, MCP tools, and the CLI.
- **Repo placement:** `packages/db/src/repos/tasks.ts`, with all domain logic (createTask, updateTask, completeTask, reopenTask, duplicateTask, moveTo, bulkApply, planArchivePass, recomputeTaskTime, mergeTimeLogs) in core.
- **Rules:**
  - Row-model bridging: task_items rows map onto the core TaskItem with tagIds denormalized from task_item_tags; reads aggregate, writes split.
  - Relative reminders decode the real task_reminders.offset_ms column, with a legacy fallback to the pre-034 string encoding in remind_at so rows written before that migration keep resolving (shipped migrations are not rewritten).
  - Sections unassign on delete: removing a task_sections row clears section_id on its tasks rather than dangling the reference.
  - SQLite foreign keys are off by default, so the repo owns referential integrity: parent, project, tag, and repeat-config existence is checked before writes, and deletes cascade to dependent rows.
  - timeSpentOnDay is always re-derived from task_time_logs through core mergeTimeLogs, never patched by hand, so corrections and out-of-order ticks converge deterministically.
  - Every multi-row write is one synchronous withTransaction; nested calls reuse the caller's connection and stay inside its transaction.
- **Acceptance:**
  - [ ] A pre-034 reminder row still resolves its offset.
  - [ ] Deleting a section leaves its tasks unassigned, not orphaned.
  - [ ] A hand-patch to timeSpentOnDay cannot survive the next re-derivation.
- **Baseline:** [x] Implemented: `packages/db/src/repos/tasks.ts` shipped.
- **Dependencies:** DISC-449, DISC-703, PLAT-1236.
- **Cross-references:** PLAT-1701 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header cites the repo's S3-10, S3-15, and S3-16..S3-19 ticket numbers as its own planning references, recorded descriptively.

### DISC-827 Task rollups repository contract

- **What it does:** repos/tasks-rollups.ts (65 lines) holds the read-side task rollups shared by the CLI and MCP: the worklog and the finish-day pass.
- **Repo placement:** `packages/db/src/repos/tasks-rollups.ts`, composing listTimeLogs, getTaskItem, listTaskItems, sumTimeLogs, and runArchivePass from the tasks repo.
- **Rules:**
  - worklogRollup aggregates per-day and per-task tracked time between two YYYY-MM-DD days inclusive; per-day sorts ascending, per-task sorts by total descending, and missing task titles degrade to null.
  - finishDay reports what was completed that day, total tracked time, what is still open and due that day (date-only dues), then runs the archive pass and returns its archived, promoted, and restored ids.
  - The web handlers compute the same shapes inline for /api/tasks-worklog and /api/tasks-finish-day; the shapes must agree.
- **Acceptance:**
  - [ ] Rollup totals equal the sum of the underlying time logs.
  - [ ] finishDay's archive section reflects one archive pass, run once.
- **Baseline:** [x] Implemented: `packages/db/src/repos/tasks-rollups.ts` shipped.
- **Dependencies:** DISC-826, PLAT-1156.
- **Notes:** The header names the two web endpoints that duplicate these shapes, recorded descriptively; the rollup module is the CLI and MCP address for them.

### DISC-828 Activity timeline repository contract

- **What it does:** repos/timeline.ts (142 lines) is one merged, read-only activity stream over the append-only ledgers (xp_events, revlog, friction_events, forest_plots, study_coin_ledger) plus focus sessions.
- **Repo placement:** `packages/db/src/repos/timeline.ts`, a query-only module over existing fact tables.
- **Rules:**
  - No new writes: the timeline is a query over facts that already exist, which keeps it honest and free.
  - Entry kinds are exactly review, xp, focus, tree, coin, friction, achievement, goal, habit.
  - Focus XP folds into the focus_sessions entry (one row per session, not two); other XP events label by source with humanized codes (snake case, all underscores).
  - getActivityTimeline reads the last N days (default 14), newest first, capped (default 60); each source table read is individually try-guarded so a missing or empty table degrades that kind, not the stream.
- **Acceptance:**
  - [ ] A focus session produces one entry, not a session entry plus an XP entry.
  - [ ] An empty ledger table never fails the whole timeline.
- **Baseline:** [x] Implemented: `packages/db/src/repos/timeline.ts` shipped.
- **Dependencies:** DISC-449, PLAT-1328.
- **Cross-references:** PLAT-1702 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Because it writes nothing, the timeline can never disagree with the ledgers; it is a view with a formatter.
