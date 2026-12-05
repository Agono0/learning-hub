# 12.53 History of connection events and saved answers

**Status:** reachable - `packages/core/src/collab-merge/session.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `presenceBeats` (`packages/db/src/schema.ts:6330`) and `presenceSessions` (`:8663`), the study-room worker (`apps/worker/src/study-room.ts`), the absence of any saved-answer table across `packages` and `apps`, and the sync lists (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded about COL-710 states and COL-720 answers.

### HIS-590 Connection event log

- **Parent / sub-features:** parent HIS-000, children HIS-590.1 to HIS-590.2
- **What it does:** A short local log of connection state changes.
- **Rules and edge cases:**
  1. The log keeps the last 100 changes on the device (proposal).
  2. Each row has state, time and reason code, no content.
  3. It is never sent to the server unless the member copies it.
  4. It clears on sign out.
  5. It feeds the debug panel (COL-017).
  6. A test asserts the 100-row cap.
- **Data:** local log only.
- **API and events:** none.
- **UI:** a log view in the debug panel.
- **Repo placement:** `packages/core/src/history/conn-log.ts` (new).
- **Dependencies:** COL-710, COL-017
- **Acceptance:**
  - [ ] Cap is 100.
  - [ ] Local only.
  - [ ] Clears on sign out.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Connection state is recorded and its changes are not. `presenceBeats` (`packages/db/src/schema.ts:6330`) keeps one row per member per guild with `lastSeenAt` and `hidden`; `presenceSessions` (`:8663`) keeps one row per open tab (`pageId`, `userId`, `deviceId`, `tabId`, `state`, `cursorJson`, `lastSeenAt`, `joinedAt`) under a unique index on those four ids. Both are current state that the next beat overwrites: no row carries a reason code, nothing caps the rows at 100, nothing clears them on sign out, and the study-room worker (`apps/worker/src/study-room.ts:3`) only describes participant presence. So the debug panel has state to read, not a log to show (control: `connection` over `packages/db/src/schema.ts` finds no connection table, while `presence` finds these two).
- **Arabic and RTL:** Times use Western digits.

### HIS-591 Sync of saved answers

- **Parent / sub-features:** parent HIS-590, children HIS-591.1 to HIS-591.2
- **What it does:** States how answers merge.
- **Rules and edge cases:**
  1. Answers are immutable rows keyed by id.
  2. Edits to the note merge by latest time.
  3. A removal wins over an older note edit.
  4. Two saves of the same text by one member stay as two rows.
  5. The 500-answer cap is checked at the server; extra rows are refused and counted.
  6. A test asserts the cap at the server.
- **Data:** none beyond COL-720.
- **API and events:** sync path.
- **UI:** a refused count line.
- **Repo placement:** `packages/core/src/sync/answers.ts` (new).
- **Dependencies:** COL-720, HIS-034
- **Acceptance:**
  - [ ] Rows are immutable.
  - [ ] Cap is enforced at the server.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] There is no saved-answer table at all: `savedAnswer` and `saved_answers` return nothing across `packages` and `apps` (control: the same grep shape finds `savedSearches` at `packages/db/src/schema.ts:7517` and `savedExamPlans` at `:8408`). With no answer row there is no id to key, no note to merge by time, no removal to tombstone and no 500-answer cap at any layer.
- **Arabic and RTL:** The line is Arabic-ready.

### HIS-592 Answer history

- **Parent / sub-features:** parent HIS-590, children HIS-592.1 to HIS-592.2
- **What it does:** States the record.
- **Rules and edge cases:**
  1. Save, note edit, review, insert and remove are recorded.
  2. Editors see actor and time.
  3. The record is kept 1 year (proposal).
  4. The answer text is not copied into the record.
  5. Removed answers keep a tombstone line with the saver name as text (HIS-431).
  6. A test asserts that text is not in the record.
- **Data:** answer history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/answers.ts` (new).
- **Dependencies:** COL-720, HIS-431
- **Acceptance:**
  - [ ] Five events.
  - [ ] No answer text in history.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No answer history exists, because no answer row exists: save, note edit, review, insert and remove have nothing to write to, and there is no table to hold an actor, a time or a tombstone line for a removed answer.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-593 Backup and restore of answers

- **Parent / sub-features:** parent HIS-590, children HIS-593.1 to HIS-593.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A workspace backup includes saved answers and labels.
  2. A member backup includes that member's saved answers only.
  3. Restore keeps the machine-written label.
  4. Restore of an answer past the cap is skipped and counted.
  5. The summary states restored and skipped counts.
  6. A test asserts label survival.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/answers.ts` (new).
- **Dependencies:** COL-720, HIS-050
- **Acceptance:**
  - [ ] Labels survive.
  - [ ] Cap skips counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No answer restore exists. A backup carries every present table except the device-local set (`packages/db/src/backup.ts:89`), and none of those tables holds a saved answer, so there is no label to preserve across a restore and no skipped row to count.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-594 Offline saving

- **Parent / sub-features:** parent HIS-590, children HIS-594.1 to HIS-594.2
- **What it does:** States queueing.
- **Rules and edge cases:**
  1. A save made offline queues with its text and time.
  2. On sync a deleted workspace drops the save and counts it.
  3. A queued save past the daily cap is refused at sync and counted.
  4. The member can copy the text of a refused save.
  5. Queued saves survive an app restart.
  6. A test asserts the copy option for refused saves.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a queued mark.
- **Repo placement:** `packages/core/src/sync/answer-queue.ts` (new).
- **Dependencies:** COL-720, HIS-034
- **Acceptance:**
  - [ ] Saves queue.
  - [ ] Refusals keep text copyable.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No answer queue exists: there is no saved answer to queue. The only `outbox` in `packages/core` is the in-memory operation buffer in the collaboration session (`packages/core/src/collab-merge/session.ts:34`), which does not survive a restart, so rule 5's "queued saves survive an app restart" has no mechanism behind it.
- **Arabic and RTL:** None.

### HIS-595 Export and audit

- **Parent / sub-features:** parent HIS-590, children HIS-595.1 to HIS-595.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. A workspace export carries answers with labels.
  2. The audit shows counts per member, not texts.
  3. The connection log is excluded from exports.
  4. Exports state what was left out.
  5. Owners see no individual connection logs.
  6. A test asserts the connection log exclusion.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/answer-export.ts` (new).
- **Dependencies:** COL-720, HIS-590, HIS-414
- **Acceptance:**
  - [ ] Logs excluded.
  - [ ] Audit shows counts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] There is nothing to export or audit. No answer data exists, so a workspace export cannot carry answers with labels and an audit has no per-member counts to show; and rule 3's exclusion has nothing to exclude, because what exists for connections is the two presence tables above, which hold state rather than a log.
- **Arabic and RTL:** The note is Arabic-ready.
