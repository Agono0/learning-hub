# 09.173 Channel collection store

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-collections.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1760 Saving a collection

- **Parent / sub-features:** parent COL-1740, children COL-1760.1 to COL-1760.2
- **What it does:** States the store save.
- **Rules and edge cases:**
  1. The collection is parsed against the schema; a bad one throws.
  2. The row is inserted, or replaced when the id exists.
  3. The title, owner handle and updated time are copied to columns for the list.
  4. The updated time is the one in the collection, not set by the store.
  5. The result is ok true with the checked collection.
  6. A test asserts replace by id.
- **Data:** channel_collections.
- **API and events:** saveCollection.
- **UI:** ok.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`
- **Dependencies:** COL-1740
- **Acceptance:**
  - [ ] Upsert.
  - [ ] Client time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] saveCollection does this.
- **Arabic and RTL:** None.

### COL-1761 Collection list order

- **Parent / sub-features:** parent COL-1760, children COL-1761.1 to COL-1761.2
- **What it does:** States the list.
- **Rules and edge cases:**
  1. The list is ordered by the stored updated time, newest first.
  2. Each entry has id, title, owner handle, channel count and updated time.
  3. The channel count is found by parsing the stored JSON of each row.
  4. One row that does not parse breaks the whole list.
  5. A count column is proposed.
  6. A test asserts the order.
- **Data:** channel_collections.
- **API and events:** listCollections.
- **UI:** list.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`
- **Dependencies:** COL-1760
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Parse each row.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] listCollections does this.
- **Arabic and RTL:** None.

### COL-1762 Reading one collection

- **Parent / sub-features:** parent COL-1760, children COL-1762.1 to COL-1762.2
- **What it does:** States the get.
- **Rules and edge cases:**
  1. A missing id returns nothing.
  2. A stored value is parsed against the schema on each read and throws if it no longer fits.
  3. The full manifests are returned.
  4. The routes answer 404 for a missing one.
  5. The panel never fetches one, only the list.
  6. A test asserts the 404 mapping.
- **Data:** channel_collections.
- **API and events:** getCollection.
- **UI:** collection.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`
- **Dependencies:** COL-1760
- **Acceptance:**
  - [ ] Parse each read.
  - [ ] 404 at routes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] getCollection does this.
- **Arabic and RTL:** None.

### COL-1763 Deleting a collection

- **Parent / sub-features:** parent COL-1760, children COL-1763.1 to COL-1763.2
- **What it does:** States the delete.
- **Rules and edge cases:**
  1. The row is deleted by id.
  2. Zero rows deleted returns ok false with collection not found.
  3. Subscriptions made from the collection are untouched.
  4. Hosted channels named in it are untouched.
  5. There is no confirmation at this layer.
  6. A test asserts that subscriptions survive.
- **Data:** channel_collections.
- **API and events:** deleteCollection.
- **UI:** ok.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`
- **Dependencies:** COL-1760
- **Acceptance:**
  - [ ] No cascade.
  - [ ] 404 text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] deleteCollection does this.
- **Arabic and RTL:** None.

### COL-1764 Collection ids are global

- **Parent / sub-features:** parent COL-1760, children COL-1764.1 to COL-1764.2
- **What it does:** States the id rule.
- **Rules and edge cases:**
  1. The id is the only key.
  2. Saving with an id that exists replaces that collection without a warning.
  3. Two members of one install share the id space.
  4. The panel does not check for an existing id before save.
  5. A refusal or a suggested new id is proposed.
  6. A test documents the silent replace.
- **Data:** channel_collections.
- **API and events:** saveCollection.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`
- **Dependencies:** COL-1760
- **Acceptance:**
  - [ ] Silent replace.
  - [ ] One id space.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] onConflictDoUpdate and the panel code show it.
- **Arabic and RTL:** None.

### COL-1765 Stored copy and the title columns

- **Parent / sub-features:** parent COL-1760, children COL-1765.1 to COL-1765.2
- **What it does:** States that columns can drift from the JSON.
- **Rules and edge cases:**
  1. The title and owner are stored twice, in columns and in the JSON.
  2. They are written together in one statement.
  3. A read uses the columns for the list and the JSON for the count.
  4. A manual edit of one of them would drift.
  5. No repair is built.
  6. A test asserts that save writes both.
- **Data:** channel_collections.
- **API and events:** saveCollection.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-collections.ts`
- **Dependencies:** COL-1760
- **Acceptance:**
  - [ ] Two copies.
  - [ ] Same write.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the values and set blocks write both.
- **Arabic and RTL:** None.
