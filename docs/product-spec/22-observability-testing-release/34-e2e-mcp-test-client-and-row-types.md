# 22.34 End to end MCP test client and row types

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `tests/e2e/helpers/mcp-client.ts` (147 lines; first 110 non-blank lines read, the stop and cleanup part not read) and `helpers/rows.ts` (37 lines, read in full): `McpTestClient` spawns the MCP server (`apps/mcp/src/index.ts`) through the repo `tsx`, with `LEARNING_HUB_DB` set when a path is given, stdin and stdout piped and stderr inherited; it speaks newline separated JSON-RPC 2.0 over stdio, starts with an `initialize` request (protocol version 2024-11-05, client name e2e-test-runner, version 1.0.0) and an `initialized` notification, keeps a map of pending requests by id, buffers stdout and splits on newlines, ignores lines that are not JSON-RPC, resolves a pending request on a result and rejects it on an error frame; `request` throws when the client is not running; there is no per request timeout in the part read, and a child exit is not seen to reject pending requests (only the spawn error event is), a finding; `listTools` returns the tool list; `callTool` returns the first text block parsed as JSON or the raw text; `rows.ts` infers e2e row types from the real Drizzle schema so response shapes cannot drift from the database, plus a deck summary type with total, due, new cards and a custom weights flag.

### REL-2661 A real MCP server over stdio

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** A test starts the real tool server and talks to it as a client would.
- **Rules and edge cases:**
  - 1. 1. The server is started through the repo copy of `tsx` from the repo root.
  - 2. 2. The database is a test copy by `LEARNING_HUB_DB`, per REL-2649.
  - 3. 3. The client sends an initialize request, then an initialized notification.
  - 4. 4. The protocol version is 2024-11-05 and the client name is e2e-test-runner.
  - 5. 5. Messages are JSON lines, one per line.
  - 6. 6. Server stderr is shown in the test log.
  - 7. 7. A test using the client never talks to a remote server.
  - 8. 8. A test starts the client and asserts the tool list is not empty.
- **Data:** none.
- **API and events:** the MCP tool surface.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/mcp-client.ts:25` to `:70`.
- **Dependencies:** REL-2501, REL-2649.
- **Acceptance:**
  - [ ] The handshake runs.
  - [ ] The test database is used.
- **Test plan:** a handshake test; a tool-list test; a no-remote test.
- **Sources:** `tests/e2e/helpers/mcp-client.ts:25` to `:70`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2662 Reading frames safely

- **Parent / sub-features:** REL-2661.
- **What it does:** The client reads line framed JSON and ignores lines that are not messages.
- **Rules and edge cases:**
  - 1. 1. Output is buffered and split on newlines.
  - 2. 2. The last partial line stays in the buffer.
  - 3. 3. Blank lines are skipped.
  - 4. 4. A line that is not JSON is ignored.
  - 5. 5. A response matches a pending request by id.
  - 6. 6. An error frame rejects that request with its message.
  - 7. 7. A frame with an unknown id is dropped.
  - 8. 8. A test feeds a partial line, a log line and a response and asserts one resolved request.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/mcp-client.ts:72` to `:96`.
- **Dependencies:** REL-2661.
- **Acceptance:**
  - [ ] Partial lines are kept.
  - [ ] Noise is ignored.
- **Test plan:** a partial test; a noise test; an unknown-id test.
- **Sources:** `tests/e2e/helpers/mcp-client.ts:72` to `:96`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2663 Finding: requests can hang

- **Parent / sub-features:** REL-2661.
- **What it does:** A request has no timeout in the part read, and a dead server may leave it waiting forever.
- **Rules and edge cases:**
  - 1. 1. `request` stores a promise and writes the message.
  - 2. 2. No timer rejects it in the part read.
  - 3. 3. Only the spawn error event rejects pending requests.
  - 4. 4. A server that exits or crashes without that event leaves them pending, `[unverified]` since the stop code was not read.
  - 5. 5. The test runner's own timeout then ends the test, with a poor message.
  - 6. 6. A per request timeout and a reject on child close are proposals.
  - 7. 7. The finding is not a verified failure from a run.
  - 8. 8. A proposal test kills the server mid request and asserts a prompt rejection.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/mcp-client.ts:98` to `:112`.
- **Dependencies:** REL-2661.
- **Acceptance:**
  - [ ] The gap is recorded.
  - [ ] A fix rejects fast.
- **Test plan:** a kill test; a timeout test; a close test.
- **Sources:** `tests/e2e/helpers/mcp-client.ts:46` to `:51` and `:98` to `:112`.
- **Baseline:** `[ ]` no timeout today.
- **Arabic and RTL:** Not applicable.

### REL-2664 Calling a tool

- **Parent / sub-features:** REL-2661.
- **What it does:** A tool call returns its first text block as data.
- **Rules and edge cases:**
  - 1. 1. `callTool(name, args)` sends a tool call request.
  - 2. 2. The first text block of the result is read.
  - 3. 3. It is parsed as JSON when it is JSON, else returned as text.
  - 4. 4. The caller's type is a declaration and is not checked at run time.
  - 5. 5. A tool error result carries an error flag and a JSON error text.
  - 6. 6. A refused oversized call is seen as an error, per REL-2649.
  - 7. 7. Tools list returns names, descriptions and input schemas.
  - 8. 8. A test calls an unknown tool and asserts an error and no crash.
- **Data:** none.
- **API and events:** the MCP tool call.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/mcp-client.ts:120` to `:147`.
- **Dependencies:** REL-2661.
- **Acceptance:**
  - [ ] Text and JSON are both handled.
  - [ ] An unknown tool gives an error.
- **Test plan:** a json test; a text test; an unknown-tool test.
- **Sources:** `tests/e2e/helpers/mcp-client.ts:114` to `:140`.
- **Baseline:** `[x]` exists, the end of the file `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2665 Row types from the real schema

- **Parent / sub-features:** REL-2661.
- **What it does:** Test row types come from the database schema so they cannot drift.
- **Rules and edge cases:**
  - 1. 1. Types are inferred from the Drizzle tables.
  - 2. 2. Rows cover decks, cards, goals, focus sessions, friction events, habits, notes, ideas, courses, lessons and sources.
  - 3. 3. A schema change changes the types and breaks a stale test at build time.
  - 4. 4. The types are used only in tests.
  - 5. 5. A deck summary adds total, due, new cards and a custom weights flag.
  - 6. 6. No hand written copy of a row shape exists.
  - 7. 7. The check is the type checker.
  - 8. 8. A type test asserts a removed column fails compilation, as a build check.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/rows.ts:1` to `:37`.
- **Dependencies:** REL-2661.
- **Acceptance:**
  - [ ] Types follow the schema.
  - [ ] There are no hand copies.
- **Test plan:** a build check; a summary-type test; a no-copy scan.
- **Sources:** `tests/e2e/helpers/rows.ts:1` to `:37`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2666 Stopping the server cleanly

- **Parent / sub-features:** REL-2661.
- **What it does:** A test stops its server and leaves no process behind.
- **Rules and edge cases:**
  - 1. 1. The client has a stop step that ends the child, `[unverified]` since it was not read.
  - 2. 2. Every test file stops its client in an after hook.
  - 3. 3. A leftover server would hold the test database open.
  - 4. 4. Pending requests are rejected at stop, `proposal`.
  - 5. 5. A leak check lists child processes after the run.
  - 6. 6. A hung stop is killed after a short wait.
  - 7. 7. The database copy is removed after the server stops, per REL-2649.
  - 8. 8. A test starts and stops the client 3 times and asserts no child remains.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/mcp-client.ts:30`.
- **Dependencies:** REL-2661, REL-2649.
- **Acceptance:**
  - [ ] No child remains.
  - [ ] The database copy is removed.
- **Test plan:** a repeat test; a leak test; a pending-reject test.
- **Sources:** `tests/e2e/helpers/mcp-client.ts:30` to `:60`.
- **Baseline:** `[~]` the child field exists, the stop details are `[unverified]`.
- **Arabic and RTL:** Not applicable.
