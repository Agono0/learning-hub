# 12.55 History of session questions and sketches

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `dualCodingSketches` (`packages/db/src/schema.ts:5378`) and its skip-list entry (`packages/db/src/sync.ts:214`-`:215`), the room worker (`apps/worker/src/study-room.ts`), the absence of any question-queue or saved-question table, and the revision family that does exist nearby (`examQuestions` `:8465`, `examQuestionRevisions` `:8505`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-750 questions and COL-760 sketches sync.

### HIS-610 Question queue is live state

- **Parent / sub-features:** parent HIS-000, children HIS-610.1 to HIS-610.2
- **What it does:** States that the queue is not a sync object.
- **Rules and edge cases:**
  1. The queue lives in the room and is not synced to member devices.
  2. A device that was offline during the session sees nothing of the queue.
  3. Only saved questions (COL-754) sync as a list.
  4. Room state is dropped at close.
  5. A reconnect within the session restores the queue from the room.
  6. A test asserts that unsaved questions do not sync.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/question-queue.ts` (new).
- **Dependencies:** COL-750, COL-754
- **Acceptance:**
  - [ ] Queue is live only.
  - [ ] Saved list syncs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No question queue exists to persist or sync. There is no queue or question table outside exams (`examQuestions`, `packages/db/src/schema.ts:8465`, is exam content, not a room queue), and the room worker does not mention a queue at all: its header names a timer, participant presence and room chat (`apps/worker/src/study-room.ts:3`), and `queue`, `question` and `stroke` return nothing in that file (control: the same grep finds `presence` and `chat` there). So rules 1 to 5 describe room state that this code does not hold.
- **Arabic and RTL:** None.

### HIS-611 Saved question history

- **Parent / sub-features:** parent HIS-610, children HIS-611.1 to HIS-611.2
- **What it does:** States the record of a saved list.
- **Rules and edge cases:**
  1. The list records host, time, count and session id.
  2. Names of askers are not stored.
  3. Hosts and editors see it.
  4. Kept 1 year (proposal).
  5. Deleting a session record keeps the list but drops the link.
  6. A test asserts that names are absent.
- **Data:** saved list rows.
- **API and events:** none.
- **UI:** a list under the session.
- **Repo placement:** `packages/core/src/history/questions.ts` (new).
- **Dependencies:** COL-754, HIS-470
- **Acceptance:**
  - [ ] No names.
  - [ ] 1 year.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No saved-question list exists: there is no table holding host, time, count or session id for a list of questions, so nothing records a list, nothing keeps it for a year, and nothing can drop a link when a session record is deleted.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-612 Syncing strokes

- **Parent / sub-features:** parent HIS-610, children HIS-612.1 to HIS-612.2
- **What it does:** States how sketch strokes merge across devices.
- **Rules and edge cases:**
  1. A stroke is keyed by id and never edited, so two devices union their strokes.
  2. An erase is a tombstone keyed by stroke id and wins over an older add.
  3. Stroke order is by server time on arrival.
  4. An offline sketch keeps its local order until sync, then reorders by server time.
  5. The point cap is checked at the server; strokes over it are refused and counted.
  6. A test asserts union and tombstone wins.
- **Data:** none beyond COL-760.
- **API and events:** sync path.
- **UI:** a refused count line.
- **Repo placement:** `packages/core/src/sync/sketches.ts` (new).
- **Dependencies:** COL-760, HIS-034
- **Acceptance:**
  - [ ] Union merge.
  - [ ] Tombstones win.
  - [ ] Cap at the server.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] A sketch is one JSON document, not a stream of strokes, and merge skips it. `dualCodingSketches` (`packages/db/src/schema.ts:5378`) holds `cardId`, `concept`, `elements` (a JSON array) and `createdAt`, with no stroke rows, no per-stroke id, no erase tombstone and no point count; and the table is on the skip list with the reason written at `packages/db/src/sync.ts:214`-`:215` ("the card syncs, the drawing stays local"). So rules 1 to 5 have no strokes to union, tombstone, order or cap.
- **Arabic and RTL:** The line is Arabic-ready.

### HIS-613 Sketch history

- **Parent / sub-features:** parent HIS-610, children HIS-613.1 to HIS-613.2
- **What it does:** States the record.
- **Rules and edge cases:**
  1. Create, stroke count, erase count and delete are recorded per sketch.
  2. Individual strokes are not kept in history.
  3. Editors see actor and time.
  4. Restoring an earlier version re-renders from strokes up to a time.
  5. Kept 90 days (proposal) for restore by time.
  6. A test asserts restore by time.
- **Data:** sketch history rows.
- **API and events:** none.
- **UI:** a time slider.
- **Repo placement:** `packages/core/src/history/sketches.ts` (new).
- **Dependencies:** COL-760, HIS-500
- **Acceptance:**
  - [ ] Counts kept.
  - [ ] Restore by time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Deliberate local, not a gap.** `dual_coding_sketches` is kept off the sync path on purpose, and the reason is written in the code at `packages/db/src/sync.ts:214`-`:215`: the card syncs, the drawing stays local. For it not to be local, that skip-list entry would have to be removed and the row would need what it currently lacks to merge meaningfully: stroke rows or a content hash as the key, and a tombstone for an erase. The absent things in this file are the question queue and the saved-question list: those appear in no table, no worker and no spec, so they are a genuine gap rather than a design choice.
- **Baseline:** [ ] No sketch history exists: `dual_coding_sketches` keeps one current document per sketch with a `createdAt` and no revisions, so create, stroke count, erase count and delete are not recorded, and restore by time has nothing to replay. A revision family does exist one table over and shows the shape this would need: `examQuestionRevisions` (`packages/db/src/schema.ts:8505`) keeps `revision`, `prompt`, `payload`, `keyHash`, `keyChange`, `changelog` and `createdAt` per question, unique on question and revision.
- **Arabic and RTL:** The slider mirrors in RTL.

### HIS-614 Backup of sketches

- **Parent / sub-features:** parent HIS-610, children HIS-614.1 to HIS-614.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A workspace backup carries sketches as stroke JSON.
  2. A restore verifies point counts against the cap and skips oversized sketches, counted.
  3. A member backup carries that member's own strokes only.
  4. A summary states restored and skipped counts.
  5. Alt text is restored with the sketch.
  6. A test asserts the skip of oversized sketches.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/sketches.ts` (new).
- **Dependencies:** COL-760, HIS-050
- **Acceptance:**
  - [ ] Oversized skipped.
  - [ ] Alt text kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] A backup carries the sketch row and cannot check it. `backupAll` exports every present table except the device-local set (`packages/db/src/backup.ts:89`), so `dual_coding_sketches` rows travel with their `elements` JSON; nothing verifies a point count against a cap, because no cap exists, and there is no alt text column to restore, so rules 2 and 5 have nothing to act on.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-615 Offline sketching

- **Parent / sub-features:** parent HIS-610, children HIS-615.1 to HIS-615.2
- **What it does:** States offline drawing.
- **Rules and edge cases:**
  1. Drawing works offline and queues strokes.
  2. A card deleted meanwhile drops the queued strokes and the member can export them as an image once.
  3. Storage use counts toward the quota (HIS-106).
  4. Queued strokes survive an app restart.
  5. A sync summary states dropped strokes (HIS-535).
  6. A test asserts the one-time export.
- **Data:** none.
- **API and events:** sync path.
- **UI:** an export once prompt.
- **Repo placement:** `packages/core/src/sync/sketch-offline.ts` (new).
- **Dependencies:** COL-760, HIS-106, HIS-535
- **Acceptance:**
  - [ ] Strokes queue.
  - [ ] Dropped strokes can be exported once.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch offline rule exists. Drawing is a client action with no queue: nothing stores pending strokes, so there is no drop count, no one-time export path and no restart survival. The only offline mechanism in the tree is the service worker's general one, same-origin API GETs network-first with a cache fallback (`apps/web/public/sw.js:9`), which cannot carry a drawing that was never sent.
- **Arabic and RTL:** The prompt is Arabic-ready.
