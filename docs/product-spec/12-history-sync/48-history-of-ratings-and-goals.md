# 12.48 History of ratings and goals

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-610 ratings and COL-600 goals sync, restore and age.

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
- **Baseline:** [ ] Ratings do not exist to sync.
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
- **Baseline:** [ ] No history exists.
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
- **Baseline:** [ ] No rating restore exists.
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
- **Baseline:** [ ] No goal sync exists.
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
- **Baseline:** [ ] No goal history exists.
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
- **Baseline:** [ ] No cleanup exists.
- **Arabic and RTL:** None.
