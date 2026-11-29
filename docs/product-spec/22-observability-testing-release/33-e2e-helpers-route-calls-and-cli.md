# 22.33 End to end helpers: route calls and CLI runs

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `tests/e2e/helpers/api-client.ts` (88 lines, read in full) and `cli-runner.ts` (57 lines, read in full): `callRoute(handler, options)` builds a `Request` to `http://localhost:3000` plus a path, adds a query string from the options, sets a JSON content type when the body is an object, accepts a string or FormData body unchanged, sends a body only when the method is not GET, passes dynamic segments as a promised `params` object like the App Router, and returns status, ok, headers and data (parsed JSON when the content type says so, else text); `runCli(args, dbPath, timeoutMs)` spawns the node binary with `tsx` to run `apps/cli/src/index.ts` from the repo root, sets `LEARNING_HUB_DB` when a database path is given, collects stdout and stderr, kills the child with SIGKILL at the timeout (default 30000 ms) and resolves with exit code -1 rather than rejecting, and rejects only if the process fails to start.

### REL-2655 Calling a route handler without a server

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** A test calls a route handler directly like the framework would.
- **Rules and edge cases:**
  - 1. 1. The helper builds a `Request` to a local URL and calls the handler.
  - 2. 2. The response is read into status, ok, headers and data.
  - 3. 3. No network port is opened.
  - 4. 4. Dynamic params are passed as a promise, matching async params.
  - 5. 5. A handler that throws fails the test with its error.
  - 6. 6. The base URL is a fixed local name and never a real host.
  - 7. 7. Tests never call external services.
  - 8. 8. A test calls a handler with params and asserts it receives them.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/api-client.ts:28` to `:88`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] No port is opened.
  - [ ] Params match the framework shape.
- **Test plan:** a params test; a no-port test; a throw test.
- **Sources:** `tests/e2e/helpers/api-client.ts:19` to `:88`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2656 Bodies and headers

- **Parent / sub-features:** REL-2655.
- **What it does:** The helper sends bodies the way a browser would.
- **Rules and edge cases:**
  - 1. 1. A body is sent only when the method is not GET.
  - 2. 2. A string body is sent as it is.
  - 3. 3. A FormData body is sent as it is.
  - 4. 4. Any other body is JSON text with a JSON content type unless one is set.
  - 5. 5. A caller header always wins.
  - 6. 6. A query value of undefined or null is left out.
  - 7. 7. Numbers in a query become text.
  - 8. 8. A test passes a number and an undefined in a query and asserts one parameter.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/api-client.ts:36` to `:68`.
- **Dependencies:** REL-2655.
- **Acceptance:**
  - [ ] Body rules are exact.
  - [ ] A caller header wins.
- **Test plan:** a body test; a query test; a header test.
- **Sources:** `tests/e2e/helpers/api-client.ts:36` to `:68`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2657 Reading a response

- **Parent / sub-features:** REL-2655.
- **What it does:** A JSON response is parsed and any other response is text.
- **Rules and edge cases:**
  - 1. 1. A content type with application/json is parsed as JSON.
  - 2. 2. Anything else is read as text.
  - 3. 3. The caller's type is a declaration and is not checked at run time.
  - 4. 4. A bad JSON body under a JSON type fails the test.
  - 5. 5. Status and ok are passed through.
  - 6. 6. Headers are kept as a `Headers` object.
  - 7. 7. A schema check in the test is the way to check the shape.
  - 8. 8. A test reads a plain text response and asserts a string.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/api-client.ts:72` to `:88`.
- **Dependencies:** REL-2655.
- **Acceptance:**
  - [ ] The two cases are exact.
  - [ ] No run time type check is claimed.
- **Test plan:** a json test; a text test; a bad-json test.
- **Sources:** `tests/e2e/helpers/api-client.ts:72` to `:88`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2658 Running the CLI in a test

- **Parent / sub-features:** REL-2655.
- **What it does:** A test runs the real CLI in a child process against a test database.
- **Rules and edge cases:**
  - 1. 1. The child runs the node binary with the repo copy of `tsx` and the CLI entry file.
  - 2. 2. The working folder is the repo root.
  - 3. 3. `LEARNING_HUB_DB` is set from the given path.
  - 4. 4. Stdout and stderr are both collected as text.
  - 5. 5. The result has stdout, stderr and the exit code.
  - 6. 6. A non zero exit code is returned and is not thrown.
  - 7. 7. Tests must pass a database path so the CLI never touches the real database, a rule this spec adds.
  - 8. 8. A test runs the CLI without a path and asserts the helper warns, a proposal since it does not today.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/cli-runner.ts:10` to `:35`.
- **Dependencies:** REL-2655, REL-2649.
- **Acceptance:**
  - [ ] The result shape is exact.
  - [ ] A path is required by rule.
- **Test plan:** a result test; a non-zero test; a no-path test.
- **Sources:** `tests/e2e/helpers/cli-runner.ts:10` to `:57`.
- **Baseline:** `[x]` exists, the path rule `[ ]`.
- **Arabic and RTL:** Not applicable.

### REL-2659 Timeouts kill the child

- **Parent / sub-features:** REL-2655.
- **What it does:** A CLI run that hangs is killed and reported with exit code -1.
- **Rules and edge cases:**
  - 1. 1. The default timeout is 30000 ms.
  - 2. 2. At the timeout the child is killed with SIGKILL.
  - 3. 3. The helper resolves with the output so far and exit code -1.
  - 4. 4. A timeout is not an exception.
  - 5. 5. The timer is cleared when the child closes.
  - 6. 6. A start failure rejects with the error.
  - 7. 7. A test asserts exit code -1 is treated as a failure by the caller.
  - 8. 8. A test runs a sleeping stub with a 100 ms timeout and asserts -1 and a prompt return.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/cli-runner.ts:36` to `:55`.
- **Dependencies:** REL-2655.
- **Acceptance:**
  - [ ] A hang is killed.
  - [ ] The timer is cleared.
- **Test plan:** a kill test; a clear-timer test; a start-failure test.
- **Sources:** `tests/e2e/helpers/cli-runner.ts:36` to `:55`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2660 Test hygiene rules

- **Parent / sub-features:** REL-2655.
- **What it does:** The helpers support a few rules that keep tests safe and repeatable.
- **Rules and edge cases:**
  - 1. 1. Tests use a copied database and never the base file, per REL-2649.
  - 2. 2. Tests never reach the network.
  - 3. 3. Tests clean what they create.
  - 4. 4. Tests do not depend on order.
  - 5. 5. A test that needs time uses an injected clock where the module allows it.
  - 6. 6. A failing test prints the route or command it ran.
  - 7. 7. Helper changes are small and reviewed like code.
  - 8. 8. A repo scan asserts that no e2e file imports a network client.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/api-client.ts:1` and `cli-runner.ts:1`.
- **Dependencies:** REL-2655, REL-2649.
- **Acceptance:**
  - [ ] No network use exists in e2e tests.
  - [ ] Cleanup is checked.
- **Test plan:** a network-scan test; a cleanup test; an order test.
- **Sources:** `tests/e2e/helpers/api-client.ts:19` to `:30` and `tests/e2e/helpers/setup.ts:30` to `:62`.
- **Baseline:** `[~]` partly practised, the scans are `[ ]`.
- **Arabic and RTL:** Not applicable.
