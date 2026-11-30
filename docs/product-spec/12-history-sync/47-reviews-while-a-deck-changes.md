# 12.47 Reviews made while a deck changes

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (noteBullets with `cardId`), `packages/db/src/sync.ts` (merge rules), HIS-190 to HIS-195 (study progress history), HIS-500 to HIS-505 (card edit record), HIS-034 (sync and conflicts). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member reviews cards offline while an editor changes or deletes those cards. When the review syncs, it points at text that moved on. These entries state what the review means then.

### HIS-530 A review of a card that was edited

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-530.1 to HIS-530.3
- **What it does:** States how an offline review is stored when the card changed meanwhile.
- **Rules and edge cases:**
  1. The review is kept and keeps the edit row id the member saw (HIS-501).
  2. If the edit was marked major, the review is flagged as on older text and does not advance the schedule.
  3. If the edit was minor, the review advances the schedule as normal.
  4. The member sees one summary of reviews flagged this way.
  5. A flagged review still counts in session totals, marked as older text.
  6. A test asserts the no-advance rule for major edits and the summary.
- **Data:** none beyond `edit_id` on rating rows.
- **API and events:** sync path; no new event.
- **UI:** a summary line after sync.
- **Repo placement:** `packages/core/src/study/stale-review.ts` (new).
- **Dependencies:** HIS-501, HIS-500, HIS-034.
- **Acceptance:**
  - [ ] Reviews keep their edit id.
  - [ ] Major edits stop schedule advance.
  - [ ] Minor edits do not.
  - [ ] The summary is shown once.
- **Test plan:** unit tests per rule; a sync test.
- **Sources:** none external.
- **Baseline:** [ ] Reviews carry no edit reference.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-531 A review of a card that was deleted

- **Parent / sub-features:** parent HIS-530, children HIS-531.1 to HIS-531.2
- **What it does:** States what happens to a review whose card is gone.
- **Rules and edge cases:**
  1. A card in trash accepts the review and keeps it with the card (HIS-194).
  2. A card deleted for good drops the review and counts it.
  3. Session totals keep the review in the member's own record as a deleted-card review.
  4. The member is told the count once.
  5. A restored card keeps reviews made while it was in trash.
  6. A test asserts the trash path and the dropped count.
- **Data:** none.
- **API and events:** none.
- **UI:** a drop count line.
- **Repo placement:** `packages/core/src/study/deleted-review.ts` (new).
- **Dependencies:** HIS-530, HIS-194, HIS-470.
- **Acceptance:**
  - [ ] Trash keeps reviews.
  - [ ] Final deletes drop and count.
  - [ ] Session totals stay.
  - [ ] Restores keep trash-time reviews.
- **Test plan:** unit tests per state.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for reviews of deleted cards.
- **Arabic and RTL:** The count line is Arabic-ready.

### HIS-532 Two members review one shared card

- **Parent / sub-features:** parent HIS-530, children HIS-532.1 to HIS-532.2
- **What it does:** States that review state is per member even on a shared card.
- **Rules and edge cases:**
  1. Each member has their own schedule for a shared card.
  2. A review by one member never changes another's schedule.
  3. A card edit changes the text for all and keeps each member's schedule.
  4. Group totals are computed from counts, not from copied schedules (HIS-471).
  5. A member who copies the deck starts with fresh schedules.
  6. A test asserts schedule independence.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/study/member-schedule.ts` (new).
- **Dependencies:** HIS-530, HIS-471.
- **Acceptance:**
  - [ ] Schedules are per member.
  - [ ] Reviews do not cross members.
  - [ ] Edits keep schedules.
  - [ ] Copies start fresh.
- **Test plan:** unit tests with two members.
- **Sources:** none external.
- **Baseline:** [ ] Per-member schedules on shared cards are not stated.
- **Arabic and RTL:** None.

### HIS-533 A card moved between decks

- **Parent / sub-features:** parent HIS-530, children HIS-533.1 to HIS-533.2
- **What it does:** States how review state follows a moved card.
- **Rules and edge cases:**
  1. A card moved within a workspace keeps each member's schedule.
  2. A card moved to a deck a member cannot read hides it from them and keeps their schedule.
  3. A card moved to another workspace is a new card there and starts fresh (HIS-311).
  4. Reviews made offline on the old location apply to the card id and survive the move.
  5. A move is recorded in the card edit rows as a location change (HIS-500).
  6. A test asserts the in-workspace keep and the cross-workspace fresh start.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/study/card-move.ts` (new).
- **Dependencies:** HIS-530, HIS-311, HIS-500.
- **Acceptance:**
  - [ ] Schedules survive in-workspace moves.
  - [ ] Hidden cards keep schedules.
  - [ ] Cross-workspace moves start fresh.
  - [ ] Moves are recorded.
- **Test plan:** unit tests per move.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for moved cards.
- **Arabic and RTL:** None.

### HIS-534 Merging a deck from a restore

- **Parent / sub-features:** parent HIS-530, children HIS-534.1 to HIS-534.2
- **What it does:** States how a restore interacts with reviews done since the backup.
- **Rules and edge cases:**
  1. A restore of progress never lowers a card's review count below the current value (HIS-193).
  2. Reviews done after the backup stay and are merged with restored ones by time.
  3. A schedule is recomputed from the merged review list, not copied from the backup.
  4. The restore summary states how many reviews were merged and how many were duplicates.
  5. Duplicates are matched by card id, time and rating.
  6. A test asserts the merge, the recompute and the duplicate count.
- **Data:** none.
- **API and events:** restore path; no new event.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/study/restore-merge.ts` (new).
- **Dependencies:** HIS-530, HIS-193, HIS-191.
- **Acceptance:**
  - [ ] Counts never drop.
  - [ ] Reviews merge by time.
  - [ ] Schedules are recomputed.
  - [ ] Duplicates are counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [~] Progress restore is described in HIS-193; the merge with newer reviews is not.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-535 Telling the member what changed under them

- **Parent / sub-features:** parent HIS-530, children HIS-535.1 to HIS-535.2
- **What it does:** States the one place a member sees these effects.
- **Rules and edge cases:**
  1. A sync summary lists flagged reviews, dropped reviews and merged duplicates with counts.
  2. It appears once per sync that had any, not on empty syncs.
  3. It links to the cards still present.
  4. It stays in the sync log for 30 days (proposal).
  5. It never names the editor who changed the card.
  6. A test asserts the empty-sync silence and the no-editor-name rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a summary entry in the sync status surface (HIS-033).
- **Repo placement:** `packages/core/src/study/sync-summary.ts` (new).
- **Dependencies:** HIS-530, HIS-033.
- **Acceptance:**
  - [ ] Three counts appear.
  - [ ] Empty syncs say nothing.
  - [ ] Present cards are linked.
  - [ ] No editor is named.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [ ] No such summary exists.
- **Arabic and RTL:** The entry is Arabic-ready.
