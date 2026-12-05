# 09.151 In memory channel transport

**Status:** reachable - `packages/core/src/share-channels/transport.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading InMemoryChannelTransport in packages/core/src/share-channels/transport.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1540 In memory transport for tests

- **Parent / sub-features:** parent COL-010, children COL-1540.1 to COL-1540.2
- **What it does:** States what the map backed transport is for.
- **Rules and edge cases:**
  1. It keeps manifests in a map keyed by channel id.
  2. It is for tests, local development and same process hosting.
  3. It counts fetch calls and publish calls.
  4. It can add delay, fail the next fetches or publishes, and require invite tokens.
  5. It never leaves the process.
  6. A test asserts that the counters rise.
- **Data:** channels map.
- **API and events:** ChannelTransport.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Counters.
  - [ ] Test hooks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts InMemoryChannelTransport exists as described.
- **Arabic and RTL:** None.

### COL-1541 Fetch outcomes in memory

- **Parent / sub-features:** parent COL-1540, children COL-1541.1 to COL-1541.2
- **What it does:** Lists what a fetch returns or throws.
- **Rules and edge cases:**
  1. An unknown channel throws not-found with the channel id.
  2. A required token that does not match throws unauthorized.
  3. A channel with no required token accepts any token.
  4. A matching if-none-match gives null.
  5. Otherwise the whole manifest is returned.
  6. A test asserts one case per branch.
- **Data:** none.
- **API and events:** TransportError.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1540
- **Acceptance:**
  - [ ] Four outcomes.
  - [ ] Same codes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts fetchManifest has these branches.
- **Arabic and RTL:** None.

### COL-1542 Simulated failures

- **Parent / sub-features:** parent COL-1540, children COL-1542.1 to COL-1542.2
- **What it does:** States the failure hooks.
- **Rules and edge cases:**
  1. failNextFetches makes the next N fetches throw network.
  2. failNextPublishes does the same for publishes.
  3. The counter goes down by one per failure.
  4. After the count the transport works again.
  5. The fetch counter still rises on a failed call.
  6. A test asserts recovery after 2 failures.
- **Data:** counters.
- **API and events:** network code.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1540
- **Acceptance:**
  - [ ] Counted down.
  - [ ] Recovers.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts decrements these hooks.
- **Arabic and RTL:** None.

### COL-1543 Publishing in memory

- **Parent / sub-features:** parent COL-1540, children COL-1543.1 to COL-1543.2
- **What it does:** States the publish checks.
- **Rules and edge cases:**
  1. A manifest that fails the schema throws invalid-manifest.
  2. A manifest with a bad checksum throws checksum-mismatch with the version numbers.
  3. A good manifest replaces any earlier one for that channel.
  4. The reply is accepted true.
  5. The invite secret is not checked here.
  6. A test asserts that a bad version number is listed.
- **Data:** channels map.
- **API and events:** publishManifest.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1540
- **Acceptance:**
  - [ ] Two checks.
  - [ ] Replace.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts publishManifest does this.
- **Arabic and RTL:** None.

### COL-1544 Listing channels

- **Parent / sub-features:** parent COL-1540, children COL-1544.1 to COL-1544.2
- **What it does:** States the directory call.
- **Rules and edge cases:**
  1. listChannels returns the channel ids sorted.
  2. The call is optional in the interface; not every host has it.
  3. The HTTP transport has no listing call.
  4. An empty map gives an empty list.
  5. The list holds ids only, not titles.
  6. A test asserts the sort.
- **Data:** none.
- **API and events:** listChannels.
- **UI:** a channel directory (proposal).
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1540
- **Acceptance:**
  - [ ] Sorted.
  - [ ] Optional.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] InMemoryChannelTransport has it; HttpChannelTransport does not.
- **Arabic and RTL:** None.

### COL-1545 Latency hook

- **Parent / sub-features:** parent COL-1540, children COL-1545.1 to COL-1545.2
- **What it does:** States the delay option.
- **Rules and edge cases:**
  1. latencyMs adds the same wait to every call.
  2. Zero means no wait.
  3. The wait runs before the fail and lookup steps.
  4. It lets tests cover slow hosts and the 10 second limit of the HTTP side.
  5. It is not used by the helper in the db package.
  6. A test asserts a 50 ms delay.
- **Data:** option.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** COL-1540
- **Acceptance:**
  - [ ] Every call.
  - [ ] Zero off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts latency awaits a timer.
- **Arabic and RTL:** None.
