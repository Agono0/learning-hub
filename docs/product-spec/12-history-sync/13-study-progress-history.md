# 12.13 History of study progress

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`decks` with `desiredRetention`, `delayedFeedback` and an optional 21-parameter FSRS-6 weight vector; card and review rows referenced from `noteBullets.cardId`), and HIS-041 (cards and review history merge by union). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Progress is the one kind of history that must never be rewritten by a merge: a review happened or it did not. These entries state what is recorded, what a merge does to it, and what a learner can do with the record later.

### HIS-190 A review is an append-only record

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-190.1 to HIS-190.3
- **What it does:** Fixes the review record as append-only with an identity, so no merge, restore or undo can delete or rewrite a past review.
- **Rules and edge cases:**
  1. A review row records: card id, learner, grade, reviewed time, the interval and ease state before and after, and the device that recorded it.
  2. A review row is never updated and never deleted by a merge. It is deleted only when its card is permanently purged, and then as part of that purge.
  3. Undo of a review is a compensating row with kind `undo` and a reference to the original, not a deletion, so the record keeps both facts.
  4. A restore of a page or a backup restore never removes review rows; it may add none, because reviews are not page content.
  5. Each row has an id assigned on the recording device and never changed, so a re-sync cannot duplicate it.
  6. A review recorded while the clock was wrong keeps its recorded time and gains a `clock-suspect` flag when the skew is detected (HIS-035).
  7. A grade change by the learner after the fact is a new row of kind `regrade`, not an edit.
  8. The row stores the scheduling state it produced, so statistics can be recomputed without re-deriving from the algorithm version of the day.
  9. Review rows are included in an export and are never included in a page snapshot.
  10. A test asserts that a full sync between two devices leaves the review row count equal to the sum of both sides' rows with no duplicates.
- **Data:** `reviews` (id, card_id, learner, grade, reviewed_at, interval_before, interval_after, ease_before, ease_after, device_id, kind, ref_id, clock_suspect).
- **API and events:** review write path; events `review.recorded`, `review.regraded`.
- **UI:** none directly; the review screen writes the row.
- **Repo placement:** review module in `packages/core/src/`, `packages/db/src/schema.ts`.
- **Dependencies:** HIS-041, HIS-035, HIS-045.
- **Acceptance:**
  - [ ] A merge never updates or deletes a review row, asserted on row hashes.
  - [ ] An undo adds a compensating row and keeps the original.
  - [ ] A re-sync does not duplicate a row.
  - [ ] A clock-suspect row is flagged.
- **Test plan:** two-device merge tests with row hash comparison; an undo test; a duplicate-id test.
- **Sources:** none external.
- **Baseline:** [~] Cards exist and reference decks; review state is stored per card. [ ] No append-only review table with identities and kinds.
- **Arabic and RTL:** None in the record; review screens localize grade labels and dates.

### HIS-191 Merging two devices' review history

- **Parent / sub-features:** parent HIS-190, children HIS-191.1 to HIS-191.3
- **What it does:** States what happens when the same card was reviewed on two devices before either synced, since the scheduling state cannot simply be the newer one.
- **Rules and edge cases:**
  1. The union of review rows is always kept: both reviews happened and both are recorded (HIS-041).
  2. The card's current scheduling state after a merge is computed by replaying the union in reviewed-time order, with ties broken by device id, so both devices reach the same state.
  3. A replay that produces a different state than either device held is recorded as a merge note on the card with the two source states, so a surprising interval has an explanation.
  4. Replay is bounded to the last 90 days of rows plus the card's current state, so a card with 8 000 reviews does not replay them all on every merge.
  5. A review row from a device whose clock is suspect is placed by its recorded time but flagged, and the replay note names the flag.
  6. The replay result is deterministic: the same union in a different arrival order produces the same state, asserted by a test.
  7. A card deleted on one device and reviewed on the other keeps the review rows and the card is restored as a card with a `deleted-elsewhere` note (HIS-043).
  8. Review rows for a card the learner no longer has access to stay in their own history but are excluded from deck statistics.
  9. A merge never changes a grade.
  10. The deck's statistics are recomputed from rows after a merge, not adjusted incrementally, so a double-count cannot accumulate.
- **Data:** no new table; `cards.merge_note` text; replay helper.
- **API and events:** merge path in `packages/db/src/sync.ts`; event `reviews.merged`.
- **UI:** a merge note visible on the card details.
- **Repo placement:** `packages/db/src/sync.ts`, review module.
- **Dependencies:** HIS-190, HIS-041, HIS-043, HIS-035.
- **Acceptance:**
  - [ ] Both devices reach the same state after merging the same union, proven by permuted arrival tests.
  - [ ] A differing replay result produces a merge note.
  - [ ] A deleted card with reviews is restored with the note.
  - [ ] Statistics recomputed from rows match a full recomputation.
- **Test plan:** permutation tests over arrival order; a statistics recomputation test.
- **Sources:** none external. The 90 day replay window is a proposal.
- **Baseline:** [ ] Sync merges snapshots and has no review replay.
- **Arabic and RTL:** The merge note is localized and names no raw algorithm field; dates in it use localized formats.

### HIS-192 What statistics are computed from

- **Parent / sub-features:** parent HIS-190, children HIS-192.1 to HIS-192.3
- **What it does:** States that every number shown about study comes from recorded rows, so a statistic can always be traced back to the reviews that produced it.
- **Rules and edge cases:**
  1. Retention, review counts, streak and time studied are computed from review rows and session summaries (COL-088), never stored as a running total that a bug can drift.
  2. A cached aggregate may exist for speed, but it is invalidated by any row added for the affected day and recomputed on read when stale.
  3. A day boundary for a streak is the learner's local day at the time of the review, stored on the row as a local date, so travel does not break a streak.
  4. A streak counts a day with at least one review; a day with only an undo row does not count.
  5. Time studied comes from session summaries, not from review timestamps, because review timestamps measure when a card was graded and not how long it took.
  6. A statistic that cannot be computed for lack of rows shows a dash, never a zero, so "no data" and "zero" are different.
  7. Deck statistics exclude cards the learner no longer has and include cards they deleted with reviews, marked as archived cards.
  8. A learner can open any statistic's source: the number expands to the rows that produced it, paginated.
  9. Statistics never include another learner's rows, including in a group deck (COL-161).
  10. A test recomputes every statistic from rows for a fixture dataset and compares with the displayed values.
- **Data:** `daily_stats` cache (learner, local_date, reviews, retention_num, retention_den, minutes); recompute path.
- **API and events:** stats module in `packages/core/src/`; event `stats.recomputed`.
- **UI:** each statistic with an expand-to-source list.
- **Repo placement:** stats module, `packages/db/src/schema.ts` (cache table), stats view.
- **Dependencies:** HIS-190, COL-088, HIS-191.
- **Acceptance:**
  - [ ] Every displayed statistic matches a recomputation from rows in a test.
  - [ ] A stale cache recomputes on read.
  - [ ] A day with only an undo does not count toward a streak.
  - [ ] A missing statistic shows a dash, not zero.
- **Test plan:** fixture-based recomputation tests; a cache staleness test; a travel date-boundary test.
- **Sources:** none external.
- **Baseline:** [~] Per-card scheduling state exists. [ ] No append-only rows to compute from, no cache invalidation rule, no source expansion.
- **Arabic and RTL:** Percentages and counts use locale digits and the locale's percent sign placement; the source list rows are plain label and value pairs.

### HIS-193 Restoring study progress

- **Parent / sub-features:** parent HIS-190, children HIS-193.1 to HIS-193.3
- **What it does:** States what a restore can and cannot do to progress, because a backup restore is the one action people expect to bring their schedule back exactly.
- **Rules and edge cases:**
  1. A backup restore brings back review rows and current scheduling state, and recomputes statistics from the rows rather than restoring cached aggregates.
  2. A restore into a device that already has newer reviews merges by union and replays (HIS-191), so restoring an older backup does not erase reviews made since.
  3. A restore that would move a card's due date backwards is shown in the preview as a count of cards affected, before the learner confirms (HIS-053).
  4. Restoring a page does not restore reviews for cards on that page, because reviews are not page content (HIS-026).
  5. Restoring a deck restores its cards and its reviews, since the reviews belong to those cards.
  6. A restore never resurrects a review that was purged with its card.
  7. The restore preview states the review row count it will add and the count it will keep from the device.
  8. A restore into an empty device is the only case where the result equals the backup exactly, and the summary says so.
  9. Restoring twice produces the same result the second time, because the union is unchanged.
  10. A test asserts that a restore of an older backup followed by a sync leaves the union of both sides' reviews.
- **Data:** no new table; restore path reads `reviews` and `cards`.
- **API and events:** restore path; event `reviews.restored`.
- **UI:** restore preview with the review counts and the affected-due-date count.
- **Repo placement:** backup and restore module, preview UI.
- **Dependencies:** HIS-052, HIS-053, HIS-191, HIS-190.
- **Acceptance:**
  - [ ] Restoring an older backup does not erase newer reviews.
  - [ ] The preview states both counts before confirming.
  - [ ] A second restore of the same backup changes nothing.
  - [ ] Page restore adds no review rows.
- **Test plan:** restore tests with fixture backups; an idempotency test.
- **Sources:** none external.
- **Baseline:** [~] Backup and restore exist for whole snapshots. [ ] No review-aware preview, no union replay on restore.
- **Arabic and RTL:** Preview counts use locale digits; due-date changes are stated as a count, not as a list of dates that would wrap badly.

### HIS-194 Deleting a card and keeping its history

- **Parent / sub-features:** parent HIS-190, children HIS-194.1 to HIS-194.3
- **What it does:** States what happens to review rows when a card is deleted, since deleting a card is how learners tidy a deck and should not rewrite their past.
- **Rules and edge cases:**
  1. Deleting a card moves it to trash (HIS-001) and leaves its review rows in place, attached to the card id.
  2. Restoring the card restores its scheduling state from the rows, with no change to the rows themselves.
  3. Purging the card removes its review rows, and the purge confirmation states how many reviews will be lost.
  4. Statistics stop counting a trashed card's reviews from the day it was trashed, and start again if it is restored, which is stated in the stats source list.
  5. A deck's lifetime review count keeps counting trashed cards' reviews until purge, so a learner does not see their history shrink on a tidy-up.
  6. A card deleted on one device and reviewed on another is restored by the merge rule (HIS-191) with the `deleted-elsewhere` note.
  7. Deleting a whole deck moves all its cards and keeps all reviews until purge.
  8. A review row whose card id no longer resolves after a purge is never left behind: the purge deletes both in one transaction.
  9. A learner can export the reviews of a card before purging, and the purge dialog offers it once.
  10. A test asserts the review count is unchanged by a delete-to-trash and reaches zero only at purge.
- **Data:** no new table; purge path deletes reviews in the same transaction.
- **API and events:** delete, restore and purge paths; events `card.trashed`, `card.purged`.
- **UI:** purge confirmation with the review count and an export option.
- **Repo placement:** card and trash modules, stats module.
- **Dependencies:** HIS-001, HIS-005, HIS-190, HIS-193.
- **Acceptance:**
  - [ ] Trash leaves the review count unchanged.
  - [ ] Purge removes card and reviews in one transaction.
  - [ ] Statistics exclude a trashed card from the trash date.
  - [ ] The purge dialog offers an export once.
- **Test plan:** integration tests for trash, restore and purge with row counts; a statistics test across the trash date.
- **Sources:** none external.
- **Baseline:** [~] Trash and purge exist for content. [ ] No review-aware purge or statistics rule.
- **Arabic and RTL:** The review count in the dialog uses locale digits and a localized plural form.

### HIS-195 History of settings that change study behavior

- **Parent / sub-features:** parent HIS-190, children HIS-195.1 to HIS-195.3
- **What it does:** States that changes to scheduling settings are recorded with the rows they affected, so a sudden change in intervals has an explanation.
- **Rules and edge cases:**
  1. A change to `desiredRetention`, the FSRS weight vector, `delayedFeedback` or the daily new-card limit is recorded with the time and the previous and new values.
  2. Review rows store the interval they produced, so a later settings change does not rewrite the meaning of past rows (HIS-190).
  3. The card details show "interval changed by a settings change on this date" when a card's interval was rescheduled by a settings action.
  4. A settings change never reschedules cards retroactively unless the learner runs an explicit reschedule action, which is recorded as its own event with the affected card count.
  5. A reschedule action is previewable: the count of cards whose due date moves and the direction.
  6. A reschedule is undoable only by restoring the previous settings and running it again, and the UI says so instead of offering a fake undo.
  7. A settings history entry is kept for the life of the deck and is not compacted, because it is small and it explains large effects.
  8. A personal override of a shared deck's settings (COL-160) is recorded per member and never in the deck's own history.
  9. Statistics that depend on retention state the settings period they cover when the settings changed inside the period.
  10. A test asserts that a settings change alone moves no due date, and that an explicit reschedule does.
- **Data:** `study_setting_changes` (id, scope_kind, scope_id, key, value_before, value_after, changed_by, at, reschedule_count).
- **API and events:** settings write path; events `study-settings.changed`, `study.rescheduled`.
- **UI:** settings change line in card details; reschedule preview.
- **Repo placement:** deck settings module, `packages/db/src/schema.ts`, deck view.
- **Dependencies:** HIS-190, COL-160, HIS-042.
- **Acceptance:**
  - [ ] A settings change alone moves no due date.
  - [ ] An explicit reschedule records the affected count and is previewable.
  - [ ] A member's override never appears in the deck's history.
  - [ ] Statistics state the settings period when it changed inside the period.
- **Test plan:** unit tests for the change record and reschedule; a two-member override test.
- **Sources:** none external.
- **Baseline:** [~] Deck-level `desiredRetention`, weights and `delayedFeedback` exist. [ ] No record of changes, no reschedule action, no period note in statistics.
- **Arabic and RTL:** Setting values are localized labels with numeric values in locale digits; the period note is one sentence naming two dates in the learner's format.
