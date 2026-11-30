# 09.168 Channel analytics and stats

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-analytics.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1710 Hosted channel analytics

- **Parent / sub-features:** parent COL-1690, children COL-1710.1 to COL-1710.2
- **What it does:** States how the analytics call answers.
- **Rules and edge cases:**
  1. The channel must be hosted here, or ok false with channel, the id in quotes, is not hosted here.
  2. The manifest stats come from the core analytics function, then proposal counts are added.
  3. The answer is ok true with an analytics object.
  4. The panel reads the analytics field of that object.
  5. The web handler answers 404 for the not hosted case and the server routes do the same.
  6. A test asserts the 404 mapping.
- **Data:** manifest, proposals.
- **API and events:** hostedChannelAnalytics.
- **UI:** analytics.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Hosted only.
  - [ ] Counts added.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] hostedChannelAnalytics returns this shape.
- **Arabic and RTL:** Numbers follow the locale digits.

### COL-1711 Proposal counts

- **Parent / sub-features:** parent COL-1710, children COL-1711.1 to COL-1711.2
- **What it does:** States how proposal counts are made.
- **Rules and edge cases:**
  1. Counts are grouped by status for the channel in one query.
  2. Total is the sum of the groups.
  3. Open, accepted and declined default to 0.
  4. Counting is done in the database, not by loading rows.
  5. A status outside the three would count in the total only.
  6. A test asserts zeros for a channel with no proposals.
- **Data:** proposals.
- **API and events:** hostedChannelAnalytics.
- **UI:** counts.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`
- **Dependencies:** COL-1710
- **Acceptance:**
  - [ ] Grouped.
  - [ ] Zero default.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the groupBy query does this.
- **Arabic and RTL:** None.

### COL-1712 Top contributors

- **Parent / sub-features:** parent COL-1710, children COL-1712.1 to COL-1712.2
- **What it does:** States how contributors rank.
- **Rules and edge cases:**
  1. Only accepted proposals count.
  2. Each author handle gets the count of accepted proposals.
  3. The list is sorted by count, highest first, and cut to 10.
  4. Ties keep the database order.
  5. Handles are compared as typed, so Ana and ana are two authors.
  6. A test asserts the cut at 10.
- **Data:** proposals.
- **API and events:** hostedChannelAnalytics.
- **UI:** a list.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`
- **Dependencies:** COL-1710
- **Acceptance:**
  - [ ] Top 10.
  - [ ] Case sensitive.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the second query sorts and slices.
- **Arabic and RTL:** Handles stay as typed.

### COL-1713 Sync stats counts

- **Parent / sub-features:** parent COL-1710, children COL-1713.1 to COL-1713.2
- **What it does:** States how the subscriber stats are made.
- **Rules and edge cases:**
  1. All sync rows of the channel are read and counted by outcome in memory.
  2. The outcomes counted are updated, already-current and failed.
  3. Total is the number of rows.
  4. Other outcome values count in the total only.
  5. An unknown channel gives zeros and nulls, not an error.
  6. A test asserts the zero case.
- **Data:** sync log.
- **API and events:** subscriptionSyncStats.
- **UI:** stats.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`
- **Dependencies:** COL-1710
- **Acceptance:**
  - [ ] In memory.
  - [ ] Zero ok.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] subscriptionSyncStats does this.
- **Arabic and RTL:** None.

### COL-1714 Last sync and last error

- **Parent / sub-features:** parent COL-1713, children COL-1714.1 to COL-1714.2
- **What it does:** States which row each time comes from.
- **Rules and edge cases:**
  1. The rows are sorted newest first by the time text.
  2. The last sync time is the newest row, of any outcome.
  3. The last error is the message of the newest failed row.
  4. So an old failure still shows as last error after later successes.
  5. Clearing the error after a success is proposed.
  6. A test asserts that an old error survives a later success.
- **Data:** sync log.
- **API and events:** subscriptionSyncStats.
- **UI:** two fields.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`
- **Dependencies:** COL-1713
- **Acceptance:**
  - [ ] Newest row.
  - [ ] Old error stays.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] lastFailure is the first failed row, not tied to the newest row.
- **Arabic and RTL:** Times follow the locale.

### COL-1715 Whole log read for stats

- **Parent / sub-features:** parent COL-1713, children COL-1715.1 to COL-1715.2
- **What it does:** States a cost of the stats read.
- **Rules and edge cases:**
  1. The stats read loads every row of the channel.
  2. The log is never pruned (HIS-1013), so the read grows with use.
  3. A count query for each outcome would avoid loading rows (proposal).
  4. The limit of 20 in the list read does not apply here.
  5. A test with 10,000 rows would measure it (proposal).
  6. Until then the cost is unmeasured.
- **Data:** sync log.
- **API and events:** subscriptionSyncStats.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-analytics.ts`
- **Dependencies:** COL-1713
- **Acceptance:**
  - [ ] Loads all.
  - [ ] Unmeasured.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the select has no limit.
- **Arabic and RTL:** None.
