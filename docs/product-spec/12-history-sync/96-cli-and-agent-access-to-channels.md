# 12.96 CLI and agent access to channels

Repo facts checked at commit 37105ab by reading apps/cli/src/commands/share-channels.ts, apps/cli/src/bounded-input.ts and the head of apps/mcp/src/tools/share-channels.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1020 CLI payload sources

- **Parent / sub-features:** parent HIS-123, children HIS-1020.1 to HIS-1020.2
- **What it does:** States where the channel CLI reads its JSON.
- **Rules and edge cases:**
  1. The order is --data, then --file, then stdin.
  2. --data is parsed with JSON.parse, which has no size limit.
  3. --file and stdin go through the bounded reader, with an 8 MiB cap.
  4. A directory, FIFO, socket or device given as a file path is refused.
  5. A parse failure is one clear error.
  6. A test asserts the order and the cap.
- **Data:** none.
- **API and events:** share-channels create and others.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] Three sources.
  - [ ] 8 MiB.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] readJsonPayload and bounded-input.ts do this.
- **Arabic and RTL:** None.

### HIS-1021 CLI exit codes

- **Parent / sub-features:** parent HIS-1020, children HIS-1021.1 to HIS-1021.2
- **What it does:** States how the CLI signals failure.
- **Rules and edge cases:**
  1. Usage mistakes print a usage line to stderr and set exit code 1.
  2. A missing version in diff sets exit code 1.
  3. An unknown subcommand prints the usage list and sets exit code 1.
  4. The usage list names only the first sync commands, not host or proposal ones.
  5. The default subcommand with no argument is describe.
  6. A test asserts the exit code for an unknown name.
- **Data:** none.
- **API and events:** CLI.
- **UI:** exit code.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1020
- **Acceptance:**
  - [ ] Exit 1.
  - [ ] Usage list short.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the default branch sets exitCode 1; the usage text lists a shorter set.
- **Arabic and RTL:** None.

### HIS-1022 CLI and MCP share output shapes

- **Parent / sub-features:** parent HIS-1020, children HIS-1022.1 to HIS-1022.2
- **What it does:** States that the --json output matches MCP.
- **Rules and edge cases:**
  1. --json prints one JSON line with ok true and the result field.
  2. The text output is a short readable list.
  3. The CLI header says shapes mirror the MCP tools.
  4. An MCP failure returns ok false without an HTTP status.
  5. The server route and MCP differ on duplicates: server 409, MCP ok false.
  6. A test asserts the same fields in CLI and MCP.
- **Data:** none.
- **API and events:** CLI, MCP.
- **UI:** JSON.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1020
- **Acceptance:**
  - [ ] Same shapes.
  - [ ] No status in MCP.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the CLI header and MCP subscribe confirm these.
- **Arabic and RTL:** None.

### HIS-1023 MCP tool list

- **Parent / sub-features:** parent HIS-1020, children HIS-1023.1 to HIS-1023.2
- **What it does:** States the channel tools external agents see.
- **Rules and edge cases:**
  1. The names start with share_channel_ or share_collection_.
  2. They cover create, publish, apply, verify, status, diff, apply all, migrate, invite, access, describe, subscribe, list, sync, sync all, records, import, publish from library, host, hosted list, hosted manifest, hosted update, unhost, propose, proposals, decide, analytics, sync stats and four collection tools.
  3. Each tool has a description and a zod input shape.
  4. Subscribe describes the invite token as required for invite only.
  5. The tool list is one exported array.
  6. A test asserts the names are unique.
- **Data:** none.
- **API and events:** MCP.
- **UI:** tool names.
- **Repo placement:** `apps/mcp/src/tools/share-channels.ts`
- **Dependencies:** HIS-1020
- **Acceptance:**
  - [ ] Unique names.
  - [ ] Zod inputs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the exported array holds these names.
- **Arabic and RTL:** None.

### HIS-1024 CLI subscribe checks

- **Parent / sub-features:** parent HIS-1020, children HIS-1024.1 to HIS-1024.2
- **What it does:** States the CLI subscribe refusals.
- **Rules and edge cases:**
  1. The CLI subscribe has three separate failure exits, each with exit code 1.
  2. They match the server cases: tampered, refused, already subscribed.
  3. The text for each is written to stderr.
  4. A host option is recorded like the server route.
  5. The CLI reads the manifest from a file or data.
  6. A test asserts three distinct messages.
- **Data:** subscriptions.
- **API and events:** share-channels subscribe.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1020
- **Acceptance:**
  - [ ] Three exits.
  - [ ] Same cases.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] three exitCode lines at 305-317; messages read and match the server texts.
- **Arabic and RTL:** None.

### HIS-1025 CLI host and proposal commands

- **Parent / sub-features:** parent HIS-1020, children HIS-1025.1 to HIS-1025.2
- **What it does:** States that hosting is reachable from the CLI.
- **Rules and edge cases:**
  1. host, host-list, host-get, host-publish and host-unhost exist.
  2. propose, proposals and proposal-decide exist.
  3. collection-save, collections, collection-get and collection-delete exist.
  4. Each missing flag prints its own usage line and exit code 1.
  5. The usage list of the unknown command branch does not mention them.
  6. A test asserts that host-get with no channel prints its usage.
- **Data:** none.
- **API and events:** CLI.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1020
- **Acceptance:**
  - [ ] All reachable.
  - [ ] Usage line each.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the cases exist in the switch.
- **Arabic and RTL:** None.
