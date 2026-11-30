# 09.150 Host side sync helper

Repo facts checked at commit 37105ab by reading packages/db/src/share-channel-sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1530 One shared sync path for every host

- **Parent / sub-features:** parent COL-010, children COL-1530.1 to COL-1530.2
- **What it does:** States that the web server, the MCP tools and the command line share one sync helper.
- **Rules and edge cases:**
  1. syncSubscriptionOverHttp is the one function all three use.
  2. It fetches the manifest from the channel's recorded host.
  3. It refreshes the dashboard view fields.
  4. It then runs the normal merge through SyncCoordinator.
  5. Every path writes one record to the sync log.
  6. A test asserts that each of the three hosts calls this function.
- **Data:** SyncRecord.
- **API and events:** syncSubscriptionOverHttp.
- **UI:** none.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] One function.
  - [ ] Always a record.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts is the shared helper as its header says; the callers were not read.
- **Arabic and RTL:** None.

### COL-1531 No host recorded

- **Parent / sub-features:** parent COL-1530, children COL-1531.1 to COL-1531.2
- **What it does:** States the failure for a local only channel.
- **Rules and edge cases:**
  1. A subscription with no host address fails at once.
  2. The record has outcome failed and code network.
  3. The text says no host recorded for this channel and to pass hostBaseUrl.
  4. No request is made.
  5. The code network is a stand in; a closed code such as no-host is proposed.
  6. A test asserts that no request is made.
- **Data:** SyncRecord.
- **API and events:** none.
- **UI:** a no host message with a fix hint.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** COL-1530
- **Acceptance:**
  - [ ] No request.
  - [ ] Code is a stand in.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts failureRecord uses code network.
- **Arabic and RTL:** Message is translated.

### COL-1532 Invite tokens are not passed

- **Parent / sub-features:** parent COL-1530, children COL-1532.1 to COL-1532.2
- **What it does:** States a gap for invite only channels.
- **Rules and edge cases:**
  1. The helper fetches with no invite token.
  2. The core coordinator is made with no token map either.
  3. So an invite only channel fails the access check with unauthorized on sync.
  4. The visibility check in the coordinator needs a token for non link channels.
  5. A stored token per channel is proposed.
  6. A test documents that an invite channel fails today.
- **Data:** none.
- **API and events:** unauthorized code.
- **UI:** an invite token field on a channel.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** COL-1530
- **Acceptance:**
  - [ ] Gap stated.
  - [ ] Token proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] share-channel-sync.ts passes no token; the repo's token storage was not read.
- **Arabic and RTL:** Field label is translated.

### COL-1533 View fields refresh before the merge

- **Parent / sub-features:** parent COL-1530, children COL-1533.1 to COL-1533.2
- **What it does:** States why the dashboard stays right on failure.
- **Rules and edge cases:**
  1. After a successful fetch the title, author, type, visibility and seen version are refreshed.
  2. This happens before the merge runs.
  3. A merge that fails still leaves the dashboard right.
  4. A fetch that fails changes nothing in the view.
  5. A 304 answer skips the refresh.
  6. A test asserts that the view updates when the merge fails.
- **Data:** subscription view fields.
- **API and events:** none.
- **UI:** a dashboard row.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** COL-1530
- **Acceptance:**
  - [ ] Before merge.
  - [ ] Not on failure.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts calls refreshSubscriptionManifestView before the coordinator.
- **Arabic and RTL:** Titles keep their own direction.

### COL-1534 Second step reads from memory

- **Parent / sub-features:** parent COL-1530, children COL-1534.1 to COL-1534.2
- **What it does:** States how the merge gets the manifest.
- **Rules and edge cases:**
  1. The helper puts the fetched manifest into an in memory transport.
  2. The coordinator then syncs from it with no second request.
  3. So one sync makes one network fetch.
  4. The coordinator's own checks still run.
  5. The merge result is the coordinator's record.
  6. A test asserts a single request per sync.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** COL-1530
- **Acceptance:**
  - [ ] One fetch.
  - [ ] Checks kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts builds InMemoryChannelTransport with the manifest.
- **Arabic and RTL:** None.

### COL-1535 Loopback is opt in

- **Parent / sub-features:** parent COL-1530, children COL-1535.1 to COL-1535.2
- **What it does:** States who may allow local hosts.
- **Rules and edge cases:**
  1. The only option is allowHttpLoopback, and it must be exactly true.
  2. The caller must take it from a local setting, never from request input.
  3. The default is https only with no loopback.
  4. The option never opens private networks.
  5. A request body must not be able to set it.
  6. A test asserts that a false or missing value keeps the default.
- **Data:** option.
- **API and events:** none.
- **UI:** a developer toggle (proposal).
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** COL-1530
- **Acceptance:**
  - [ ] Exactly true.
  - [ ] Not from requests.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts passes the option through the check for true.
- **Arabic and RTL:** None.
