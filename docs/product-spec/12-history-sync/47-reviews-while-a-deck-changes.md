# 12.47 Reviews made while a deck changes

**Status:** reachable - `apps/web/src/server/handlers/backup/route.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `revlog` (`packages/db/src/schema.ts:254`: epoch-ms id, cardId with no foreign key, rating, pre-review state, elapsed and scheduled days, timeMs, confidence, retrievability, reviewedAt) and `revlogUndos` (`:276`), `cards` (`:196`), `cardContentVersions` (`:179`), `sharedDecks` / `sharedDeckCopies` / `sharedDeckLog` (`:5807`, `:5829`, `:5844`) with `studySharedDeck` and `pushShareUpdate` (`packages/db/src/repos/shared-decks.ts:131` and :178), `syncStatus` (`:4983`), the merge path (`packages/db/src/sync.ts:725` `mergeBackup`, `packages/db/src/sync-report.ts:214` `mergeBackupLogged`), `restoreAll` (`packages/db/src/backup.ts:313`) and the backup route (`apps/web/src/server/handlers/backup/route.ts:86`), HIS-190 to HIS-195 (study progress history), HIS-500 to HIS-505 (card edit record), HIS-034 (sync and conflicts). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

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
- **Baseline:** [ ] Reviews carry no edit reference, and the log is append-only by rule. `revlog` (`packages/db/src/schema.ts:254`) holds `id` (epoch ms), `cardId` (`:258`), `rating`, the state before the review, `elapsedDays`, `scheduledDays`, `timeMs`, `confidence`, `retrievability` and `reviewedAt`, and no version id; the Hard Rule #8 comment at `:272`-`:274` states the table is never DELETEd or UPDATEd, so a reference cannot be back-filled by rewriting old rows. The link is missing in both directions: `cardContentVersions` (`:179`) has no revlog column, and its comment at `:177` says it is never scheduling state.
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
- **Baseline:** [~] The code states the opposite of a drop: review history is meant to outlive its card. `revlog.cardId` (`packages/db/src/schema.ts:258`) has no foreign key, and the sync table map gives the reason at `packages/db/src/sync.ts:607` (an append-only `revlog.card_id` "so history survives card deletion") with `strictParent: false` at `:623`. There is no card trash for rule 1 to use: `cards` (`:196`-`:253`) has `suspended` and `buryUntil` and no `deletedAt` or `trashedAt`, while trash exists for pages, blocks, database rows and notes (control: `trash` over `packages/db` and `packages/core` finds `access/effective-role.ts:35`, `blocks/tree.ts:649`, `databases/bulk-rows.ts:123` and `:144`, `commands/catalog.ts:39`). A deck delete cascades to its cards (`cards.deckId` to `decks.id`, `onDelete: 'cascade'`, `:200`-`:202`), so reviews can outlive every card row that carried them, and nothing drops or counts them. Rule 2 conflicts with Hard Rule #8 at `:272`; recorded as an owed decision, not resolved here.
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
- **Baseline:** [~] Schedules are per member because a shared deck is copied, not shared in place. `sharedDecks` (`packages/db/src/schema.ts:5807`) holds the share with a front-and-back `snapshot`, `sharedDeckCopies` (`:5829`) records each member's `copyDeckId`, and the comment at `:5828` states it: "A member's own deck copy of a share. Their answers and schedule stay in their own deck." `studySharedDeck` (`packages/db/src/repos/shared-decks.ts:131`) builds that copy, inserting each card with `due` set to the copy time, so a member starts fresh (rule 5); `sharedDeckLog` (`:5844`) logs share, update and removal with counts only. No per-member card state table exists (control: `export const \w*(CardState|CardUser|UserCard)\w* = table` over `schema.ts` finds nothing, while the same shape finds the four `user*` tables), so two members reviewing one card row cannot be expressed. Rule 3 is the one missing: `pushShareUpdate` (`packages/db/src/repos/shared-decks.ts:178`) pushes the owner's deck as a new share version and never rewrites a member's copy, and a member who already holds a copy is returned early at `:145`, so an edited card's text does not reach them.
- **Arabic and RTL:** None.

**The gap, stated once.** `pushShareUpdate` (`packages/db/src/repos/shared-decks.ts:178`) publishes the owner's deck as a new share version, and `studySharedDeck` (`:131`) returns early at `:145` for a member who already holds a copy. Between the two, a card the owner edits after a member has copied the deck never changes in that member's copy: the member keeps the old front and back with their own schedule, and nothing in the repo pushes the new text to them or tells them it exists.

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
- **Baseline:** [~] A card's location is a column, and a move writes nothing. `cards.deckId` (`packages/db/src/schema.ts:200`-`:202`) is the location and a foreign key to `decks`; no move function exists in `packages/db/src/repos/cards.ts` or `packages/db/src/repos/decks.ts` (control: `export function (move|transfer)\w*` over both files finds nothing, while the `deckId` writes there are the two inserts at `cards.ts:116` and `:150`). `cardContentVersions` (`:179`) stores content, format, author and source with no location column, so a move leaves no row for rule 5 to read. A cross-workspace move (rule 3) has no expression for cards: `decks` (`:112`) has no workspace column, and `workspaces` (`:3863`) scopes pages.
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
- **Baseline:** [~] There are two restore modes and only one of them merges. `mergeBackup` (`packages/db/src/sync.ts:725`) unions the append-only tables (`revlog` and `revlog_undos` at `:81`-`:82`, keyed `revlog:<id>` at `:426`-`:429`), gathers the merged histories of the touched cards (`:1430`-`:1438`), drops the undo tombstones (`:1460`-`:1466`) and replays what is left through `rescheduleCardHistory` (`:1509`-`:1512`), returning `inserted`, `updated`, `tombstoned` and `rescheduledCards` (`:75`); `mergeBackupLogged` (`packages/db/src/sync-report.ts:214`) writes one report row per merge with per-table details, keeping the newest 200. It is reached at `POST /api/backup?mode=merge` (`apps/web/src/server/handlers/backup/route.ts:86`-`:89`). The default replace mode is `restoreAll` (`packages/db/src/backup.ts:313`), which deletes every non-device-local table and inserts only the backup's rows, so replace mode does drop reviews made after the backup. Rules 1 to 3 hold for merge and not for replace; rule 5's match key is the revlog id (epoch ms), not card, time and rating, and rule 4's "duplicates" is not a counter because duplicates are absorbed by that key.
- **Restore default:** instance 1 in `appendix-restore-default.md`.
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
- **Baseline:** [~] The surface exists and it carries no review counts. `syncStatus` (`packages/db/src/schema.ts:4983`) is a singleton row with the last attempt, success and error, a classified error code, a `recentErrors` array capped at `SYNC_ERROR_KEEP = 20` (`packages/db/src/sync-status.ts:33`), and `lastPushTables`, a JSON object mapping table name to rows sent on the last push, counts only (`:5003`-`:5004`). Merge counters live in the merge report (`packages/db/src/sync-report.ts:13`-`:30`). Nothing holds the three review counts of rule 1, and no retention is 30 days: both stores are capped by row count. `SyncSummary` (`packages/core/src/share-channels/transport.ts:540`) is a share-channel sync summary, a different surface (control: the same grep finds it, so the name is taken but not for this).
- **Arabic and RTL:** The entry is Arabic-ready.
