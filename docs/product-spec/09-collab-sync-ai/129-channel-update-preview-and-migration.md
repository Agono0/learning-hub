# 09.129 Channel update preview and migration

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/engine.ts (diffVersions, pendingVersions, applyAllPendingVersions, applyChannelUpdate, migrateV1Envelope). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Revision numbers decide what changed.

### COL-1320 Update preview by version diff

- **Parent / sub-features:** parent COL-010, children COL-1320.1 to COL-1320.2
- **What it does:** Shows a subscriber what an update changes before they apply it.
- **Rules and edge cases:**
  1. diffVersions returns addedIds, removedIds, changedIds and unchangedIds.
  2. An item is added when its id is new in the later version.
  3. An item is changed when its revision differs between the versions.
  4. An item is removed when its id is missing from the later version.
  5. Items with the same revision are unchanged even if content differs.
  6. A test asserts that a revision match counts as unchanged.
- **Data:** none.
- **API and events:** diffVersions in the engine.
- **UI:** a preview list with four groups.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Four groups.
  - [ ] Revision decides.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts computes the diff; no preview UI.
- **Arabic and RTL:** Group labels are translated and ids stay Latin.

### COL-1321 Pending versions order

- **Parent / sub-features:** parent COL-1320, children COL-1321.1 to COL-1321.2
- **What it does:** Defines which versions a subscriber is behind.
- **Rules and edge cases:**
  1. pendingVersions returns manifest versions greater than the subscription's localVersion.
  2. The list is oldest first.
  3. A subscriber at the newest version gets an empty list.
  4. A manifest holds at most MAX_VERSIONS_PER_MANIFEST (200) versions.
  5. A subscriber with localVersion 0 gets every version.
  6. A test asserts that the order is ascending.
- **Data:** none.
- **API and events:** pendingVersions in the engine.
- **UI:** an updates count badge.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1320
- **Acceptance:**
  - [ ] Ascending.
  - [ ] Empty when current.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts has pendingVersions; no badge.
- **Arabic and RTL:** Digits follow the locale.

### COL-1322 Apply all pending versions

- **Parent / sub-features:** parent COL-1320, children COL-1322.1 to COL-1322.2
- **What it does:** Describes the batch apply.
- **Rules and edge cases:**
  1. Each version is applied in order with applyChannelUpdate.
  2. Counts of added, updated and removed items add up across versions.
  3. Conflicts are collected in a set, so an item that conflicts twice counts once.
  4. The conflict list is sorted.
  5. newVersion is the last applied version, or the old local version (default 1) when none applied.
  6. A test asserts that a twice conflicting item counts once.
- **Data:** none.
- **API and events:** applyAllPendingVersions in the engine.
- **UI:** an apply all action.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1320, COL-1321
- **Acceptance:**
  - [ ] Counts add up.
  - [ ] Conflicts deduped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts applies and folds results; no UI.
- **Arabic and RTL:** Counts follow the locale digits.

### COL-1323 Removed items stay local

- **Parent / sub-features:** parent COL-1320, children COL-1323.1 to COL-1323.2
- **What it does:** States what removal means for a subscriber.
- **Rules and edge cases:**
  1. When the publisher removes an item, removedCount goes up.
  2. The local copy and its learner state are kept.
  3. Learner created items (no channel item id) are never touched.
  4. The removal is shown as no longer in the channel, not as deleted.
  5. A removed item stops receiving updates.
  6. A test asserts that the local copy is kept.
- **Data:** none.
- **API and events:** removedCount in the merge result.
- **UI:** a no longer in channel label.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1320
- **Acceptance:**
  - [ ] Copy kept.
  - [ ] Label shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] applyChannelUpdate keeps the local copy and counts it removed; no label.
- **Arabic and RTL:** The label is translated.

### COL-1324 Migrate a v1 share envelope

- **Parent / sub-features:** parent COL-1320, children COL-1324.1 to COL-1324.2
- **What it does:** Turns an old one shot share into a channel.
- **Rules and edge cases:**
  1. migrateV1Envelope builds a channel manifest at version 1.
  2. Item ids come from the data's own id when it is a non empty string, else item-1, item-2 and so on by position.
  3. When the envelope has no items, one item item-1 holds the whole data.
  4. The changelog reads: Migrated from an lh-share/v1 envelope.
  5. Type, title, description, author handle and visibility are carried over.
  6. A test asserts positional ids for items with no id.
- **Data:** none.
- **API and events:** migrateV1Envelope in the engine.
- **UI:** a make it a live channel action.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1320
- **Acceptance:**
  - [ ] Ids as stated.
  - [ ] Changelog text right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts has migrateV1Envelope; no UI.
- **Arabic and RTL:** Titles keep their own direction.

### COL-1325 Migration limits

- **Parent / sub-features:** parent COL-1324, children COL-1325.1 to COL-1325.2
- **What it does:** Bounds what a migrated envelope may hold.
- **Rules and edge cases:**
  1. The migrated manifest goes through createChannel, so the same caps apply.
  2. MAX_ITEMS_PER_VERSION is 10,000 and MAX_CONTENT_DEPTH is 32.
  3. MAX_CONTENT_NODES is 100,000 per version.
  4. An envelope over a cap fails with the cap named.
  5. A failed migration changes nothing.
  6. A test asserts that an envelope with 10,001 items fails.
- **Data:** none.
- **API and events:** error from createChannel.
- **UI:** an error card.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1324
- **Acceptance:**
  - [ ] Caps apply.
  - [ ] No change on failure.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] createChannel enforces the caps; the error card does not exist.
- **Arabic and RTL:** Numbers follow the locale digits.
