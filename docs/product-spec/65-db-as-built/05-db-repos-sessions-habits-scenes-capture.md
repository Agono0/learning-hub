# 65.5 Database repositories: sessions, habits, scenes, capture and annotations (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/{sessions,session-notes,habit-plans,scenes,capture-inbox,annotations}.ts` (headers, exported surface, and the bodies cited), `packages/db/src/migrations/{045,046,052,053,054,057,058}-*.ts` and `packages/db/src/sync.ts` (`SKIP_TABLES`). The scenes handler and the habit plan and entries handlers have as-built entries in `50-handlers-as-built/03-scenes-handler.md` and `07-habit-entries-and-plan-handlers.md`; the storage rules below are what those entries do not state. Sessions, session notes, the capture inbox and annotations have no storage entry anywhere. Nothing here was executed; every rule was read in code.

### DBR-141 `repos/sessions.ts`: focus session records

- **Parent / sub-features:** DBR. Parent DBX-109. Siblings DBR-142 to DBR-146.
- **What it does:** Writes, reads, edits and tombstones focus session records, lists them by day and by range, and bulk-deletes a range.
- **Rules and edge cases:**
  1. Every write passes through core `buildSessionRecord` or `applySessionEdit`, so the 60 second discard, the edit window and the correction stamp cannot differ between surfaces (header). A record core refuses comes back as `null` from `insertSessionRecord`; the row is not written.
  2. `insertSessionRecord` generates the id with `crypto.randomUUID()` when the caller sends none, and stamps `createdAt` itself.
  3. Deletes are tombstones (`deleted_at`), so the next sync propagates a removal instead of resurrecting the row.
  4. Rows keep their `taskLabel` copy when the linked task is deleted (rule 7); the link (`taskId`) may point at nothing.
  5. The interruption columns (052) and the scene and habit columns (053, 058) are written from the core record when present and stored as null otherwise, so an older record shape is still insertable.
  6. `deleteSessionRecordsInRange` defers the range rule to core `checkRangeDelete` before deleting anything.
  7. The table is not device-local: session records are shared data (AMB-900 rule 8).
- **Data:** `focus_session_records`.
- **API and events:** `apps/web/src/server/handlers/sessions/route.ts` (`insertSessionRecord`, `listSessionRecords`), plus `metrics/focus/route.ts` and `metrics/streak/route.ts` reading the list (verified).
- **UI:** `apps/web/src/components/focus/FocusLifecycle.tsx` and `SessionHistory.tsx`; `apps/web/src/components/metrics/FocusMetricsSection.tsx` reads the metrics routes.
- **Repo placement:** `packages/db/src/repos/sessions.ts` (243 lines).
- **Dependencies:** core `buildSessionRecord`, `applySessionEdit`, `checkRangeDelete`.
- **Acceptance:**
  - [ ] A session shorter than the discard threshold returns `null` and writes no row.
  - [ ] A delete leaves the row with `deleted_at` set rather than removing it.
  - [ ] Deleting a task leaves the session's `task_label` text intact.
- **Test plan:** exercised through the sessions handler tests; no package file.
- **Sources:** `repos/sessions.ts` header, `insertSessionRecord` (read); exports.
- **Baseline:** [x] shipped.
- **Arabic and RTL:** `local_date` is an ISO date string, so it is script-neutral; labels are stored as given.

### DBR-142 `repos/session-notes.ts`: notes and the end reflection

- **Parent / sub-features:** DBR. Parent DBR-141. Sibling DBR-143.
- **What it does:** Creates, lists, edits and tombstones notes written during a focus session, sets a note's subject, restores a deleted note, and attaches unattached notes to a session.
- **Rules and edge cases:**
  1. Every write passes through core `buildSessionNote`, which enforces the `NOTE_MAX_CHARS` cap and treats a blank body as nothing to save (header).
  2. Deletes are tombstones, so the 10 second undo restores the same row (AMB-2602 rule 4).
  3. A note from a discarded session has a null `session_id` and is kept unattached; `attachNotesToSession` is how it later finds a session.
  4. Nothing here reads or derives anything from the text beyond the user's own search (`noteMatches`, AMB-2606). There is no analysis column.
  5. The subject is validated by core `validateSubject` before it is stored.
- **Data:** `focus_session_notes`.
- **API and events:** `apps/web/src/server/handlers/session-notes/route.ts` (`createSessionNote`) (verified).
- **UI:** `apps/web/src/components/focus/SessionNotes.tsx`, rendered inside `FocusLifecycle.tsx`.
- **Repo placement:** `packages/db/src/repos/session-notes.ts` (164 lines).
- **Dependencies:** DBR-141 (the session a note attaches to), core `buildSessionNote` and `validateSubject`.
- **Acceptance:**
  - [ ] A blank note writes nothing.
  - [ ] A note over the cap is refused by core.
  - [ ] A restore brings back the same row id.
- **Test plan:** `packages/db/tests/session-notes-repo.test.ts`.
- **Sources:** `repos/session-notes.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** note bodies keep their script; the search match is core's.

### DBR-143 `repos/habit-plans.ts`: plans and entries beside the legacy habit tables

- **Parent / sub-features:** DBR. Parent DBX-117. Siblings DBR-144 to DBR-146.
- **What it does:** Reads and writes `habit_plans` and `habit_entries`, and builds the habit context core needs for schedule, streak, repair and stats.
- **Rules and edge cases:**
  1. `habits` and `habit_logs` are untouched. Legacy check-ins are merged in when reading, and a `habit_entries` row for the same day wins over a legacy log (header).
  2. A habit without a `habit_plans` row reads as a daily habit with the defaults; the row is created on the first save.
  3. The unique index on `(habit_id, local_date)` makes one entry per habit per day a database fact. `upsertHabitEntry` relies on it.
  4. Schedule and target patches are validated by core (`validateSchedule`, `validateTarget`) before the write; the repo stores the result.
  5. `local_date` is a date string, never a UTC instant, so a check-in stays on the day the learner marked it.
  6. Both tables are synced.
- **Data:** `habit_plans`, `habit_entries`.
- **API and events:** `habits/[id]/plan/route.ts` (`saveHabitPlan`), `habits/practice-off/route.ts` (verified).
- **UI:** `apps/web/app/habits/page.tsx` with `apps/web/src/components/habits/HabitPlanEditor.tsx` and `HabitInsights.tsx`.
- **Repo placement:** `packages/db/src/repos/habit-plans.ts` (237 lines).
- **Dependencies:** DBX-117 (tables), core `validateSchedule` and `validateTarget`.
- **Acceptance:**
  - [ ] A second entry for the same habit and day replaces the first.
  - [ ] A habit with no plan row reads as daily with defaults.
  - [ ] A legacy log for a day with no entry still counts.
- **Test plan:** `packages/db/tests/habit-plans-repo.test.ts`.
- **Sources:** `repos/habit-plans.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; dates are ISO strings.

### DBR-144 `repos/scenes.ts`: saved ambient scenes

- **Parent / sub-features:** DBR. Parent DBX-108. Siblings DBR-141 to DBR-146.
- **What it does:** Lists, reads, saves and soft-deletes ambient scenes, and installs the built-in scenes once.
- **Rules and edge cases:**
  1. Every write goes through core `validateScene`, so the 64 KB cap and the timer coherence rules apply whichever surface saves (scene screen, import, share).
  2. `ensureBuiltinScenes` installs each built-in from `BUILTIN_SCENES` once, marked `built_in`. It skips a scene whose id already exists, so a user edit to a built-in row survives a re-install.
  3. `saveScene` writes `built_in` only from its `builtIn` option and never changes the flag on an existing row; an update clears a previous tombstone, so re-saving a deleted scene restores it.
  4. Deletes are the `deleted_at` tombstone, which is what sync propagates.
  5. Listing excludes deleted scenes and orders oldest first, so the picker does not reshuffle.
  6. The table is synced (not in `SKIP_TABLES`).
- **Data:** `scenes`.
- **API and events:** `apps/web/src/server/handlers/scenes/route.ts` (`listScenes`, `saveScene`) (verified); route detail in `50-handlers-as-built/03-scenes-handler.md`.
- **UI:** `apps/web/app/scene/page.tsx` with `apps/web/src/components/ambient/SceneSwitcher.tsx` and `MixerPanel.tsx`.
- **Repo placement:** `packages/db/src/repos/scenes.ts` (115 lines).
- **Dependencies:** DBX-108 (table), core `validateScene` and `BUILTIN_SCENES`.
- **Acceptance:**
  - [ ] A scene over the size cap is refused by core.
  - [ ] A deleted scene disappears from the list but keeps its row.
  - [ ] Installing built-ins twice leaves one row per built-in.
- **Test plan:** covered through the scenes handler tests; no package file.
- **Sources:** `repos/scenes.ts` header, `listScenes` (read); exports.
- **Baseline:** [x] shipped.
- **Arabic and RTL:** scene names are free text; the document is opaque JSON.

### DBR-145 `repos/capture-inbox.ts`: triage states over the synced capture table

- **Parent / sub-features:** DBR. Parent DBX-120. Sibling DBR-146.
- **What it does:** Lists the inbox and accepts, defers, discards and restores captures, using the triage columns added by migration 057.
- **Rules and edge cases:**
  1. The four states are 0 new, 1 accepted, 2 deferred, 3 discarded (`CaptureState`). `MAX_DEFER_DAYS` is 30.
  2. Every transition writes the legacy `processed` column in the same UPDATE as `triage_state`: true for states 1, 2 and 3, false for state 0. The legacy HUD list therefore shows exactly the state 0 rows, and `power-tools.ts` (which is not edited) keeps working.
  3. A legacy `processed = true` on a state 0 row reads as accepted with no destination and is not written back. A legacy `processed = false` on a triaged row leaves the state alone: the inbox state is the source of truth for the inbox page.
  4. Every mutation is one transaction. A failed step leaves the capture untouched and returns `{ ok: false, status, error }` instead of throwing, so the HTTP layer only maps the result.
  5. `quick_captures` is a synced table; the triage columns ride along with it.
- **Data:** `quick_captures` (triage columns from DBX-120).
- **API and events:** `capture/items/route.ts` (`listInbox`), `capture/items/[id]/accept/route.ts` (`acceptCapture`) and the sibling action routes (verified).
- **UI:** `apps/web/app/inbox/page.tsx` is the triage screen over the capture routes.
- **Repo placement:** `packages/db/src/repos/capture-inbox.ts` (279 lines).
- **Dependencies:** DBX-120 (the triage columns), `repos/power-tools.ts` (the legacy list the `processed` mirror keeps working).
- **Acceptance:**
  - [ ] Accepting a capture sets state 1 and `processed` true in one statement.
  - [ ] Deferring past 30 days is refused.
  - [ ] A failure returns `ok: false` and leaves the row unchanged.
- **Test plan:** `packages/db/tests/capture-inbox-repo.test.ts`, `capture-triage-migration.test.ts`.
- **Sources:** `repos/capture-inbox.ts` header and `processed` handling (read).
- **Cross-references:** `17-capture/14-inbox-triage.md` (ITG-002, ITG-004, ITG-005).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** capture text is stored as given; the inbox list orders by time.

### DBR-146 `repos/annotations.ts`: highlight review reads and bulk triage

- **Parent / sub-features:** DBR. Parent DBR-141. Sibling DBR-145.
- **What it does:** Lists annotations (highlights joined to their source), applies one bulk triage action, undoes that action, and turns highlights into cards.
- **Rules and edge cases:**
  1. Highlights are device-local rows. There is no trash column, so a bulk "delete" is a reversible discard: `triaged` becomes 2, and "keep" sets it to 1.
  2. One bulk call is bounded by `MAX_BULK_IDS` 1000; over that it throws `RangeError` before touching a row.
  3. The call returns `changed` with each row's previous state and `missing` for ids that do not exist, which is what lets the UI undo exactly what it changed (`undoBulkTriage`).
  4. The whole bulk write is one transaction.
  5. `createCardsFromHighlights` is bounded by `MAX_CARDS_FROM_HIGHLIGHTS` 50, so one request cannot create an unbounded number of cards.
- **Data:** `highlights`, `sources`, `cards`, `decks`.
- **API and events:** `highlights/route.ts`, `highlights/bulk/route.ts`, `highlights/cards/route.ts`, `highlights/export/route.ts` (verified).
- **UI:** `apps/web/app/reading/highlights/page.tsx` renders `apps/web/src/components/reading/HighlightList.tsx`.
- **Repo placement:** `packages/db/src/repos/annotations.ts` (176 lines).
- **Dependencies:** `repos/reading.ts` (highlights and sources), core card creation for `createCardsFromHighlights`.
- **Acceptance:**
  - [ ] 1001 ids throw before any write.
  - [ ] Undo restores exactly the previous triage states.
  - [ ] 51 highlights in one card request are refused.
- **Test plan:** `packages/db/tests/annotations-repo.test.ts`, `highlight-card-link.test.ts`.
- **Sources:** `repos/annotations.ts` header, `bulkTriageAnnotations`, constants (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** highlight text and notes keep their script; ordering comes from the source row.
