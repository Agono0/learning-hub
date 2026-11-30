# 10.20 The review log across devices

Header: repo read at branch head `a7c32726` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens to a learner's review history when the same cards are reviewed on more than one device: how `revlog` merges, what a grade made offline on two devices means for the card's schedule, and how an undo travels. The grading path and undo are `04-review-session-and-card-state.md` (SES-003, SES-004); the scheduler and its versions are `02-scheduling-comparison.md` (SCH-001, SCH-013); import writes its own rows (IMP-003).

Read in the tree before writing:

- `packages/db/src/schema.ts` line 163: `revlog` is append-only with `id` as epoch milliseconds, `cardId`, `rating` 1 to 4, `state` before the review, `elapsedDays`, `scheduledDays`, `timeMs`, `confidence` default 1, `retrievability`, `reviewedAt` ISO, and indexes `revlog_card_idx` and `revlog_time_idx`.
- `packages/db/src/schema.ts` line 181: `revlog_undos` is append-only with `revlogId` unique, `cardId` and `undoneAt`, and the comment states that `revlog` is never deleted or updated and that derived views filter out undone rows. That is the rule this file has to keep true across devices.
- `cards` carries the scheduling state (`state`, `due`, `suspended`) plus `cards_source_key_idx` on `sourceKey`; the card row is derived from `revlog` and is not the history.
- No sync, device or conflict table exists in the schema.

### RVS-001 The review log merges by id and never by last write

- **Parent / sub-features:** root of 10.20. Children RVS-002 (same card on two devices), RVS-003 (undo across devices).
- **What it does:** Two devices' review logs merge into one append-only log keyed by the review's own id, so no review is lost and no row is rewritten.
- **Rules and edge cases:**
  - 1. A review's `id` is minted on the device at review time (epoch ms), so a merge is an insert-if-absent and never an overwrite.
  - 2. Two rows with the same `id` and identical content merge silently; two rows with the same `id` and different content are a conflict, and the conflict is resolved by keeping the earlier `reviewedAt` and recording the discarded row rather than dropping it.
  - 3. A merge never updates `rating`, `state`, `scheduledDays` or `reviewedAt` on an existing row, because that would rewrite history the optimizer reads.
  - 4. A merge never deletes a row; an undo is a `revlog_undos` row, not a deletion (SES-004).
  - 5. The merge is idempotent: running it twice with the same inputs changes nothing, which the sync path asserts.
  - 6. A device clock that is clearly wrong (a review timestamped in the future, or older than the card's creation) is stored as recorded and flagged, and the card's schedule is computed from the flagged ordering with the flag shown in the card's history.
  - 7. After a merge the card row is recomputed from the merged log in `reviewedAt` order, and the recompute is the only writer of the card's `due` and `state`.
  - 8. A card reviewed on a device that has never seen the card is still a valid review: the merge creates the card from its `sourceKey` if the card exists elsewhere, and refuses the review with a stated reason if the card was deleted (LRN-013).
  - 9. A test merges the same log twice and asserts a byte-identical result.
  - 10. A test merges two logs with the same `id` and different content and asserts the earlier row is kept and the other recorded.
  - 11. A test asserts no existing `revlog` row is updated or deleted by any merge.
- **Data:** `revlog` and `revlog_undos` (exist); a merge conflict record (`new`).
- **API and events:** `POST /api/sync/revlog` accepting a batch and returning the merged state and any conflicts (`new`). Events `sync.merged`, `sync.conflict`.
- **UI:** the card's history shows a flagged clock row and a conflict row.
- **Repo placement:** core `packages/core/src/sync/revlog-merge.ts` (`new`), tests (`new`).
- **Dependencies:** SES-003, SES-004, SCH-013, LRN-013.
- **Acceptance:**
  - [ ] A merge is insert-if-absent by id.
  - [ ] An identical duplicate merges silently; a differing duplicate keeps the earlier row and records the other.
  - [ ] No merge updates or deletes an existing `revlog` row.
  - [ ] The merge is idempotent.
  - [ ] A bad device clock is stored, flagged and shown.
- **Test plan:** a double-merge idempotency test; a conflict test; an update-free test by hashing the table before and after; a bad-clock test.
- **Sources:** our design; the append-only rule and the undo tombstone are read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no sync path exists; `revlog` and `revlog_undos` exist.
- **Arabic and RTL:** Times and dates use the locale's format; the history list mirrors.

### RVS-002 The same card reviewed on two devices is two reviews, and the schedule says so

- **Parent / sub-features:** RVS-001. Children RVS-002.1 (ordering), RVS-002.2 (the same-second case).
- **What it does:** When a learner grades the same card on two devices before either has synced, both reviews are kept and the card's schedule is computed from them in the order they happened, so the second review sees the interval the first one set.
- **Rules and edge cases:**
  - 1. Both reviews are kept; the card is not "double-counted" as a lapse, and the second review's `state` field records the state the first review produced when the merge order is known.
  - 2. When the two reviews share a timestamp to the millisecond, the order is decided by a stated tiebreak (the higher `rating` first, then the lower device id), and the choice is recorded on the card's history rather than being invisible.
  - 3. The recompute applies the scheduler version each review recorded (SCH-013), so a review made on an older app build is not re-interpreted by a newer scheduler.
  - 4. A card graded on two devices the same day does not produce two separate due dates; there is one card row and one due date, computed last.
  - 5. The session screen shows one review per card per session; a merged second review from another device appears in the card's history, not as a second card in today's queue.
  - 6. A learner who wants to know why an interval looks short can see both reviews and the tiebreak in the card's history.
  - 7. A test grades the same card on two devices with different timestamps and asserts both rows exist and the card's interval follows the later review.
  - 8. A test grades on two devices in the same millisecond and asserts the stated tiebreak and its record.
  - 9. A test asserts a review made under an older scheduler version keeps that version after the merge.
- **Data:** `revlog` rows only; the tiebreak record is a field on the card history view (`new` view).
- **API and events:** part of `POST /api/sync/revlog`. Events `sync.conflict`.
- **UI:** the card history's two-review view.
- **Repo placement:** core `packages/core/src/sync/revlog-merge.ts` (`new`), tests (`new`).
- **Dependencies:** RVS-001, SES-003, SCH-013, SCH-006.
- **Acceptance:**
  - [ ] Both reviews are kept.
  - [ ] One card row and one due date result.
  - [ ] The same-millisecond tiebreak is stated and recorded.
  - [ ] Each review keeps the scheduler version it recorded.
  - [ ] A merged review does not add a second card to today's queue.
- **Test plan:** a two-device ordering test; a same-millisecond test; a version-preserved test; a queue-count test.
- **Sources:** our design.
- **Baseline:** `[ ]` no multi-device path exists.
- **Arabic and RTL:** The history view is translated and mirrors; the tiebreak sentence is translated, not abbreviated.

### RVS-003 An undo travels with the review it undoes

- **Parent / sub-features:** RVS-001. Children RVS-003.1 (tombstone sync), RVS-003.2 (undo before the grade arrives).
- **What it does:** An undo made on one device reaches the others as a `revlog_undos` row for a specific review, and a device that has not yet received the review it undoes ends up with both, in the right state.
- **Rules and edge cases:**
  - 1. An undo is a row naming the `revlogId`, never an edit or a delete, so the log stays append-only on every device.
  - 2. `revlog_undos_revlog_idx` is unique, so a second undo of the same review is a no-op rather than a duplicate tombstone.
  - 3. An undo that arrives before the review it names is held as a pending tombstone and applied the moment the review arrives, and the card is not rescheduled in the meantime.
  - 4. A pending tombstone is visible on the card's history as pending, so a learner is not surprised when a review disappears after a sync.
  - 5. Every derived view and the optimizer filter out undone reviews (the schema's own rule), and the merge recomputes the card from the filtered log.
  - 6. An undo made on a device that never saw the review cannot be created there, because the undo names a row the device does not have; the device offers to discard its local grade instead, which is a separate action with its own record.
  - 7. A test undoes on one device, syncs to another, and asserts the card's due date matches on both.
  - 8. A test delivers a tombstone before its review and asserts the card is unchanged until the review arrives, then both apply.
  - 9. A test asserts a second undo of the same review changes nothing.
- **Data:** `revlog_undos` (exists); a pending tombstone state (`new`).
- **API and events:** part of `POST /api/sync/revlog`. Events `sync.undo.pending`, `sync.undo.applied`.
- **UI:** the card history's pending-undo line.
- **Repo placement:** core `packages/core/src/sync/revlog-merge.ts` (`new`), tests (`new`).
- **Dependencies:** RVS-001, SES-004, SCH-013.
- **Acceptance:**
  - [ ] An undo is a tombstone row, never an edit or delete.
  - [ ] A duplicate undo is a no-op.
  - [ ] A tombstone that arrives first is held and applied on arrival of its review.
  - [ ] A pending tombstone is visible.
  - [ ] Derived views and the optimizer filter undone reviews.
- **Test plan:** a cross-device undo test; a tombstone-first test; a duplicate-undo test; a filtered-view test.
- **Sources:** our design; the tombstone rule is read from `packages/db/src/schema.ts` line 181.
- **Baseline:** `[~]` `revlog_undos` exists; there is no sync path and no pending state.
- **Arabic and RTL:** The pending line is translated; the history list mirrors.
