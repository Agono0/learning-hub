# 09.133 Channel merge outcomes

Repo facts checked at commit 37105ab by reading applyChannelUpdate in packages/core/src/share-channels/engine.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1360 Learner made items are never touched

- **Parent / sub-features:** parent COL-010, children COL-1360.1 to COL-1360.2
- **What it does:** States the first merge rule.
- **Rules and edge cases:**
  1. A local item with channelItemId null was created by the learner.
  2. applyChannelUpdate copies it as it is.
  3. It is not counted in any counter.
  4. Its content is never compared with the channel.
  5. A channel item with the same text does not take it over.
  6. A test asserts that the item is unchanged and uncounted.
- **Data:** none.
- **API and events:** applyChannelUpdate.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Untouched.
  - [ ] Uncounted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts pushes these items as they are.
- **Arabic and RTL:** None.

### COL-1361 Items the publisher removed

- **Parent / sub-features:** parent COL-1360, children COL-1361.1 to COL-1361.2
- **What it does:** States what happens to a removed channel item.
- **Rules and edge cases:**
  1. A local item whose channel id is absent from the version stays.
  2. removedCount rises by 1.
  3. Its learner state and content are kept.
  4. The item keeps its channelItemId, so it is detached only by absence.
  5. The next update that lacks it counts it again.
  6. A test asserts that removedCount repeats on every later apply.
- **Data:** none.
- **API and events:** removedCount in the result.
- **UI:** a removed by publisher label.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1360
- **Acceptance:**
  - [ ] Kept locally.
  - [ ] Counted each apply.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts keeps the item and counts it; no label exists.
- **Arabic and RTL:** Label is translated.

### COL-1362 No new revision

- **Parent / sub-features:** parent COL-1360, children COL-1362.1 to COL-1362.2
- **What it does:** States the no change path.
- **Rules and edge cases:**
  1. An item is skipped when its channelRevision is not null and the incoming revision is not greater.
  2. A null channelRevision counts as changed.
  3. A skipped item is copied as it is and not counted.
  4. Applying the same version twice changes nothing the second time.
  5. A lower incoming revision is also skipped.
  6. A test asserts a second apply gives zero counts.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1360
- **Acceptance:**
  - [ ] Idempotent.
  - [ ] Null is changed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts channelChanged logic reads this way.
- **Arabic and RTL:** None.

### COL-1363 Clean fast forward

- **Parent / sub-features:** parent COL-1360, children COL-1363.1 to COL-1363.2
- **What it does:** States the update path when the learner has not edited.
- **Rules and edge cases:**
  1. The learner has not diverged when channelContent equals localContent as JSON text.
  2. The item adopts the new channel content as both channelContent and localContent.
  3. channelRevision moves to the incoming revision.
  4. learnerState is kept.
  5. updatedCount rises by 1.
  6. A test asserts content updated and state kept.
- **Data:** none.
- **API and events:** updatedCount.
- **UI:** an updated badge.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1360
- **Acceptance:**
  - [ ] State kept.
  - [ ] Counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts fast forward branch exists; no badge.
- **Arabic and RTL:** Badge text is translated.

### COL-1364 Learner edit wins a conflict

- **Parent / sub-features:** parent COL-1360, children COL-1364.1 to COL-1364.2
- **What it does:** States the diverged path.
- **Rules and edge cases:**
  1. The item conflicts when the learner changed it and the channel revision is newer.
  2. The learner's localContent is kept.
  3. channelContent and channelRevision are set to the new base.
  4. The item id is added to conflicts and conflictCount rises.
  5. The same revision does not conflict again.
  6. A test asserts a repeat apply reports no conflict.
- **Data:** none.
- **API and events:** conflicts list in the result.
- **UI:** a conflict list with both versions.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1360
- **Acceptance:**
  - [ ] Learner wins.
  - [ ] Reported once.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts conflict branch exists; no list UI.
- **Arabic and RTL:** Both sides keep their own direction.

### COL-1365 New items from the publisher

- **Parent / sub-features:** parent COL-1360, children COL-1365.1 to COL-1365.2
- **What it does:** States how new items arrive.
- **Rules and edge cases:**
  1. Incoming ids not seen locally are added after the existing items.
  2. Each gets channelContent and localContent equal to the incoming content.
  3. learnerState starts as an empty object.
  4. addedCount rises per item.
  5. A learner item with a matching id is not matched, since only channelItemId is used.
  6. A test asserts added items have empty state.
- **Data:** none.
- **API and events:** addedCount.
- **UI:** a new items badge.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1360
- **Acceptance:**
  - [ ] Empty state.
  - [ ] Counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts adds them at the end; no badge.
- **Arabic and RTL:** New items follow the list direction.
