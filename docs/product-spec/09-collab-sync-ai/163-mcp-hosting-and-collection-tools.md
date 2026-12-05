# 09.163 MCP hosting and collection tools

Repo facts checked at commit 37105ab by reading apps/mcp/src/tools/share-channels.ts lines 402 to 518. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1660 MCP hosting tools

- **Parent / sub-features:** parent COL-1650, children COL-1660.1 to COL-1660.2
- **What it does:** States the hosting tools.
- **Rules and edge cases:**
  1. share_channel_host hosts a manifest and fails if the id is already hosted.
  2. share_channel_list_hosted returns id, title, version and update time.
  3. share_channel_hosted_manifest returns ok false with channel not hosted here when absent.
  4. share_channel_unhost stops hosting.
  5. None of them sets an HTTP status.
  6. A test asserts that a second host call fails.
- **Data:** hosted channels.
- **API and events:** MCP.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] No status.
  - [ ] Dup refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tools and descriptions say this.
- **Arabic and RTL:** None.

### COL-1661 Hosted update removes missing items

- **Parent / sub-features:** parent COL-1660, children COL-1661.1 to COL-1661.2
- **What it does:** States the rule of a hosted publish.
- **Rules and edge cases:**
  1. share_channel_publish_hosted_update needs at least one item and a changelog of max 500.
  2. The description says items absent from the list are removed from the channel.
  3. So a partial list is a delete of everything else.
  4. Subscribers keep removed items locally, as the merge keeps them.
  5. A guard for a list shorter than half the old one is proposed.
  6. A test asserts the removal.
- **Data:** hosted channel.
- **API and events:** share_channel_publish_hosted_update.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] Full list.
  - [ ] Partial deletes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the description states it; the helper was not read.
- **Arabic and RTL:** None.

### COL-1662 MCP proposal tools

- **Parent / sub-features:** parent COL-1660, children COL-1662.1 to COL-1662.2
- **What it does:** States the proposal tools.
- **Rules and edge cases:**
  1. share_channel_propose takes a channel id, handle, title, optional note and 1 to 500 operations.
  2. share_channel_list_proposals takes an optional status of open, accepted or declined.
  3. share_channel_decide_proposal takes a proposal id and accept or decline.
  4. The description says accepting publishes the next channel version.
  5. Nobody is checked as owner by these tools (proposal: an owner check).
  6. A test asserts the status filter.
- **Data:** proposals.
- **API and events:** MCP.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] Three tools.
  - [ ] No owner check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tools take no caller identity.
- **Arabic and RTL:** None.

### COL-1663 MCP analytics and stats

- **Parent / sub-features:** parent COL-1660, children COL-1663.1 to COL-1663.2
- **What it does:** States the read tools for health.
- **Rules and edge cases:**
  1. share_channel_hosted_analytics gives per version activity, lifetime totals, churn and proposal stats with top contributors.
  2. share_channel_sync_stats gives total syncs, outcomes, last time and last error.
  3. Both read local data only.
  4. The stats tool always returns ok true.
  5. An unknown channel gives zero counts or the helper failure.
  6. A test asserts ok true for an unknown channel on stats.
- **Data:** analytics.
- **API and events:** MCP.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] Read only.
  - [ ] Stats ok true.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tools and descriptions say this.
- **Arabic and RTL:** None.

### COL-1664 MCP collection tools

- **Parent / sub-features:** parent COL-1660, children COL-1664.1 to COL-1664.2
- **What it does:** States the collection tools.
- **Rules and edge cases:**
  1. Four tools save, list, get and delete collections.
  2. Get returns ok false with collection not found.
  3. Save takes a schema checked collection.
  4. Delete returns the helper result.
  5. Collections are local to this instance.
  6. A test asserts the not found text.
- **Data:** collections.
- **API and events:** MCP.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] Four tools.
  - [ ] Local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tools exist.
- **Arabic and RTL:** None.

### COL-1665 Failure shape in MCP

- **Parent / sub-features:** parent COL-1660, children COL-1665.1 to COL-1665.2
- **What it does:** States the common failure envelope.
- **Rules and edge cases:**
  1. A failure is an ok false field and an error text in the JSON.
  2. There is no HTTP status in a tool result.
  3. The same case on the server route has a status such as 404 or 409.
  4. An agent must test ok and not a status.
  5. Errors are plain English strings, not stable codes (proposal: add a code).
  6. A test asserts ok false on every refusal path.
- **Data:** none.
- **API and events:** MCP.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1660
- **Acceptance:**
  - [ ] ok flag.
  - [ ] No codes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] all refusal paths seen return json with ok false.
- **Arabic and RTL:** None.
