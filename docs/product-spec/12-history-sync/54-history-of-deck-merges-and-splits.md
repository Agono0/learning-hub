# 12.54 History of deck merges and splits

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded about COL-730 merges and COL-740 splits, and how they sync.

### HIS-600 The record of a merge or split

- **Parent / sub-features:** parent HIS-000, children HIS-600.1 to HIS-600.2
- **What it does:** One record per job.
- **Rules and edge cases:**
  1. A record holds actor, time, source deck, target deck, card counts and the choice per duplicate class.
  2. Card text is not copied into the record.
  3. Owners and editors of both decks see it.
  4. The record is kept 1 year (proposal).
  5. A removed member's name stays as text (HIS-431).
  6. A test asserts that no card text is stored.
- **Data:** job history rows.
- **API and events:** none.
- **UI:** a history list on both decks.
- **Repo placement:** `packages/core/src/history/deck-jobs.ts` (new).
- **Dependencies:** COL-730, COL-740, HIS-431
- **Acceptance:**
  - [ ] Counts and choices are kept.
  - [ ] No card text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deck job record exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-601 Syncing a job

- **Parent / sub-features:** parent HIS-600, children HIS-601.1 to HIS-601.2
- **What it does:** States how clients see a merge or split.
- **Rules and edge cases:**
  1. A job syncs as one event plus the card moves it caused.
  2. A client applies the whole job or none.
  3. A device offline during the job applies it on next sync in server order.
  4. Edits made offline to moved cards apply to the card id.
  5. A client never replays a job it already applied.
  6. A test asserts all-or-none apply.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/deck-jobs.ts` (new).
- **Dependencies:** HIS-600, HIS-034
- **Acceptance:**
  - [ ] Whole job applies.
  - [ ] No replay.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Backup merge exists in `packages/db/src/sync.ts`; deck jobs do not.
- **Arabic and RTL:** None.

### HIS-602 Undo and its record

- **Parent / sub-features:** parent HIS-600, children HIS-602.1 to HIS-602.2
- **What it does:** States how undo appears.
- **Rules and edge cases:**
  1. Undo adds a new record that points to the original.
  2. The original record is never removed.
  3. Cards edited after the job keep their edits across undo.
  4. Undo outside the window is recorded as refused with the reason.
  5. The summary shows moved and kept counts.
  6. A test asserts that the original stays.
- **Data:** none.
- **API and events:** none.
- **UI:** a summary.
- **Repo placement:** `packages/core/src/history/deck-undo.ts` (new).
- **Dependencies:** HIS-600, COL-735
- **Acceptance:**
  - [ ] Original stays.
  - [ ] Refusals recorded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No undo record exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-603 Backups across a job

- **Parent / sub-features:** parent HIS-600, children HIS-603.1 to HIS-603.2
- **What it does:** States restore after a merge or split.
- **Rules and edge cases:**
  1. Restoring a backup taken before a job does not undo the job.
  2. Cards restored whose deck was merged are placed in the target deck.
  3. A restore into an archived source deck is refused with a pointer to the target.
  4. The summary states placement counts.
  5. Schedules restored for moved cards apply to the card id.
  6. A test asserts the placement in the target.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/deck-jobs.ts` (new).
- **Dependencies:** HIS-600, HIS-050
- **Acceptance:**
  - [ ] Placement follows jobs.
  - [ ] Archived sources refuse.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No restore rule exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-604 Export and audit

- **Parent / sub-features:** parent HIS-600, children HIS-604.1 to HIS-604.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. A deck export carries the job list as dates and counts.
  2. The workspace audit shows jobs per month with counts.
  3. No card text appears in audit rows.
  4. Exports state what was left out.
  5. Member names appear only for owners.
  6. A test asserts the audit has no card text.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/deck-job-export.ts` (new).
- **Dependencies:** HIS-600, HIS-414
- **Acceptance:**
  - [ ] Counts only.
  - [ ] Names for owners only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.

### HIS-605 Aging

- **Parent / sub-features:** parent HIS-600, children HIS-605.1 to HIS-605.2
- **What it does:** States cleanup.
- **Rules and edge cases:**
  1. Archived source decks of merges are kept 90 days (proposal), then moved to trash.
  2. Job records follow the 1-year rule.
  3. Undo windows end before cleanup.
  4. Cleanup runs on sync, not in the background.
  5. Counts appear in the sync summary (HIS-535).
  6. A test asserts the undo window ends first.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/deck-job-cleanup.ts` (new).
- **Dependencies:** HIS-600, HIS-535
- **Acceptance:**
  - [ ] 90 days then trash.
  - [ ] Undo ends first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cleanup exists.
- **Arabic and RTL:** None.
