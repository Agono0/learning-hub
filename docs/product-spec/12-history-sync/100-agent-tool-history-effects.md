# 12.100 Agent tool history effects

Repo facts checked at commit 37105ab by reading apps/mcp/src/tools/share-channels.ts lines 245 to 518. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1060 Records the MCP sync writes

- **Parent / sub-features:** parent HIS-1010, children HIS-1060.1 to HIS-1060.2
- **What it does:** States that agent syncs leave history.
- **Rules and edge cases:**
  1. The sync tool description says every attempt is written to the sync log.
  2. So an agent sync adds a row like a dashboard sync.
  3. The row has the same fields as in HIS-1010.
  4. The source of the sync is not recorded in the row (proposal: a source field).
  5. A member cannot tell an agent sync from a manual one.
  6. A test asserts that a failed MCP sync adds a row.
- **Data:** sync log.
- **API and events:** share_channel_sync.
- **UI:** a log row.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1010
- **Acceptance:**
  - [ ] Logged.
  - [ ] Source unknown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the description states it; the helper write was read in HIS-1010.
- **Arabic and RTL:** Times follow the locale.

### HIS-1061 Reading history through MCP

- **Parent / sub-features:** parent HIS-1060, children HIS-1061.1 to HIS-1061.2
- **What it does:** States the records tool.
- **Rules and edge cases:**
  1. share_channel_sync_records takes a channel id and an optional limit of up to 100.
  2. It returns the records newest first.
  3. It returns no ok field, only the records.
  4. An unknown channel returns an empty list.
  5. The default limit is the helper's 20.
  6. A test asserts the empty list.
- **Data:** sync log.
- **API and events:** share_channel_sync_records.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1060
- **Acceptance:**
  - [ ] Max 100.
  - [ ] No ok.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tool returns json records.
- **Arabic and RTL:** None.

### HIS-1062 What a re-import keeps

- **Parent / sub-features:** parent HIS-1060, children HIS-1062.1 to HIS-1062.2
- **What it does:** States the import promise.
- **Rules and edge cases:**
  1. A deck re-import updates card text in place by source key.
  2. The cards keep their review state.
  3. A course re-import refreshes lessons by slug.
  4. The tool is idempotent.
  5. These are statements in the description; the helper code was not read here.
  6. A test asserts that review state survives a re-import.
- **Data:** library.
- **API and events:** share_channel_import.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1060
- **Acceptance:**
  - [ ] Keeps review.
  - [ ] Idempotent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] only the tool description was read.
- **Arabic and RTL:** None.

### HIS-1063 Truthful change summary on republish

- **Parent / sub-features:** parent HIS-1060, children HIS-1063.1 to HIS-1063.2
- **What it does:** States the publish summary promise.
- **Rules and edge cases:**
  1. Publishing from the library returns the manifest and a change summary.
  2. The summary is described as truthful for updates.
  3. Item ids derive from stable card ids or lesson slugs.
  4. So a republish does not look like all new items to subscribers.
  5. This is the description's claim; the helper code was not read here.
  6. A test asserts that an unchanged card is unchanged in the diff.
- **Data:** manifest.
- **API and events:** share_channel_publish_from_library.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1060
- **Acceptance:**
  - [ ] Stable ids.
  - [ ] Summary.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] only the tool description was read.
- **Arabic and RTL:** None.

### HIS-1064 Accepting a proposal publishes

- **Parent / sub-features:** parent HIS-1060, children HIS-1064.1 to HIS-1064.2
- **What it does:** States the history effect of an accept.
- **Rules and edge cases:**
  1. Accepting an open proposal publishes the next channel version with the changes.
  2. The version carries the proposal's changes as its change set.
  3. A declined proposal publishes nothing.
  4. The proposal keeps its status and the accepted version.
  5. Subscribers see the new version at their next check.
  6. A test asserts the version number after an accept.
- **Data:** proposal, manifest.
- **API and events:** share_channel_decide_proposal.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1060
- **Acceptance:**
  - [ ] Next version.
  - [ ] Status kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the description and the panel text agree; the helper was not read.
- **Arabic and RTL:** None.

### HIS-1065 Tool results carry no audit

- **Parent / sub-features:** parent HIS-1060, children HIS-1065.1 to HIS-1065.2
- **What it does:** States that MCP calls are not audited.
- **Rules and edge cases:**
  1. The tools take no caller identity.
  2. No row records which agent hosted, proposed or decided.
  3. The proposal row has an author handle typed by the caller.
  4. A hosted channel has no log of who published a version (proposal: an actor field).
  5. A restore of a hosted channel is not offered.
  6. A test documents the missing identity.
- **Data:** none.
- **API and events:** MCP.
- **UI:** none.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1060
- **Acceptance:**
  - [ ] No identity.
  - [ ] Handle is text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] no tool schema has an actor.
- **Arabic and RTL:** None.
