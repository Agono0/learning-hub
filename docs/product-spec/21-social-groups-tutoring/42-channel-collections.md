# 21.42 Channel collections

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/share-channels/collections.ts` (97 lines, fully read): schema lh-share-collection/v1 with id, title (200), description (1000), owner handle (50), times and at least one channel manifest; `createCollection`, `upsertCollectionChannel` (removes then appends, so the channel moves last), `removeCollectionChannel` (refuses an unknown id and the last channel, as data) and `planCollectionSubscription` (a dry run). Findings: duplicate channel ids are not checked on create; update reorders. Other folders cite this file for sync; this entry covers collections for social use.

### SOC-2509 A collection is a portable bundle

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** A creator shares one collection file instead of many channel files.
- **Rules and edge cases:**
  - 1. The schema name is lh-share-collection/v1.
  - 2. A collection has an id, a title of 1 to 200 characters, a description up to 1000 (default empty), an owner handle of 1 to 50, created and updated times and at least one channel manifest.
  - 3. A collection is a snapshot that travels by copy and paste or static hosting.
  - 4. Each channel refreshes through its own sync path and not through the collection.
  - 5. A collection with no channel is refused by the schema.
  - 6. Handles are public text and carry no contact data.
  - 7. A collection holds no price and no rating.
  - 8. A test asserts a collection with 0 channels and a 201 character title are refused.
- **Data:** a collection JSON snapshot, no new tables here.
- **API and events:** none.
- **UI:** a collection page.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`:`:1` to `:24`.
- **Dependencies:** SOC-2509.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/collections.ts`:`:1` to `:24`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and descriptions may be Arabic and are shown right to left.

### SOC-2510 Creating a collection

- **Parent / sub-features:** SOC-2509.
- **What it does:** A collection is made from validated input.
- **Rules and edge cases:**
  - 1. Input holds id, title, optional description, owner handle, channels and an optional time.
  - 2. The time defaults to now and sets both created and updated.
  - 3. The description defaults to empty.
  - 4. Every channel manifest is checked by its own schema.
  - 5. A bad input throws a schema error naming the field.
  - 6. Finding: duplicate channel ids in the input are not checked here.
  - 7. The preview lists channels by title before saving.
  - 8. A test creates with a fixed time and asserts both times equal it.
- **Data:** a collection JSON snapshot, no new tables here.
- **API and events:** none.
- **UI:** a collection page.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`:`:26` to `:47`.
- **Dependencies:** SOC-2509.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/collections.ts`:`:26` to `:47`.
- **Baseline:** `[x]` exists, the duplicate check `[ ]`.
- **Arabic and RTL:** Titles and descriptions may be Arabic and are shown right to left.

### SOC-2511 Replacing a channel snapshot

- **Parent / sub-features:** SOC-2509.
- **What it does:** One channel's snapshot can be updated in place or added.
- **Rules and edge cases:**
  - 1. The manifest is checked by its schema first.
  - 2. Any existing channel with the same id is removed and the new one is appended.
  - 3. Finding: an updated channel moves to the end, so order changes.
  - 4. The updated time is set to the given time or now.
  - 5. The other channels are unchanged.
  - 6. The original collection is not changed in place.
  - 7. The screen keeps the original order, `proposal`.
  - 8. A test updates the first of three channels and asserts it is last, a finding.
- **Data:** a collection JSON snapshot, no new tables here.
- **API and events:** none.
- **UI:** a collection page.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`:`:49` to `:62`.
- **Dependencies:** SOC-2509.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/collections.ts`:`:49` to `:62`.
- **Baseline:** `[x]` exists, order keeping `[ ]`.
- **Arabic and RTL:** Titles and descriptions may be Arabic and are shown right to left.

### SOC-2512 Removing a channel

- **Parent / sub-features:** SOC-2509.
- **What it does:** A channel can leave a collection but the collection cannot become empty.
- **Rules and edge cases:**
  - 1. Removing an id that is not in the collection returns ok false and a message naming the id.
  - 2. Removing the last channel returns ok false and says to delete the collection instead.
  - 3. A good removal returns the new collection and a new updated time.
  - 4. The result is checked by the schema again.
  - 5. No error is thrown for the two refusals, they are data.
  - 6. The screen offers delete when the last channel is removed.
  - 7. The message text has a dash character in code, which this spec does not copy.
  - 8. A test removes one of two channels, then asserts the last one is refused.
- **Data:** a collection JSON snapshot, no new tables here.
- **API and events:** none.
- **UI:** a collection page.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`:`:64` to `:84`.
- **Dependencies:** SOC-2509.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/collections.ts`:`:64` to `:84`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and descriptions may be Arabic and are shown right to left.

### SOC-2513 Subscribe all, planned first

- **Parent / sub-features:** SOC-2509.
- **What it does:** A dry run shows what subscribing to all would do.
- **Rules and edge cases:**
  - 1. The result has channels to subscribe to and channels already held.
  - 2. Channels already subscribed are left out of the first list.
  - 3. Order follows the collection order.
  - 4. The function reads and changes no state.
  - 5. Finding: a repeated channel id in the collection would appear twice in the lists.
  - 6. The learner confirms before anything is subscribed.
  - 7. Subscribing is free and holds no payment.
  - 8. A test with 3 channels and 1 held asserts 2 and 1.
- **Data:** a collection JSON snapshot, no new tables here.
- **API and events:** none.
- **UI:** a collection page.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`:`:86` to `:97`.
- **Dependencies:** SOC-2509.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/collections.ts`:`:86` to `:97`.
- **Baseline:** `[x]` the plan exists, the confirm step `[ ]`.
- **Arabic and RTL:** Titles and descriptions may be Arabic and are shown right to left.

### SOC-2514 Collections and trust

- **Parent / sub-features:** SOC-2509.
- **What it does:** A collection can carry many channels, so the learner needs to see where it came from.
- **Rules and edge cases:**
  - 1. The owner handle is shown with the collection.
  - 2. Each channel's author handle is shown separately.
  - 3. Subscribing to all does not skip any channel's own checks, `[unverified]`.
  - 4. A collection is data and no code runs from it.
  - 5. Content from a collection goes through the same payload checks as any channel, `[unverified]`.
  - 6. No collection ranks its channels.
  - 7. A learner can drop single channels from the plan, `proposal`.
  - 8. A test asserts a collection with a script string in a title is shown as text.
- **Data:** a collection JSON snapshot, no new tables here.
- **API and events:** none.
- **UI:** a collection page.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`:`:1` to `:24`.
- **Dependencies:** SOC-2509.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/collections.ts`:`:1` to `:24`.
- **Baseline:** `[ ]` proposal over the existing schema.
- **Arabic and RTL:** Titles and descriptions may be Arabic and are shown right to left.
