# Db test contracts: reminders, retrieval and forgetting, visual, SP tasks

Grounded in `packages/db/tests/{reminders-repo,retrieval-forgetting-repo,retrieval-repo,visual-repo,sp-tasks-repos}.test.ts` (read this session).

### DISC-525 Reminders repository contract

- **What it does:** tests/reminders-repo.test.ts (120 lines) pins the reminders repository: settings, send logging, click recording, and the user-facts collector.
- **Repo placement:** `packages/db/tests/reminders-repo.test.ts` over `src/repos/reminders.ts`.
- **Rules:**
  - `getReminderSettings` returns the user's reminder policy with defaults for anything unset.
  - `logReminderSent` and `recordReminderClick` are append-only records; the engagement stats derive from them.
  - `collectUserFacts` gathers the facts reminder copy can reference (focus sessions among them) in one read.
  - Day bucketing uses the shared `dayKey` from `@learning-hub/core`, so reminder stats agree with every other day-bucketed surface.
- **Acceptance:**
  - [ ] Unset settings return defaults.
  - [ ] Sends and clicks append, never rewrite.
  - [ ] Day boundaries match `dayKey` semantics.
- **Baseline:** [x] Implemented: `packages/db/tests/reminders-repo.test.ts` shipped.
- **Dependencies:** DISC-517 (notification pacing), DISC-460.
- **Cross-references:** Test-side pair of PLAT-1316 (canonical repository entry); DISC-1179 is a duplicate repository entry.
- **Notes:** Reminder effectiveness is measured from the append-only log; editable stats would measure nothing.

### DISC-526 Retrieval-induced forgetting repository contract

- **What it does:** tests/retrieval-forgetting-repo.test.ts (212 lines) pins the RIF surface: dismissed cards, the dismissal cap, and the audit list.
- **Repo placement:** `packages/db/tests/retrieval-forgetting-repo.test.ts` over the retrieval-forgetting repo.
- **Rules:**
  - `dismissRifCard` marks a card dismissed from the RIF queue; dismissals are recorded, not silent.
  - The dismissal pool is capped at `RIF_MAX_DISMISSED`; exceeding it raises `RifLimitError`, a typed error the UI maps to guidance.
  - `listRifDismissed` returns the current dismissal pool; `listRifAudits` returns the audit trail of RIF decisions.
  - Dismissed cards remain in their decks; RIF dismissal affects the RIF surface only, never scheduling.
- **Acceptance:**
  - [ ] The cap fires exactly at `RIF_MAX_DISMISSED`.
  - [ ] Every dismissal appears in the audit list.
  - [ ] A dismissed card's FSRS state is untouched.
- **Baseline:** [x] Implemented: `packages/db/tests/retrieval-forgetting-repo.test.ts` shipped.
- **Dependencies:** DISC-460; typed limit errors as in DISC-505 and DISC-507.
- **Notes:** The cap keeps the dismissal pool a decision queue rather than a landfill.

### DISC-527 Retrieval coverage repository contract

- **What it does:** tests/retrieval-repo.test.ts (168 lines) pins the "Read but never tested" panel: `listUntestedMaterial` returns sources and notes that have content but zero linked cards, most-recently-opened first, capped.
- **Repo placement:** `packages/db/tests/retrieval-repo.test.ts` over the retrieval-coverage repo.
- **Rules:**
  - Coverage means linked cards; the suite covers every link-back path: `cards.source = 'sq3r:<id>'`, `highlights.card_id`, `cards.note_id`, and minted `note_bullets.card_id`.
  - A source or note with content but no linked card through any path appears in the panel; one with any link does not.
  - Ordering is most-recently-opened first; the list is capped so the panel stays a work queue.
  - The query runs against a real temp database through initDb, so the link paths are verified at the SQL level.
- **Acceptance:**
  - [ ] Each of the four link paths removes an item from the panel.
  - [ ] An item with content and no links appears.
  - [ ] The list respects its cap and recency order.
- **Baseline:** [x] Implemented: `packages/db/tests/retrieval-repo.test.ts` shipped.
- **Dependencies:** DISC-524, DISC-516.
- **Cross-references:** Test-side pair of DISC-1182 (canonical implementation entry).
- **Notes:** This panel is the loop-closer between reading and retrieval practice; missing a link path would hide real gaps.

### DISC-528 Visual repository contract

- **What it does:** tests/visual-repo.test.ts (159 lines) pins mindmaps and card attempt images: CRUD, import errors, and latest-image reads.
- **Repo placement:** `packages/db/tests/visual-repo.test.ts` over `src/repos/visual.ts`.
- **Rules:**
  - Mindmaps: `createMindmap`, `deleteMindmap`; a failed import raises `MindmapImportError`, a typed error, never a partial write.
  - Card attempt images live in `cardAttemptImages`; `getLatestCardAttemptImage` returns the newest for a card attempt.
  - Images link to cards and attempts by id; deleting a card cascades its attempt images (DISC-461 doctrine).
  - Mindmap payloads round-trip exactly; the repo does not normalize away user structure.
- **Acceptance:**
  - [ ] A bad mindmap payload raises MindmapImportError with nothing written.
  - [ ] Latest-image reads return the newest attempt image.
  - [ ] Card deletion cascades attempt images.
- **Baseline:** [x] Implemented: `packages/db/tests/visual-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461.
- **Cross-references:** Test-side pair of PLAT-1703 (canonical implementation entry).
- **Notes:** Typed import errors let the studio UI show what was wrong with a file instead of a generic failure.

### DISC-529 SP tasks core repository contract

- **What it does:** tests/sp-tasks-repos.test.ts (698 lines) pins the SP tasks persistence layer over the 031/032 task_* tables (S3-15): tasks CRUD, subtask integrity, tag links, projects, and repeat configs.
- **Repo placement:** `packages/db/tests/sp-tasks-repos.test.ts` over the SP tasks repos.
- **Rules:**
  - Tasks CRUD over the task_* tables; subtasks maintain integrity (a parent delete does not strand subtasks).
  - Tag links connect tasks and tags as rows; removing a tag cleans its links.
  - Projects support archive and duplicate; duplicate copies the project's task structure.
  - Repeat configs persist their recurrence definition; completing a repeat task spawns the next occurrence from the config.
  - All ids are sync-safe (DISC-460 doctrine) and deletes tombstone (DISC-461 doctrine).
- **Acceptance:**
  - [ ] Deleting a parent task handles its subtasks.
  - [ ] Duplicating a project copies its tasks.
  - [ ] Completing a repeating task schedules the next occurrence.
- **Baseline:** [x] Implemented: `packages/db/tests/sp-tasks-repos.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461; migrations 031/032 (DISC-482 sibling).
- **Notes:** This is the planner's persistence core; the suite is the largest repo suite because the surface is the widest.

### DISC-530 SP tasks extras repository contract

- **What it does:** the same 698-line suite also pins the SP tasks extras: per-task reminders with relative-offset encoding, the time-log merge rule, sections, attachments, archive tiers, saved views, counters, and metric days.
- **Repo placement:** `packages/db/tests/sp-tasks-repos.test.ts` over the SP tasks repos.
- **Rules:**
  - Per-task reminders persist with a relative-offset encoding (offset from the task's anchor, not an absolute timestamp), so a moved task keeps its reminders sensible.
  - The time-log merge rule is pinned: time entries merge across devices by the documented rule without double-counting.
  - Sections organize tasks within projects; attachments link files to tasks; both round-trip.
  - Archive tiers: young and old passes archive by age tier; archived tasks leave active lists but keep history.
  - Saved views persist filter definitions; simple counters and metric days record usage stats as append-only-derived data.
- **Acceptance:**
  - [ ] A task moved in time keeps its relative reminders.
  - [ ] Time logs merged from two devices do not double-count.
  - [ ] Young and old archive tiers move the right tasks.
- **Baseline:** [x] Implemented: `packages/db/tests/sp-tasks-repos.test.ts` shipped.
- **Dependencies:** DISC-529, DISC-449 (merge doctrine), DISC-517.
- **Notes:** Relative-offset reminders are the encoding that survives both edits and timezone changes; absolute timestamps would break on either.
