# 09.149 Syncing all channels

**Status:** reachable - `packages/core/src/share-channels/transport.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading SyncCoordinator.syncAll and InMemoryChannelSyncStore in packages/core/src/share-channels/transport.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1520 Sync all channels

- **Parent / sub-features:** parent COL-010, children COL-1520.1 to COL-1520.2
- **What it does:** States what a full pass does.
- **Rules and edge cases:**
  1. The coordinator lists every subscription.
  2. It runs up to 3 channels at the same time by default.
  3. Each channel is synced as in COL-1510.
  4. The summary counts checked, updated, already current and failed.
  5. The summary holds every record.
  6. A test asserts that the counts add up to checked.
- **Data:** SyncSummary.
- **API and events:** syncAll returns the summary.
- **UI:** a sync all button.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1510
- **Acceptance:**
  - [ ] Three at a time.
  - [ ] Counts add up.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts syncAll does this.
- **Arabic and RTL:** Counts follow the locale.

### COL-1521 Concurrency limit

- **Parent / sub-features:** parent COL-1520, children COL-1521.1 to COL-1521.2
- **What it does:** Pins the concurrency rule.
- **Rules and edge cases:**
  1. The limit is at least 1 and 3 by default.
  2. With fewer channels than the limit, fewer workers start.
  3. Workers take the next channel from a shared list.
  4. A failure in one channel does not stop the others.
  5. The order of the records is the finish order, not the list order.
  6. A test asserts that a limit of 0 becomes 1.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1520
- **Acceptance:**
  - [ ] Min 1.
  - [ ] Finish order.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts uses Math.max(1, concurrency).
- **Arabic and RTL:** None.

### COL-1522 Roster order in the reference store

- **Parent / sub-features:** parent COL-1520, children COL-1522.1 to COL-1522.2
- **What it does:** States how the in memory store lists channels.
- **Rules and edge cases:**
  1. The reference store lists subscriptions sorted by channel id.
  2. It keeps records in the order they were added, without any limit.
  3. It is used by tests and the offline command line mode.
  4. The web app uses the database store instead.
  5. The memory store loses everything on exit.
  6. A test asserts the sort.
- **Data:** InMemoryChannelSyncStore.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1520
- **Acceptance:**
  - [ ] Sorted.
  - [ ] Not saved.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts InMemoryChannelSyncStore does this.
- **Arabic and RTL:** None.

### COL-1523 Invite tokens for a pass

- **Parent / sub-features:** parent COL-1520, children COL-1523.1 to COL-1523.2
- **What it does:** States how tokens reach the coordinator.
- **Rules and edge cases:**
  1. Tokens are given as a map from channel id to token when the coordinator is made.
  2. A channel with no entry is fetched with no token.
  3. An invite only channel without a token fails with unauthorized.
  4. Tokens are not stored in the sync record.
  5. A token is not logged in the error text.
  6. A test asserts that a record holds no token.
- **Data:** inviteTokens map.
- **API and events:** none.
- **UI:** a token field per channel.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1520
- **Acceptance:**
  - [ ] Map by id.
  - [ ] Not recorded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts passes the token only to the fetch.
- **Arabic and RTL:** None.

### COL-1524 Time stamps on records

- **Parent / sub-features:** parent COL-1520, children COL-1524.1 to COL-1524.2
- **What it does:** States the clock rules.
- **Rules and edge cases:**
  1. Each record has an at time taken once at the start of its channel sync.
  2. The summary has its own time taken at the end.
  3. The clock can be replaced in tests.
  4. Times are ISO text.
  5. lastSyncAt uses the record's time.
  6. A test asserts a fixed clock gives fixed records.
- **Data:** at fields.
- **API and events:** none.
- **UI:** a last synced time.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1520
- **Acceptance:**
  - [ ] ISO text.
  - [ ] Test clock.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts takes now from an option.
- **Arabic and RTL:** Times follow the locale.

### COL-1525 One pass can partly fail

- **Parent / sub-features:** parent COL-1520, children COL-1525.1 to COL-1525.2
- **What it does:** States what the member sees on a mixed result.
- **Rules and edge cases:**
  1. A pass with some failures still updates the good channels.
  2. The summary failed count shows how many.
  3. Each failed record names its reason.
  4. The member can retry one channel.
  5. There is no automatic second pass in the coordinator.
  6. A test asserts a mixed pass.
- **Data:** SyncSummary.
- **API and events:** none.
- **UI:** a summary with a failed list.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1520
- **Acceptance:**
  - [ ] Partial success.
  - [ ] Retry one.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts has no retry across passes.
- **Arabic and RTL:** Summary text is translated.
