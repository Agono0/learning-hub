# 12.110 Merge matching and insert rules

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/sync.ts lines 780 to 1100.

### HIS-1160 Order of matching in a merge

- **Parent / sub-features:** parent HIS-1000, children HIS-1160.1 to HIS-1160.2
- **What it does:** States the order a row is matched.
- **Rules and edge cases:**
  1. An incoming row is matched first by its natural key against the local rows.
  2. A shared key pairs the row with an identical local row not yet paired.
  3. Next a unique index match is tried.
  4. Last, a row with the same id and the same created time as a local row matches that row.
  5. A row that matches nothing is added.
  6. The first rule that finds a local row stops the search.
- **Data:** none.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match mergeBackup.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] `packages/db/src/sync.ts` matches by natural key, then a shared key pair, then a unique index, then same id and created time; the first match stops the search. Checked at commit 02520e00; the earlier mark line was malformed.
- **Arabic and RTL:** [x] sync.ts 806 to 880 read.

### HIS-1161 Match by a unique index

- **Parent / sub-features:** parent HIS-1000, children HIS-1161.1 to HIS-1161.2
- **What it does:** States the unique index match.
- **Rules and edge cases:**
  1. Every non primary unique index of the table is read from the database.
  2. An index is used only when no column of the incoming row is empty.
  3. A local row equal in every column of the index is the match.
  4. Values are compared after backup normalization.
  5. The first index with a match wins.
  6. This catches two devices that made the same unique name with different ids.
- **Data:** none.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match mergeBackup.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] `uniqueIndexesFor` in `packages/db/src/sync.ts` reads the unique indexes and skips an index when a column is empty. Checked at commit 02520e00; the earlier mark line was malformed.
- **Arabic and RTL:** [x] both read.

### HIS-1162 Match by id and created time

- **Parent / sub-features:** parent HIS-1000, children HIS-1162.1 to HIS-1162.2
- **What it does:** States the last resort match.
- **Rules and edge cases:**
  1. It applies to mutable tables with an integer id and a created time column.
  2. The incoming id must hit a local id.
  3. Both created times must be non empty and equal.
  4. An id hit with a different created time is not a match, so the row gets another id.
  5. Append only tables never use this rule.
  6. This keeps rows with no natural key from doubling on a second sync.
- **Data:** none.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match mergeBackup.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] `packages/db/src/sync.ts` matches by id only for a single integer key table with equal non-empty `created_at`, never for append-only tables. Checked at commit 02520e00; the earlier mark line was malformed.
- **Arabic and RTL:** [x] the block read.

### HIS-1163 Adding a row that matched nothing

- **Parent / sub-features:** parent HIS-1000, children HIS-1163.1 to HIS-1163.2
- **What it does:** States the insert rule.
- **Rules and edge cases:**
  1. The incoming id is kept when it is free.
  2. When the id is taken the row gets a new id.
  3. The map from the incoming id to the stored id is kept for child rows.
  4. Both paths count as inserted.
  5. The new row is added to the local lookups, so a later incoming row can match it.
  6. A table with no integer id column takes the next branch.
- **Data:** none.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match mergeBackup.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] `packages/db/src/sync.ts` has both insert paths (keep the id if free, else auto id) and updates the id and key maps. Checked at commit 02520e00; the earlier mark line was malformed.
- **Arabic and RTL:** [x] the block 4c read.

### HIS-1164 Tables with a composite or text key

- **Parent / sub-features:** parent HIS-1000, children HIS-1164.1 to HIS-1164.2
- **What it does:** States the insert or ignore case.
- **Rules and edge cases:**
  1. A table whose key is not a single integer id uses insert or ignore.
  2. An existing row with the same key is left as it is, never updated.
  3. Only a real insert counts as inserted.
  4. No id map is built for these tables.
  5. Child rows of such a table are not remapped by this path.
  6. A newer incoming value in these tables is lost on merge.
- **Data:** none.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match mergeBackup.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] `packages/db/src/sync.ts` inserts composite and text key rows with INSERT OR IGNORE and counts only changes above zero. Checked at commit 02520e00; the earlier mark line was malformed.
- **Arabic and RTL:** [x] block 4c read.

### HIS-1165 Review log ids

- **Parent / sub-features:** parent HIS-1000, children HIS-1165.1 to HIS-1165.2
- **What it does:** States the review log insert.
- **Rules and edge cases:**
  1. A review log id is a time in milliseconds.
  2. A review already present, by key, only records the id map and is not added again.
  3. A new review keeps its id unless a local row has it.
  4. On a taken id the id goes up by 1 until it is free.
  5. Each new review marks its card for a schedule replay.
  6. An undo row added also marks its card.
- **Data:** none.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match mergeBackup.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] `packages/db/src/sync.ts` keeps a review log id unless taken, then adds 1 until free, records the id map for a present review and marks the card for replay on a new review or an undo row. Checked at commit 02520e00; the earlier mark line was malformed.
- **Arabic and RTL:** [x] block 4a read.
