# 09.148 Syncing one channel

**Status:** reachable - `packages/core/src/share-channels/transport.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading SyncCoordinator.syncChannel in packages/core/src/share-channels/transport.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1510 Syncing one channel

- **Parent / sub-features:** parent COL-010, children COL-1510.1 to COL-1510.2
- **What it does:** States the steps of one channel sync.
- **Rules and edge cases:**
  1. The coordinator loads the local subscription first.
  2. It fetches the manifest with the invite token for that channel, when one is kept.
  3. It stops with already-current when nothing is newer than the local version or the host answered 304.
  4. It applies every pending version in order, saves the items and moves the local version.
  5. A record is written in every case, success or failure.
  6. A test asserts that a record exists for each outcome.
- **Data:** SyncRecord.
- **API and events:** syncChannel returns the record.
- **UI:** a sync now button on a channel.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Always a record.
  - [ ] Order fixed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts SyncCoordinator.syncChannel does this.
- **Arabic and RTL:** None.

### COL-1511 No local subscription

- **Parent / sub-features:** parent COL-1510, children COL-1511.1 to COL-1511.2
- **What it does:** States what happens for an unknown channel.
- **Rules and edge cases:**
  1. A sync of a channel with no local subscription fails.
  2. The record has code not-found and the text no local subscription for this channel.
  3. Both versions in the record are 0.
  4. Nothing is fetched.
  5. The record is still saved.
  6. A test asserts that no request is made.
- **Data:** SyncRecord.
- **API and events:** none.
- **UI:** an error line.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1510
- **Acceptance:**
  - [ ] Not found.
  - [ ] No fetch.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts returns this record first.
- **Arabic and RTL:** Error text is translated.

### COL-1512 Fetch failure record

- **Parent / sub-features:** parent COL-1510, children COL-1512.1 to COL-1512.2
- **What it does:** States how a failed fetch is recorded.
- **Rules and edge cases:**
  1. The record outcome is failed with the transport code, or network for other errors.
  2. The message is the error text.
  3. fromVersion and toVersion both equal the local version.
  4. Local items and the subscription are not changed, so lastSyncAt is not moved.
  5. The caller does not get a thrown error.
  6. A test asserts the local version stays after a failure.
- **Data:** SyncRecord.
- **API and events:** none.
- **UI:** a failed state with the reason.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1510
- **Acceptance:**
  - [ ] No throw.
  - [ ] Local kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts catches and records.
- **Arabic and RTL:** Reason is translated.

### COL-1513 Already current

- **Parent / sub-features:** parent COL-1510, children COL-1513.1 to COL-1513.2
- **What it does:** States what happens when there is nothing new.
- **Rules and edge cases:**
  1. The record outcome is already-current with equal versions.
  2. lastSyncAt is moved to now on the subscription.
  3. No items are changed.
  4. A 304 answer gives the same result as a manifest that is not newer.
  5. The coordinator does not send a conditional header today, since it holds no cached checksum.
  6. A test asserts lastSyncAt moves.
- **Data:** subscription.lastSyncAt.
- **API and events:** none.
- **UI:** a checked just now line.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1510
- **Acceptance:**
  - [ ] Time moves.
  - [ ] No change.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts handles this; the if-none-match header is not sent by the coordinator.
- **Arabic and RTL:** Line is translated.

### COL-1514 Access re check on every sync

- **Parent / sub-features:** parent COL-1510, children COL-1514.1 to COL-1514.2
- **What it does:** States the visibility check.
- **Rules and edge cases:**
  1. Before applying, the coordinator asks canSubscribe about the new manifest.
  2. A channel changed from link to invite since subscribing needs a token.
  3. A refused check fails with code unauthorized and the reason text.
  4. No items change and lastSyncAt is not moved.
  5. The check uses the stored token only, not a creator secret.
  6. A test asserts a token less sync of an invite channel fails.
- **Data:** SyncRecord.
- **API and events:** none.
- **UI:** a needs a new invite message.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1510
- **Acceptance:**
  - [ ] Re checked.
  - [ ] Unauthorized.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts calls canSubscribe after the pending check.
- **Arabic and RTL:** Message is translated.

### COL-1515 Successful update record

- **Parent / sub-features:** parent COL-1510, children COL-1515.1 to COL-1515.2
- **What it does:** States what an update record holds.
- **Rules and edge cases:**
  1. The record outcome is updated.
  2. fromVersion is the old local version and toVersion the new one.
  3. It holds the merge counts and the list of applied versions.
  4. The subscription gets the new local version and lastSyncAt.
  5. Items are saved before the subscription moves.
  6. A test asserts that appliedVersions lists each version.
- **Data:** SyncRecord.merge, appliedVersions.
- **API and events:** none.
- **UI:** an update summary.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1510
- **Acceptance:**
  - [ ] Merge kept.
  - [ ] Versions listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts builds this record.
- **Arabic and RTL:** Counts follow the locale.
