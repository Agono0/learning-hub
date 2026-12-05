# 09.145 History rows in a merge

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading the append only and insert branches of mergeBackup in packages/db/src/sync.ts. Folder 26 owns the merge engine; this file states what a member sees. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1480 Append only tables never change old rows

- **Parent / sub-features:** parent COL-010, children COL-1480.1 to COL-1480.2
- **What it does:** States the rule for history tables.
- **Rules and edge cases:**
  1. In an append only table, a matched local row is never changed.
  2. A row only in the backup is inserted.
  3. A matched row maps the backup's id to the local id for later references.
  4. Matching uses natural keys, then signature columns, then unique columns.
  5. So the same review on two devices is stored once.
  6. A test asserts that a matched row stays as it was.
- **Data:** APPEND_ONLY_TABLES.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] No edits.
  - [ ] Dedupe by key.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts branch 4a continues after mapping the id.
- **Arabic and RTL:** None.

### COL-1481 Review ids are time based

- **Parent / sub-features:** parent COL-1480, children COL-1481.1 to COL-1481.2
- **What it does:** States how review row ids are chosen.
- **Rules and edge cases:**
  1. revlog ids are time values in milliseconds, not counters.
  2. If the incoming id is taken locally, 1 is added until it is free.
  3. The id map records the final id.
  4. The card of every inserted review is marked as touched.
  5. A review that is already present is not counted as inserted.
  6. A test asserts that two different reviews with one id both survive.
- **Data:** revlog.id.
- **API and events:** inserted count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1480
- **Acceptance:**
  - [ ] Bump until free.
  - [ ] Card marked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts loops while localById has the id.
- **Arabic and RTL:** None.

### COL-1482 Other history tables

- **Parent / sub-features:** parent COL-1480, children COL-1482.1 to COL-1482.2
- **What it does:** States how non review history rows are inserted.
- **Rules and edge cases:**
  1. The backup's id is kept when it is free locally.
  2. If it is taken, a new auto id is made.
  3. The id map records the result so child rows can follow.
  4. Each insert adds 1 to inserted.
  5. Rows are never merged field by field.
  6. A test asserts that a taken id gets a new id.
- **Data:** history rows.
- **API and events:** inserted count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1480
- **Acceptance:**
  - [ ] Keep if free.
  - [ ] Else new id.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts uses insertWithAllCols or insertAutoId.
- **Arabic and RTL:** None.

### COL-1483 Undone reviews arrive too

- **Parent / sub-features:** parent COL-1480, children COL-1483.1 to COL-1483.2
- **What it does:** States how an undo travels.
- **Rules and edge cases:**
  1. revlog_undos is append only like the review table.
  2. A new undo row marks its card as touched.
  3. The card is then replayed without the undone review.
  4. An undo on one device therefore removes that review's effect on the other.
  5. The review row itself stays in the table.
  6. A test asserts that the card is touched by an undo row.
- **Data:** revlog_undos.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1480
- **Acceptance:**
  - [ ] Undo travels.
  - [ ] Row stays.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts marks the card for revlog_undos rows.
- **Arabic and RTL:** None.

### COL-1484 Tables with a composite or text key

- **Parent / sub-features:** parent COL-1480, children COL-1484.1 to COL-1484.2
- **What it does:** States how rows without a single number key are inserted.
- **Rules and edge cases:**
  1. Such rows use INSERT OR IGNORE on all columns.
  2. A row that already exists by key is ignored.
  3. Only a real insert adds 1 to the inserted count.
  4. No update path exists for these rows.
  5. Changes to such a row on another device are not carried over.
  6. A test asserts that an ignored row does not count.
- **Data:** composite key tables.
- **API and events:** inserted count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1480
- **Acceptance:**
  - [ ] Ignore if present.
  - [ ] No update.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts branch 4c uses INSERT OR IGNORE for them.
- **Arabic and RTL:** None.

### COL-1485 Insert keeps the local id free

- **Parent / sub-features:** parent COL-1480, children COL-1485.1 to COL-1485.2
- **What it does:** States how a new mutable row gets its id.
- **Rules and edge cases:**
  1. A new row from the backup keeps its id when the id is free.
  2. If the id is taken by another row, a new id is made.
  3. The backup's id maps to the final id for child rows.
  4. The new row is added to the lookup tables so later rows can match it.
  5. Both paths add 1 to inserted.
  6. A test asserts that a child row follows the new id.
- **Data:** id map.
- **API and events:** inserted count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1480
- **Acceptance:**
  - [ ] Id kept if free.
  - [ ] Children follow.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts branch 4c does this.
- **Arabic and RTL:** None.
