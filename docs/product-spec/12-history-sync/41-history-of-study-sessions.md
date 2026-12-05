# 12.41 History of a member's study sessions

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `revlog` (`packages/db/src/schema.ts:254`: cardId, rating, state before, elapsedDays, scheduledDays, timeMs, confidence, retrievability, reviewedAt, with indexes on card and time), `revlogUndos` (`:276`, append-only tombstones over revlog rows), `cards` (`:196`, with a `source` column described as where the card came from, a `sourceKey` and a unique index over it), `focusSessions` (`:1354`), `apps/worker/src/study-room.ts` (`MAX_REMEMBERED_JTIS=1000`), `apps/worker/src/validation.ts` (`WS_MAX_MESSAGE_CHARS=4096`, `ROOM_MAX_PARTICIPANTS=50`), HIS-290 (own contributions export), HIS-203 (retention), COL-164 (group study session). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Study sessions produce answers, ratings and review dates. A member wants to know what they studied, when, and how it went; an owner wants a group's record without each member's personal answers. These entries state the session record.

### HIS-470 A session record

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-470.1 to HIS-470.3
- **What it does:** Records each study session with its deck, its card count and its outcome counts.
- **Rules and edge cases:**
  1. A session record holds start and end time, deck id, cards seen, cards answered, and counts by rating.
  2. A session shorter than 30 seconds with no answers is not recorded (proposal).
  3. A session interrupted by a crash is recorded with the last answered card and marked interrupted.
  4. A group session records one row per member with the group session id, not one row per group (COL-164).
  5. A session on a deck that was later deleted keeps the deck title as text.
  6. A test asserts the short-session rule and the interrupted marker.
- **Data:** session rows; no new table.
- **API and events:** `POST /api/study/sessions`; event `study.session_recorded`.
- **UI:** a sessions list in the member's own progress view.
- **Repo placement:** `packages/core/src/study/session-record.ts` (new).
- **Dependencies:** HIS-029, COL-164.
- **Acceptance:**
  - [ ] The record holds six fields.
  - [ ] Short empty sessions are not recorded.
  - [ ] An interrupted session is marked.
  - [ ] A deleted deck keeps its title as text.
- **Test plan:** unit tests per rule; an interrupted-session test.
- **Sources:** none external; the 30-second rule is our proposal.
- **Baseline:** [~] Study state exists per card and per answer, and no session record joins them. `revlog` (`packages/db/src/schema.ts:254`) holds one row per answer with `rating`, `timeMs`, `confidence`, `retrievability` and `reviewedAt`, indexed by card and by time; `focusSessions` (`:1354`) holds a focus session with start, end, planned and actual minutes, task and leaks. Neither carries a field that ties an answer to a sitting, and `revlog` has no session id at all.
- **Arabic and RTL:** Times use Western digits; deck titles keep their own direction.

### HIS-471 Who sees a member's session record

- **Parent / sub-features:** parent HIS-470, children HIS-471.1 to HIS-471.2
- **What it does:** Separates the member's own record from what a workspace owner can see.
- **Rules and edge cases:**
  1. A member sees their own sessions in full.
  2. An owner sees group session rows with member counts and totals, and never an individual member's answers.
  3. A member can share a summary with the workspace, which shows totals only.
  4. A teacher or owner cannot widen this by changing a role setting.
  5. A member's record is excluded from the workspace bundle (COL-440).
  6. A test asserts the owner view and the bundle exclusion.
- **Data:** none.
- **API and events:** read paths filter by viewer; no new event.
- **UI:** an owner view with totals only.
- **Repo placement:** `packages/core/src/study/session-visibility.ts` (new).
- **Dependencies:** HIS-470, COL-214, COL-440.
- **Acceptance:**
  - [ ] Members see their own in full.
  - [ ] Owners see totals only.
  - [ ] Sharing a summary shows totals.
  - [ ] No role change widens it.
- **Test plan:** unit tests per viewer; an owner-view test.
- **Sources:** none external.
- **Baseline:** [ ] No visibility rule exists for session records, and the record cannot be separated in the first place: `revlog` (`packages/db/src/schema.ts:254`) has no workspace column, so an owner cannot be given a group's record without the member's personal answers, because the two are the same rows.
- **Arabic and RTL:** The totals view is Arabic-ready.

### HIS-472 A card's review history

- **Parent / sub-features:** parent HIS-470, children HIS-472.1 to HIS-472.2
- **What it does:** Records each rating a card received and states how long it is kept.
- **Rules and edge cases:**
  1. Each rating writes a row with card id, rating, time and session id.
  2. A rating changed within the same session overwrites the earlier one for that card.
  3. Ratings are kept for 1 year and then reduced to the current review state (proposal).
  4. A card deleted from the deck keeps its ratings until the deck is deleted.
  5. Ratings are never shown to another member.
  6. A test asserts the overwrite rule and the one-year reduction.
- **Data:** rating rows; no new table.
- **API and events:** rating path; no new event.
- **UI:** a per-card history in the member's own view.
- **Repo placement:** `packages/core/src/study/ratings.ts` (new).
- **Dependencies:** HIS-470, HIS-203.
- **Acceptance:**
  - [ ] Each rating is a row.
  - [ ] A same-session change overwrites.
  - [ ] Rows reduce to review state after a year.
  - [ ] Other members never see ratings.
- **Test plan:** unit tests per rule; a retention test.
- **Sources:** none external; the one-year window is our proposal.
- **Baseline:** [~] Ratings are stored as a history, one row per answer: `revlog` (`packages/db/src/schema.ts:254`) keeps `rating` (1 Again to 4 Easy), the state before the review, the elapsed and scheduled days, `timeMs`, `confidence` and `retrievability` with `reviewedAt`. It is append-only by rule: `revlogUndos` (`:276`) exists so an undo adds a tombstone instead of deleting or editing the review row. What is missing is the grouping, not the history.
- **Arabic and RTL:** None beyond the rating labels being Arabic-ready.

### HIS-473 A session that used AI-generated cards

- **Parent / sub-features:** parent HIS-470, children HIS-473.1 to HIS-473.2
- **What it does:** Marks cards that came from the assistant so a session record can state how much of it was generated.
- **Rules and edge cases:**
  1. A card carries a source marker: written by a member or generated (COL-056).
  2. A session record counts generated and written cards separately.
  3. A generated card later edited by a member keeps the generated marker and records the edit.
  4. The session record never stores the model name, only the marker.
  5. A deck with generated cards states the count on its own page.
  6. A test asserts the separate counts and the kept marker after an edit.
- **Data:** `card_source` on cards; no new table.
- **API and events:** none.
- **UI:** the session summary shows two counts.
- **Repo placement:** `packages/core/src/study/card-source.ts` (new).
- **Dependencies:** HIS-470, COL-056.
- **Acceptance:**
  - [ ] Cards carry a source marker.
  - [ ] Sessions count the two kinds separately.
  - [ ] An edited generated card keeps its marker.
  - [ ] No model name is stored.
- **Test plan:** unit tests per rule; an edit test.
- **Sources:** none external.
- **Baseline:** [~] Cards do carry a source marker: `cards` (`packages/db/src/schema.ts:196`) has a `source` column described in the schema as where the card came from (pdf, ai, manual), and a `sourceKey` with a unique index so a re-import updates the card in place. What is absent is the other half of this entry: no record says which session used an AI-generated card, because `revlog` (`:254`) has no session id.
- **Arabic and RTL:** The two count labels are Arabic-ready.

### HIS-474 Clearing a member's study history

- **Parent / sub-features:** parent HIS-470, children HIS-474.1 to HIS-474.2
- **What it does:** States what a member can clear and what survives.
- **Rules and edge cases:**
  1. A member can clear their session records and rating rows.
  2. Clearing keeps the current review state of every card, so scheduling does not reset.
  3. A clear is recorded with its time and cannot be undone.
  4. A clear does not affect group session totals an owner already sees.
  5. A clear during an active session applies from the next session.
  6. A test asserts the kept review state and the owner totals.
- **Data:** none.
- **API and events:** `DELETE /api/study/history`; event `study.history_cleared`.
- **UI:** a clear action with a two-line explanation.
- **Repo placement:** `packages/core/src/study/clear.ts` (new).
- **Dependencies:** HIS-470, HIS-472, HIS-471.
- **Acceptance:**
  - [ ] Records and ratings are cleared.
  - [ ] Review state survives.
  - [ ] The clear is recorded and irreversible.
  - [ ] Owner totals are unchanged.
- **Test plan:** unit tests per rule; a scheduling test.
- **Sources:** none external.
- **Baseline:** [ ] No clear path exists for study history, and the table's own rule forbids the obvious one: `revlog` (`packages/db/src/schema.ts:254`) is never deleted or updated, which is why `revlogUndos` (`:276`) stores tombstones over it. So clearing a member's study history has no supported path and would have to be a tombstone rule, not a delete.
- **Arabic and RTL:** The explanation is Arabic-ready.

### HIS-475 Sessions across devices

- **Parent / sub-features:** parent HIS-470, children HIS-475.1 to HIS-475.2
- **What it does:** States how a session started on one device and finished on another is recorded.
- **Rules and edge cases:**
  1. A session is identified by a session id created on the first device, so a second device continues it.
  2. A session continued on a second device records the devices used, in order.
  3. A session with no activity for 30 minutes ends and a later answer starts a new session (proposal).
  4. Two devices studying at once produce two session rows, never one merged row.
  5. A session record synced late keeps its original times, not the sync time (HIS-034).
  6. A test asserts the continuation and the two-device case.
- **Data:** session device list; no new table.
- **API and events:** session endpoint; no new event.
- **UI:** the session row names the devices.
- **Repo placement:** `packages/core/src/study/session-devices.ts` (new).
- **Dependencies:** HIS-470, HIS-034, COL-470.
- **Acceptance:**
  - [ ] One session id spans devices.
  - [ ] Devices are listed in order.
  - [ ] A 30-minute gap ends the session.
  - [ ] Simultaneous study makes two rows.
- **Test plan:** unit tests per rule; a late-sync test.
- **Sources:** none external; the 30-minute gap is our proposal.
- **Baseline:** [ ] Sessions are not identified across devices: `revlog` (`packages/db/src/schema.ts:254`) has no session column and no device column, and its id is epoch milliseconds, so two devices reviewing at the same millisecond collide on the primary key rather than being told apart.
- **Arabic and RTL:** Device labels keep their own direction.
