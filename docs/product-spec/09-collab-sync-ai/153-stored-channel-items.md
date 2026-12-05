# 09.153 Stored channel items

**Status:** reachable - `packages/db/src/repos/share-channels.ts` exists and the import graph reaches it; `packages/db/tests/share-channels-repo.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channels.ts (rowToItem, itemKeyOf, stableItemFingerprint, saveLocalItems, getLocalItems). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1560 Stored item row

- **Parent / sub-features:** parent COL-010, children COL-1560.1 to COL-1560.2
- **What it does:** Lists what the database keeps per channel item.
- **Rules and edge cases:**
  1. The table is share_channel_items with a channel id and an item key.
  2. Each row holds channel content, channel revision, local content and learner state.
  3. Content and state are stored as JSON text.
  4. Channel content and revision are null for learner made items.
  5. A broken JSON value reads back as null, an empty object or an empty state.
  6. A test asserts a broken value reads as the fallback.
- **Data:** share_channel_items.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Four fields.
  - [ ] Safe read.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts rowToItem uses parseJson with fallbacks.
- **Arabic and RTL:** None.

### COL-1561 Item key

- **Parent / sub-features:** parent COL-1560, children COL-1561.1 to COL-1561.2
- **What it does:** States how the key is made.
- **Rules and edge cases:**
  1. A channel item uses its channel item id as the key.
  2. A learner made item gets the key local, a colon, its position, a colon and a 16 character fingerprint.
  3. The fingerprint is the start of a SHA-256 of the item's local content in canonical form.
  4. Canonical form sorts keys at every depth, so key order does not matter.
  5. The old method dropped nested keys and collided; it was replaced.
  6. A test asserts that two key orders give one fingerprint.
- **Data:** item_key.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1560
- **Acceptance:**
  - [ ] Local prefix.
  - [ ] Canonical hash.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts itemKeyOf and stableItemFingerprint do this.
- **Arabic and RTL:** None.

### COL-1562 Saving the item list

- **Parent / sub-features:** parent COL-1560, children COL-1562.1 to COL-1562.2
- **What it does:** States how a save works.
- **Rules and edge cases:**
  1. saveLocalItems deletes every row for the channel and inserts the new list.
  2. The save is not a patch.
  3. The delete and the inserts are not wrapped in a transaction in this function.
  4. A caller must wrap it, or a crash between them loses the list (proposal: wrap inside).
  5. Saving the same list twice gives the same rows.
  6. A test asserts that two saves leave the same keys.
- **Data:** share_channel_items.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1560
- **Acceptance:**
  - [ ] Replace all.
  - [ ] No transaction here.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] repos/share-channels.ts replaces the rows with no transaction; callers were not read.
- **Arabic and RTL:** None.

### COL-1563 Order after a reload

- **Parent / sub-features:** parent COL-1560, children COL-1563.1 to COL-1563.2
- **What it does:** States how items come back.
- **Rules and edge cases:**
  1. Items are read ordered by item key.
  2. The order of the saved list is not kept.
  3. Learner made items sort among channel items by key text.
  4. A screen that needs the publisher's order must sort again (proposal: store a position).
  5. The key text sorts as plain text, so item-10 comes before item-2.
  6. A test asserts the text order.
- **Data:** item_key order.
- **API and events:** none.
- **UI:** a list in key order.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1560
- **Acceptance:**
  - [ ] Key order.
  - [ ] Position lost.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts uses ORDER BY item_key.
- **Arabic and RTL:** Sort follows plain text, not the locale.

### COL-1564 Learner made position in the key

- **Parent / sub-features:** parent COL-1560, children COL-1564.1 to COL-1564.2
- **What it does:** States a side effect of the key.
- **Rules and edge cases:**
  1. The position number is inside the learner made key.
  2. Adding an item before another changes that item's key.
  3. So the same learner item can be stored under a new key after a save.
  4. That is harmless since the whole list is replaced.
  5. A learner item has no stable id for outside links (proposal: give one).
  6. A test documents that a position change changes the key.
- **Data:** item_key.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1560
- **Acceptance:**
  - [ ] Key moves.
  - [ ] No stable id.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts includes the index in the key.
- **Arabic and RTL:** None.

### COL-1565 What is not stored

- **Parent / sub-features:** parent COL-1560, children COL-1565.1 to COL-1565.2
- **What it does:** States what the item rows leave out.
- **Rules and edge cases:**
  1. The channel's changelog and other versions are not stored.
  2. Only the last applied channel content per item is kept.
  3. The learner's earlier text is not kept after an accept.
  4. A conflict list is not stored; it lives in the sync record's merge field.
  5. Removed by publisher marks are not stored; the item simply keeps its content.
  6. A test documents that no version history table exists for items.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** COL-1560
- **Acceptance:**
  - [ ] Last content only.
  - [ ] Conflicts in log.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the three tables in repos/share-channels.ts hold no such data.
- **Arabic and RTL:** None.
