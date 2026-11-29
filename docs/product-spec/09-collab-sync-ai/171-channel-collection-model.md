# 09.171 Channel collection model

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/collections.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1740 Collection record

- **Parent / sub-features:** parent COL-1690, children COL-1740.1 to COL-1740.2
- **What it does:** States the fields of a collection.
- **Rules and edge cases:**
  1. The schema field is lh-share-collection/v1 exactly.
  2. The title is 1 to 200 characters, the description up to 1000 and the owner handle 1 to 50.
  3. The id is not empty.
  4. Created and updated times are not empty.
  5. At least one channel manifest is required, each checked by the manifest schema.
  6. A test asserts that an empty channel list is refused.
- **Data:** collection.
- **API and events:** ChannelCollectionSchema.
- **UI:** record.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Fixed schema.
  - [ ] One channel min.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] collections.ts defines the schema.
- **Arabic and RTL:** Titles may be Arabic.

### COL-1741 Create a collection

- **Parent / sub-features:** parent COL-1740, children COL-1741.1 to COL-1741.2
- **What it does:** States the create helper.
- **Rules and edge cases:**
  1. It sets both times to the same now, injectable for tests.
  2. The description defaults to empty.
  3. The result is parsed against the schema, so bad input throws.
  4. The channels are stored as full manifests.
  5. No hosted check is made here.
  6. A test asserts equal times.
- **Data:** collection.
- **API and events:** createCollection.
- **UI:** collection.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`
- **Dependencies:** COL-1740
- **Acceptance:**
  - [ ] Same time.
  - [ ] Throws on bad.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] createCollection does this; the panel builds its own object.
- **Arabic and RTL:** None.

### COL-1742 Replacing a channel snapshot

- **Parent / sub-features:** parent COL-1740, children COL-1742.1 to COL-1742.2
- **What it does:** States the upsert helper.
- **Rules and edge cases:**
  1. The manifest is checked by the schema.
  2. An existing channel of the same id is replaced and the new one is put last.
  3. The updated time moves to now.
  4. Created time stays.
  5. The panel and the routes do not call this helper today.
  6. A test asserts that the replaced channel moves last.
- **Data:** collection.
- **API and events:** upsertCollectionChannel.
- **UI:** collection.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`
- **Dependencies:** COL-1740
- **Acceptance:**
  - [ ] Replace and move.
  - [ ] Unused by panel.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the helper exists; the panel code read does not call it.
- **Arabic and RTL:** None.

### COL-1743 Removing a channel

- **Parent / sub-features:** parent COL-1740, children COL-1743.1 to COL-1743.2
- **What it does:** States the refusals of remove.
- **Rules and edge cases:**
  1. A channel not in the collection returns ok false with the id in quotes and not in this collection.
  2. Removing the last channel returns ok false and tells to delete the collection instead.
  3. Otherwise the updated time moves and the channel goes.
  4. A refusal changes nothing.
  5. The helper is not called by the panel or the routes read.
  6. A test asserts both refusals.
- **Data:** collection.
- **API and events:** removeCollectionChannel.
- **UI:** ok.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`
- **Dependencies:** COL-1740
- **Acceptance:**
  - [ ] Two refusals.
  - [ ] Not wired.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the helper exists; no caller was found in the files read.
- **Arabic and RTL:** None.

### COL-1744 Subscribe all plan

- **Parent / sub-features:** parent COL-1740, children COL-1744.1 to COL-1744.2
- **What it does:** States the plan helper.
- **Rules and edge cases:**
  1. It takes the collection and the ids already subscribed.
  2. It returns the ids to subscribe and the ids already held, both in collection order.
  3. It changes no state.
  4. The panel computes the same split itself.
  5. A channel id appearing once gives one entry.
  6. A test asserts the split.
- **Data:** none.
- **API and events:** planCollectionSubscription.
- **UI:** two lists.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`
- **Dependencies:** COL-1740
- **Acceptance:**
  - [ ] Pure.
  - [ ] Same split.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the helper exists; the panel does its own split (COL-1625).
- **Arabic and RTL:** None.

### COL-1745 Collections are snapshots

- **Parent / sub-features:** parent COL-1740, children COL-1745.1 to COL-1745.2
- **What it does:** States that a collection does not update itself.
- **Rules and edge cases:**
  1. The header says a collection travels like a manifest and refreshes through each channel's own sync.
  2. Manifests inside are frozen at save time.
  3. Subscribing from a collection starts at the frozen version.
  4. The next sync then moves each channel forward.
  5. Without a recorded host there is no sync (see COL-1625).
  6. A test asserts the frozen version.
- **Data:** collection.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`
- **Dependencies:** COL-1740
- **Acceptance:**
  - [ ] Frozen.
  - [ ] Sync needs host.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the header and panel agree.
- **Arabic and RTL:** None.
