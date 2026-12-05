# 12.48 History of ratings and goals

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `revlog` (`packages/db/src/schema.ts:254`) and `revlogUndos` (`:276`), the append-only merge list and keys (`packages/db/src/sync.ts:81`-`:82`, `:426`-`:429`), `goals` (`schema.ts:788`) with its repo (`packages/db/src/repos/goals.ts`: `updateGoal` at :118, `deleteGoal` at :156, `reconcileGoal` at :228), `sync_tombstones` (`schema.ts:1637`) and `pendingTombstone` (`sync.ts:1564`), `mergeBackup` (`sync.ts:725`) and `restoreAll` (`packages/db/src/backup.ts:313`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-610 ratings and COL-600 goals sync, restore and age.

### HIS-540 Syncing a rating

- **Parent / sub-features:** parent HIS-000, children HIS-540.1 to HIS-540.2
- **What it does:** A rating syncs as a per-member row with the latest change winning.
- **Rules and edge cases:**
  1. Two devices of one member merge by latest change time.
  2. A removal wins over an older rating.
  3. A rating on a deck the member lost access to is hidden, not deleted.
  4. Regaining access shows it again.
  5. Sync never creates a rating for another member.
  6. A test asserts the latest-wins merge.
- **Data:** none beyond COL-610.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/ratings.ts` (new).
- **Dependencies:** COL-610, HIS-034
- **Acceptance:**
  - [ ] L
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] s
  - [ ] t
  - [ ]
  - [ ] c
  - [ ] h
  - [ ] a
  - [ ] n
  - [ ] g
  - [ ] e
  - [ ]
  - [ ] w
  - [ ] i
  - [ ] n
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] m
  - [ ] o
  - [ ] v
  - [ ] a
  - [ ] l
  - [ ] s
  - [ ]
  - [ ] w
  - [ ] i
  - [ ] n
  - [ ]
  - [ ] o
  - [ ] v
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] o
  - [ ] l
  - [ ] d
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] r
  - [ ] o
  - [ ] w
  - [ ] s
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [~] Ratings exist and they sync, but as an append-only union rather than latest-wins. A rating is a `revlog` row (`packages/db/src/schema.ts:254`, id = epoch ms); `revlog` sits in the append-only list (`packages/db/src/sync.ts:81`) and is keyed `revlog:<id>` (`:426`-`:429`), so two devices keep both reviews of the same card instead of one overwriting the other, while the mutable tables resolve by timestamp (`:1613` `rowTimestamp`, `:1073` where a newer tombstone prunes a local row). A removal is a `revlog_undos` tombstone (`schema.ts:276`, synced at `sync.ts:82`, key `:429`) that derived views filter out (`:272`-`:274`), not a rating that loses. There is no per-member rating row: the database belongs to one member, so rules 3 to 5 (hidden on lost access, shown again, never another member's) have no column to act on.
- **Arabic and RTL:** None.

### HIS-541 Rating history

- **Parent / sub-features:** parent HIS-540, children HIS-541.1 to HIS-541.2
- **What it does:** States the record of rating changes.
- **Rules and edge cases:**
  1. Only the member sees their own change list.
  2. Each change keeps old value, new value and time.
  3. The list keeps the last 20 changes per deck (proposal).
  4. Owners see none of it.
  5. Account deletion removes it (HIS-430).
  6. A test asserts the 20-row cap.
- **Data:** rating change rows.
- **API and events:** none.
- **UI:** a history link on the member's own rating.
- **Repo placement:** `packages/core/src/history/ratings.ts` (new).
- **Dependencies:** HIS-540, HIS-430
- **Acceptance:**
  - [ ] P
  - [ ] r
  - [ ] i
  - [ ] v
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] c
  - [ ] a
  - [ ] p
  - [ ] p
  - [ ] e
  - [ ] d
  - [ ]
  - [ ] a
  - [ ] t
  - [ ]
  - [ ] 2
  - [ ] 0
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the cap is our proposal.
- **Baseline:** [~] The history is `revlog` itself. Each row keeps the state before the review (`packages/db/src/schema.ts:259`), elapsed and scheduled days, `timeMs`, `confidence`, `retrievability` and `reviewedAt` (`:264`), and Hard Rule #8 keeps the table append-only (`:272`-`:274`). What the entry asks for is absent: there is no 20-row cap and no deletion of old reviews (no `DELETE FROM revlog` in `packages`; the undo path writes `revlog_undos` instead, stated at `packages/db/src/repos/fsrs.ts:298`), and rows are not scoped to a deck, since `revlog` carries `cardId` only (`:258`), so a per-deck list is a join through `cards.deckId`.
- **Arabic and RTL:** None.

### HIS-542 Restoring ratings

- **Parent / sub-features:** parent HIS-540, children HIS-542.1 to HIS-542.2
- **What it does:** States restore behavior.
- **Rules and edge cases:**
  1. A backup restore brings back the member's own ratings only.
  2. Restored rows lose to newer live rows (HIS-534 rule).
  3. Ratings of other members are never restored from a member backup.
  4. A workspace bundle restore brings back totals only.
  5. The summary states counts restored and skipped.
  6. A test asserts the own-only rule.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/ratings.ts` (new).
- **Dependencies:** HIS-540, HIS-050
- **Acceptance:**
  - [ ] O
  - [ ] w
  - [ ] n
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] l
  - [ ] y
  - [ ] ;
  - [ ]
  - [ ] n
  - [ ] e
  - [ ] w
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] w
  - [ ] i
  - [ ] n
  - [ ] s
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [~] Restore exists in two modes with opposite effects on a newer rating. `?mode=merge` runs `mergeBackup` (`packages/db/src/sync.ts:725`), which unions `revlog` and `revlog_undos` and replays the merged history through `rescheduleCardHistory`, so a restored older rating is kept next to the live one rather than losing to it; the default replace mode `restoreAll` (`packages/db/src/backup.ts:313`) truncates every table and reinserts the file's rows, which does drop the newer live rows. Counts: merge returns `inserted`, `updated`, `tombstoned` and `rescheduledCards` (`sync.ts:75`), stored by `mergeBackupLogged` (`packages/db/src/sync-report.ts:214`); `restoreAll` returns `RestoreResult` (`backup.ts:302`). Own-only (rules 1 and 3) has no expression: the file is one member's database.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-543 Syncing a goal

- **Parent / sub-features:** parent HIS-540, children HIS-543.1 to HIS-543.2
- **What it does:** States goal sync for members.
- **Rules and edge cases:**
  1. Goal rows sync from the workspace as events (HIS-171).
  2. Personal progress syncs only to the member's devices.
  3. An offline device shows the last known total with an age note.
  4. A goal closed while offline shows closed on sync.
  5. An opt-out syncs to all of the member's devices.
  6. A test asserts the offline closed state.
- **Data:** none beyond COL-600.
- **API and events:** sync path.
- **UI:** an age note.
- **Repo placement:** `packages/core/src/sync/goals.ts` (new).
- **Dependencies:** COL-600, HIS-171
- **Acceptance:**
  - [ ] E
  - [ ] v
  - [ ] e
  - [ ] n
  - [ ] t
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] y
  - [ ] n
  - [ ] c
  - [ ] ;
  - [ ]
  - [ ] p
  - [ ] r
  - [ ] o
  - [ ] g
  - [ ] r
  - [ ] e
  - [ ] s
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] t
  - [ ] a
  - [ ] y
  - [ ] s
  - [ ]
  - [ ] p
  - [ ] r
  - [ ] i
  - [ ] v
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [~] Goals sync as rows, not as events. `goals` (`packages/db/src/schema.ts:788`: wish, outcome, obstacle, if/then plan, status, progressPct, dueDate, createdAt, and no updatedAt) is keyed for merge at `packages/db/src/sync.ts:398`, its quote link at `:639`-`:641`, and a wish edit tombstones the old natural key so other devices follow (`sync.ts:1617`-`:1628`, written from `packages/db/src/repos/goals.ts:140`-`:143`). There is no goal event to sync: `goal.created`, `goal.closed`, `goal.deleted` and `goal.updated` return nothing across `packages/db` and `packages/core` (control: the same grep shape finds `tag.merged` and `tag.deleted` in the tags repo). Rule 2's "progress syncs only to the member's devices" has no expression, because progress is a column on the synced row.
- **Arabic and RTL:** The note is Arabic-ready.

### HIS-544 Goal history

- **Parent / sub-features:** parent HIS-540, children HIS-544.1 to HIS-544.2
- **What it does:** States the record of goal changes.
- **Rules and edge cases:**
  1. Creation, recompute, close and delete are recorded.
  2. Owners and editors see the record.
  3. Members see the record without individual progress.
  4. The record is kept 1 year (proposal).
  5. A deleted goal keeps a tombstone line.
  6. A test asserts the four recorded events.
- **Data:** goal history rows.
- **API and events:** none.
- **UI:** a history list on the goal.
- **Repo placement:** `packages/core/src/history/goals.ts` (new).
- **Dependencies:** HIS-540, COL-603
- **Acceptance:**
  - [ ] F
  - [ ] o
  - [ ] u
  - [ ] r
  - [ ]
  - [ ] e
  - [ ] v
  - [ ] e
  - [ ] n
  - [ ] t
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] 1
  - [ ]
  - [ ] y
  - [ ] e
  - [ ] a
  - [ ] r
  - [ ] ;
  - [ ]
  - [ ] t
  - [ ] o
  - [ ] m
  - [ ] b
  - [ ] s
  - [ ] t
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] k
  - [ ] e
  - [ ] p
  - [ ] t
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; retention is our proposal.
- **Baseline:** [ ] Nothing records a goal's creation, recompute, close or delete. `goals` (`packages/db/src/schema.ts:788`) keeps current state with a `createdAt` and no `updatedAt`; `updateGoal` (`packages/db/src/repos/goals.ts:118`) rewrites the row in place, `reconcileGoal` (`:228`) recomputes progress in place, and `deleteGoal` (`:156`) hard-deletes the row and its quote links, leaving only a sync tombstone (`sync_tombstones`, `schema.ts:1637`: table name, record key, deleted time, no actor) written through `pendingTombstone` (`packages/db/src/sync.ts:1564`). Rule 5's tombstone line therefore exists as a sync marker with no author, and rules 1 to 4 have nothing behind them.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-545 Aging out

- **Parent / sub-features:** parent HIS-540, children HIS-545.1 to HIS-545.2
- **What it does:** States cleanup of old rows.
- **Rules and edge cases:**
  1. Closed goal progress rows are removed 30 days after close (COL-605).
  2. Rating change rows beyond the cap are removed oldest first.
  3. Cleanup runs on sync, not in the background.
  4. Cleanup never removes totals.
  5. A cleanup count appears in the sync summary (HIS-535).
  6. A test asserts totals survive cleanup.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/cleanup.ts` (new).
- **Dependencies:** HIS-540, COL-605, HIS-535
- **Acceptance:**
  - [ ] P
  - [ ] r
  - [ ] o
  - [ ] g
  - [ ] r
  - [ ] e
  - [ ] s
  - [ ] s
  - [ ]
  - [ ] g
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] a
  - [ ] f
  - [ ] t
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] 3
  - [ ] 0
  - [ ]
  - [ ] d
  - [ ] a
  - [ ] y
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] t
  - [ ] o
  - [ ] t
  - [ ] a
  - [ ] l
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] t
  - [ ] a
  - [ ] y
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] Neither half of the rule has anything to run on. There are no goal progress rows to remove 30 days after close: progress is the `goals.progressPct` column (`packages/db/src/schema.ts:788`), and the only `*Progress*` tables are `lesson_progress` (`:641`), `seasonal_progress` (`:2020`) and `analogy_progress` (`:8128`), none of them a goal's. And there is no rating cap to enforce: `revlog` is never DELETEd (`:272`-`:274`, restated at `packages/db/src/repos/fsrs.ts:298`), so rule 2's "oldest first" has no implementation and no cap to reach.
- **Arabic and RTL:** None.
