# 09.162 MCP sync and library tools

Repo facts checked at commit 37105ab by reading apps/mcp/src/tools/share-channels.ts lines 245 to 518 and the sync calls of the CLI. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1650 MCP sync passes no transport options

- **Parent / sub-features:** parent COL-1570, children COL-1650.1 to COL-1650.2
- **What it does:** States a gap between the agent tool and the server route.
- **Rules and edge cases:**
  1. The server route passes the loopback option object to the sync call.
  2. The MCP sync and sync-all tools call the same helpers with only the store, the channel, the host and fetch.
  3. The CLI sync and sync-all do the same as the MCP tools.
  4. So the loopback env switch of COL-1575 has no path to the MCP or CLI.
  5. Whether the helper treats a missing option object as loopback refused was not read.
  6. A test asserts that an http loopback host is refused through MCP (proposal) unless the helper default says otherwise.
- **Data:** none.
- **API and events:** share_channel_sync, sync_all.
- **UI:** MCP tool.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1575
- **Acceptance:**
  - [ ] Options absent.
  - [ ] Helper default unread.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the missing fourth argument is read; the helper default was not read here.
- **Arabic and RTL:** None.

### COL-1651 MCP sync result shape

- **Parent / sub-features:** parent COL-1650, children COL-1651.1 to COL-1651.2
- **What it does:** States what the sync tools return.
- **Rules and edge cases:**
  1. share_channel_sync returns ok false with an error when no subscription exists.
  2. Otherwise it returns ok as the outcome not being failed, plus the record.
  3. The host is the argument, else the recorded host, else none.
  4. share_channel_sync_all always returns ok true with the summary and one record per channel.
  5. Neither tool sets an HTTP status; a failed sync is told only by the ok flag.
  6. A test asserts ok false for a failed record.
- **Data:** sync records.
- **API and events:** MCP.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] ok flag.
  - [ ] Always true for all.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the two tools return these shapes.
- **Arabic and RTL:** None.

### COL-1652 MCP import tool

- **Parent / sub-features:** parent COL-1650, children COL-1652.1 to COL-1652.2
- **What it does:** States the import tool.
- **Rules and edge cases:**
  1. It takes a channel id and finds the subscription row.
  2. With no row it returns ok false with no local subscription for this channel.
  3. A course channel runs the course import; every other type runs the deck import.
  4. The description says a deck re-import updates card text in place by source key and keeps review state.
  5. A course re-import refreshes by lesson slug.
  6. A test asserts the course branch.
- **Data:** library.
- **API and events:** share_channel_import.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] Two branches.
  - [ ] Idempotent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tool and description say this; the import helpers were not read.
- **Arabic and RTL:** None.

### COL-1653 MCP publish from library

- **Parent / sub-features:** parent COL-1650, children COL-1653.1 to COL-1653.2
- **What it does:** States the library publish tool.
- **Rules and edge cases:**
  1. It needs a channel id, author handle and visibility, and a deck id or a course id.
  2. Neither id returns ok false with pass deckId or courseId.
  3. A deck id with a manifest publishes the next version, with an empty changelog by default.
  4. A deck id alone creates a channel titled Channel and its id by default.
  5. A course id uses no title argument.
  6. A test asserts the three branches.
- **Data:** library.
- **API and events:** share_channel_publish_from_library.
- **UI:** JSON.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] Three branches.
  - [ ] No course title.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the tool code matches the server route, minus the description field.
- **Arabic and RTL:** Default title is English.

### COL-1654 MCP has no description field on library publish

- **Parent / sub-features:** parent COL-1653, children COL-1654.1 to COL-1654.2
- **What it does:** States a difference from the server route.
- **Rules and edge cases:**
  1. The server publish from library accepts a description of up to 1000 characters.
  2. The MCP tool has no description field and does not pass one.
  3. A channel made through MCP therefore has no description.
  4. The CLI help line also lists no description flag.
  5. Adding the field to MCP and the CLI is proposed.
  6. A test documents the missing field.
- **Data:** none.
- **API and events:** both surfaces.
- **UI:** none.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1653
- **Acceptance:**
  - [ ] Field missing.
  - [ ] Server has it.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] read in the schemas of routes and tools.
- **Arabic and RTL:** None.

### COL-1655 Tool descriptions are the agent's manual

- **Parent / sub-features:** parent COL-1650, children COL-1655.1 to COL-1655.2
- **What it does:** States why the text of a tool matters.
- **Rules and edge cases:**
  1. Each tool carries a description that an outside agent reads to choose and call it.
  2. The descriptions name outcomes such as removed items and truthful change summary.
  3. A change in behavior needs a change in the description in the same commit.
  4. The descriptions are English only.
  5. A test asserts that every tool has a non empty description.
  6. Descriptions must not claim more than the code does.
- **Data:** none.
- **API and events:** tool list.
- **UI:** tool metadata.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] Same commit.
  - [ ] Not over claiming.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] every tool in the array has a description string.
- **Arabic and RTL:** None.
