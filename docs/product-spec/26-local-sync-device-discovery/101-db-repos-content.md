# Database repositories: reminders, images, search, notes, tasks

**Status:** reachable - `packages/db/src/repos/images.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{reminders,images,search,notes,tasks}.ts` (headers and interfaces read this session).

### DISC-384 Reminders repository and dispatch audit trail

- **What it does:** repos/reminders.ts persists reminder preferences, aggregates the learning facts the planner needs (cards, revlog, streaks, XP, exam dates, friction events, ideas), and keeps the append-only audit trail for dispatched notifications and user clicks.
- **Repo placement:** `packages/db/src/repos/reminders.ts`.
- **Rules:**
  - Planning math stays in core: `planReminders`, the settings schema, and the `ReminderKind`/`UserFacts` types come from `@learning-hub/core/reminders`; the repo only loads facts and persists outcomes.
  - `getOrCreateUserSettings` returns the singleton settings row with id `default`, inserting it when missing, so no caller ever handles a absent-settings case.
  - The fact aggregate spans cards, courses, examDates, frictionEvents, ideas, revlog, pushSubscriptions, streaks, userSettings, and xpEvents; adding a fact means joining here, not re-querying in handlers.
  - Live streak state comes from core's `liveStreak`, not a stored counter, so a streak displayed in a reminder can never disagree with the streak screen.
  - Dispatch and click rows (`reminder_log`, `reminder_clicks`) are append-only; they are the audit trail behind the dispatcher's honesty rule and are never rewritten.
  - An open focus session (via `getOpenFocusSession`) is part of the fact set, so reminder logic can respect an active lock.
- **Acceptance:**
  - [ ] A fresh database returns usable settings from `getOrCreateUserSettings` without any seed.
  - [ ] The planner output for a fixed fact set is identical when computed through the repo and directly in core.
  - [ ] Every dispatched reminder and every click each produce exactly one append-only row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/reminders.ts` shipped.
- **Dependencies:** DISC-369 (row limits), DISC-382 (the policy layer above dispatch), PLAT-934 (the focus state the facts include).
- **Notes:** All list-style reads apply `rowLimit`; the fact aggregate is the one place new reminder inputs are wired.

### DISC-385 Image registry and dual storage contract

- **What it does:** repos/images.ts is the registry for card images and occlusion cards: rows keyed by auto-increment id and by stored filename, with the image bytes either inline or on disk depending on the host.
- **Repo placement:** `packages/db/src/repos/images.ts`; the fs-backed layout is DISC-373.
- **Rules:**
  - Stored filenames are `UUID.ext`; lookups by filename (`getImageByFilename`) and by id (`getImage`) are both exact-match, single-row reads.
  - The registry row carries `mime` and optionally inline `data`; hosts that store bytes elsewhere (the fs image store on Node) leave `data` null and resolve bytes through the filename.
  - Tauri targets use the DB-backed store only, because the fs layer is shimmed to fail loudly in the webview (PLAT-931); there is no third storage mode.
  - List reads apply `rowLimit` (DISC-369); image enumeration is never unbounded.
  - The registry does no transcoding or validation of image content; `mime` is caller-supplied metadata.
- **Acceptance:**
  - [ ] `getImageByFilename` returns the same row as `getImage` for the registry's id.
  - [ ] A row created with null `data` round-trips with null `data` (fs-store mode).
  - [ ] A Tauri build never calls the fs image store (any attempt throws through the shim).
  - [ ] Listing images on a large registry respects the configured row limit.
- **Baseline:** [x] Implemented: `packages/db/src/repos/images.ts` shipped.
- **Dependencies:** DISC-369, DISC-373, PLAT-931.
- **Notes:** Occlusion cards reference the same registry; there is no separate occlusion image store.

### DISC-386 Global FTS5 search with LIKE fallback

- **What it does:** repos/search.ts provides whole-knowledge-base search over 17 content kinds through FTS5 shadow tables, degrading to LIKE queries when FTS5 is unavailable (for example a wasm build compiled without it), and it is strictly read-only.
- **Repo placement:** `packages/db/src/repos/search.ts`.
- **Rules:**
  - The searchable kinds are the fixed `SearchKind` union: note, card, lesson, highlight, idea, journal, quote, source, project, mindmap, canvas, palace, goal, habit, capture, sq3r, and chat; `SEARCH_KINDS` exports the same list for UI filters.
  - FTS5 coverage was built by migrations 003 (notes, cards, lessons, highlights, ideas) and 018 (journal, quotes, reading sources, projects, mindmaps, canvases, palaces, WOOP goals, habits, captures, SQ3R sessions, tutor/feynman chats); the shadow tables are maintained by migrations and triggers, never by this repo.
  - The repo is read-only: no search code path inserts, updates, or deletes content or shadow rows.
  - When FTS5 is missing, the same queries fall back to LIKE matching so search degrades instead of erroring; results may be poorer but the feature never disappears per-build.
  - The fallback decision is runtime capability detection, not a build flag, so one binary serves both cases.
- **Acceptance:**
  - [ ] A search across all kinds returns hits from both the 003 and 018 migration cohorts.
  - [ ] On a sqlite build without FTS5, the same query returns LIKE-based results instead of throwing.
  - [ ] `SEARCH_KINDS` and the `SearchKind` union list exactly the same 17 kinds.
  - [ ] A search run performs no writes (verified by transaction-log inspection or trigger audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/search.ts` shipped.
- **Dependencies:** DISC-368 (the migrations that build the shadow tables).
- **Notes:** Keeping shadow-table maintenance in migrations is what makes the read-only rule enforceable here.

### DISC-387 Notes repository and Zettelkasten linking

- **What it does:** repos/notes.ts implements the note catalog with bi-directional wikilinks, backlinks, and bullet outliner bookkeeping, following Luhmann's slip-box model; all parsing comes from core so every host links notes identically.
- **Repo placement:** `packages/db/src/repos/notes.ts`.
- **Rules:**
  - Link parsing is core-only: `wikilinkParse`, `extractBacklinks`, `parseBullets`, and `bulletSyncPlan` come from `@learning-hub/core`; the repo persists their output, never re-parses.
  - `supertag` is a closed set: BIBLIDEF, DEFINITION, THEOREM, PERSON, BOOK, CORNELL, or null; other values are rejected at the input boundary.
  - `status` is a closed set: inbox, project, area, resource, archive; there is no free-form status.
  - Deletes write a `recordDeletionTombstone` and records carry `computeRecordNaturalKey`, so note deletion and identity survive sync merges (DISC-358).
  - Multi-row writes (note plus bullets plus links) run in one `withTransaction`, so a note can never exist with half its links.
  - `NoteDetail` returns the note, its bullets, its links, and computed backlinks together; handlers must not assemble these piecemeal.
- **Acceptance:**
  - [ ] Creating a note with wikilinks produces the corresponding `note_links` rows in the same transaction.
  - [ ] Deleting a note leaves a tombstone that a sync merge honors on peers.
  - [ ] An invalid supertag string is rejected before any write.
  - [ ] Renaming a linked title updates the backlink computation without manual relinking.
- **Baseline:** [x] Implemented: `packages/db/src/repos/notes.ts` shipped.
- **Dependencies:** DISC-358, DISC-374, DISC-369.
- **Notes:** The Zettelkasten principles (Luhmann 1981) cited in the header explain why links are bidirectional and dense; do not "simplify" backlinks away.

### DISC-388 Tasks repository bridging rules

- **What it does:** repos/tasks.ts is the single persistence layer over the whole `task_*` schema batch, shared by web handlers, MCP tools, and the CLI, and it owns the impedance-matching rules between the core task model and the relational rows.
- **Repo placement:** `packages/db/src/repos/tasks.ts` (schema batch 031/032, extended by 034).
- **Rules:**
  - `tagIds` are denormalized: `task_item_tags` stores link rows while the core `TaskItem` carries id arrays; reads aggregate, writes split. No caller may hand-assemble either direction.
  - Relative reminders store their offset in `task_reminders.offset_ms` (migration 034) with `remind_at` kept NOT NULL as `''`; `reminderFromRow` decodes the column and falls back to the pre-034 string encoding so old rows keep resolving.
  - Deleting a section unassigns its tasks rather than leaving a dangling `section_id`; repeat-config titles persist in `task_repeat_cfgs.title` and are null when unnamed.
  - Referential integrity is app-owned: SQLite FK enforcement is off by default in this schema batch, so the repo checks parent/project/tag/repeat-cfg existence before writes and cascades deletes to dependent rows.
  - `timeSpentOnDay` is always re-derived from `task_time_logs` via core's `mergeTimeLogs`, never patched by hand, so corrections and out-of-order ticks converge deterministically.
  - Multi-row writes are one synchronous `withTransaction`; functions accepting `database?` reuse the caller's connection so nested calls stay inside the caller's transaction.
- **Acceptance:**
  - [ ] A task written with tags reads back with the same tag id set (split-then-aggregate round trip).
  - [ ] A pre-034 reminder row with the legacy string encoding still resolves to its offset.
  - [ ] Deleting a section leaves zero rows referencing its id.
  - [ ] Writing with a nonexistent project id fails before any row is written.
  - [ ] Manually editing nothing, `timeSpentOnDay` always equals the merge of the item's time logs.
- **Baseline:** [x] Implemented: `packages/db/src/repos/tasks.ts` shipped.
- **Dependencies:** DISC-374, DISC-369, DISC-384 (reminder rows these tasks feed).
- **Notes:** The header's bridging list is the authority for these rules; extend it when a new model/row mismatch appears rather than special-casing in handlers.
