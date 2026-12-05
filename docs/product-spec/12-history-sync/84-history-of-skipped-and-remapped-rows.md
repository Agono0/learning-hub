# 12.84 History of skipped and remapped rows

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/sync.ts (mergeBackup: tombstones, ambiguous keys, foreign key remap, duplicate cleanup). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Skipped rows are not reported today.

### HIS-900 Skipped rows in a merge

- **Parent / sub-features:** parent HIS-001, children HIS-900.1 to HIS-900.2
- **What it does:** Lists the reasons mergeBackup passes over an incoming row.
- **Rules and edge cases:**
  1. A row whose strict parent is missing locally is skipped with no error and no count.
  2. A row with a newer or equal deletion tombstone is skipped and counted as tombstoned.
  3. A row from a skipped table (sync_configs, focus_bridge, online_identity, push_subscriptions, online_prefs, schema_migrations) is never read.
  4. A row with an unknown column fails the whole merge with a ValidationError naming the column.
  5. A skipped row is not listed anywhere in the result.
  6. A test asserts that a row with a missing strict parent is skipped silently.
- **Data:** none.
- **API and events:** none.
- **UI:** a skipped rows count (proposal).
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-001, HIS-880
- **Acceptance:**
  - [ ] Reasons listed.
  - [ ] Silent skip noted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts skips rows for these reasons; the result carries no skipped count.
- **Arabic and RTL:** Counts follow the locale digits.

### HIS-901 Tombstone comparison operators

- **Parent / sub-features:** parent HIS-900, children HIS-901.1 to HIS-901.2
- **What it does:** Pins the two time comparisons.
- **Rules and edge cases:**
  1. A local row is deleted when the tombstone time is later than the row time (strictly greater).
  2. An incoming row is skipped when the tombstone time is later than or equal to the row time.
  3. The row time is the first present of updated_at, completed_at, unlocked_at, issued_at, reviewed_at, created_at.
  4. A row with no time counts as the string 0.
  5. A tie therefore favors the deletion for incoming rows only.
  6. A test asserts that an equal time skips an incoming row and keeps a local one.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-900
- **Acceptance:**
  - [ ] Strict versus equal.
  - [ ] Time order of fields.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts uses > for local pruning and >= for incoming rows.
- **Arabic and RTL:** Times use the locale calendar.

### HIS-902 Ambiguous keys

- **Parent / sub-features:** parent HIS-900, children HIS-902.1 to HIS-902.2
- **What it does:** Handles rows that share a natural key.
- **Rules and edge cases:**
  1. Two rows with one natural key, for example created in the same millisecond, make the key ambiguous.
  2. An ambiguous key never matches a row by key.
  3. A not yet paired identical local row is paired instead, so a re merge does not insert it again.
  4. Ambiguous local keys also stop tombstone pruning for those rows.
  5. Append only tables never use the pairing.
  6. A test asserts that re merging the same snapshot inserts nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-900
- **Acceptance:**
  - [ ] No re insert.
  - [ ] Pairing by content.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts tracks ambiguousLocal and ambiguousIncoming sets and pairs identical rows.
- **Arabic and RTL:** None.

### HIS-903 Foreign key remap

- **Parent / sub-features:** parent HIS-900, children HIS-903.1 to HIS-903.2
- **What it does:** Specifies how child rows follow remapped parents.
- **Rules and edge cases:**
  1. Parent tables merge before children in a computed table order.
  2. Each child's foreign key is rewritten through the parent's id map.
  3. When no map entry exists and the parent is strict, the parent must already exist locally.
  4. A non strict missing parent does not skip the row.
  5. Foreign key checks are deferred to the end of the transaction.
  6. A test asserts that a child follows a remapped parent.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-900
- **Acceptance:**
  - [ ] Order parent first.
  - [ ] Strict parent rule.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts remaps through idMaps with mergeTableOrder.
- **Arabic and RTL:** None.

### HIS-904 Card pair order

- **Parent / sub-features:** parent HIS-900, children HIS-904.1 to HIS-904.2
- **What it does:** Restores order after a remap.
- **Rules and edge cases:**
  1. interference_pairs and interference_drills store the smaller card id first.
  2. A remap can flip the two ids.
  3. The merge swaps them back when card_a_id is larger than card_b_id.
  4. The natural key for these rows is order independent.
  5. Rows with non numeric ids are left as they are.
  6. A test asserts that a flipped pair is stored smaller first.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-900
- **Acceptance:**
  - [ ] Order restored.
  - [ ] Key order free.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts swaps the ids after remapping; pairIds gives the order free key.
- **Arabic and RTL:** None.

### HIS-905 Local duplicate cleanup

- **Parent / sub-features:** parent HIS-900, children HIS-905.1 to HIS-905.2
- **What it does:** Describes the one time repair of old duplicates.
- **Rules and edge cases:**
  1. In quick_captures, task_views, task_time_logs, task_reminders, task_attachments and simple_counter_logs, rows equal in every non id column are collapsed.
  2. The lowest id stays.
  3. No tombstone is written for the removed rows.
  4. A device that still holds the duplicates can re add extras until it has merged once itself.
  5. Only tables with a single integer id key are cleaned.
  6. A test asserts that the lowest id stays.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-900
- **Acceptance:**
  - [ ] Lowest id kept.
  - [ ] No tombstone.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts runs this for EXACT_DEDUPE_TABLES.
- **Arabic and RTL:** None.
