# Web test-encoded contracts: code runner, arena settlement, host parity and server composition

Grounded in `apps/web/tests/{code-runner-worker-sandbox,code-runner-stop,arena-api,categorization-host-parity,headless-composition}.test.ts` (headers and bodies read this session).

### PLAT-1038 Code runner worker sandbox

- **What it does:** tests/code-runner-worker-sandbox.test.ts pins the sandboxed worker global policy: the preamble neutralizes every blocked global on the worker instance and across its prototype chain.
- **Repo placement:** `apps/web/tests/code-runner-worker-sandbox.test.ts` over `src/lib/code-runner-worker.ts`.
- **Rules:**
  - `WORKER_BLOCKED_GLOBALS` is the policy list; every entry must be present and must be neutralized, whether the global exists on the instance or is inherited through the prototype chain.
  - The neutralization preamble runs inside the worker before user code, so a global defined only on a prototype is still unreachable from user code.
  - The test builds realistic prototype chains (not just flat globals) and asserts the blocked set cannot be reached through any of them.
  - Adding a blocked global to the list without neutralizing it fails this suite; the policy and the mechanism move together.
  - The sandbox is defense-in-depth for user-authored code, not a security boundary against hostile native code.
- **Acceptance:**
  - [ ] Every name in `WORKER_BLOCKED_GLOBALS` is unreachable in the worker.
  - [ ] A prototype-chain-inherited blocked global is unreachable.
  - [ ] A new list entry without neutralization fails.
- **Baseline:** [x] Implemented: `apps/web/tests/code-runner-worker-sandbox.test.ts` shipped.
- **Dependencies:** PLAT-1039.
- **Notes:** Prototype-chain coverage is the part naive sandboxes miss; the test encodes it explicitly.

### PLAT-1039 Code runner stop semantics

- **What it does:** tests/code-runner-stop.test.ts (412 lines) pins the code runner's stop and timeout semantics using a FakeWorker harness: terminate actually kills the run, and the reported state is honest.
- **Repo placement:** `apps/web/tests/code-runner-stop.test.ts` over `src/lib/code-runner.ts`.
- **Rules:**
  - Stopping a run terminates its worker; no orphaned worker keeps executing after the stop resolves.
  - Timeouts terminate the worker the same way and report a timeout, not a stop.
  - The runner never reports completion for a terminated run; result reporting follows the worker's actual end state.
  - The FakeWorker harness stands in for a real Worker so the suite runs in node with no DOM; semantics are pinned against the harness contract.
  - Sequential runs do not leak state: a fresh run starts with a fresh worker.
- **Acceptance:**
  - [ ] A stopped run leaves no live worker.
  - [ ] A timed-out run reports timeout, not success.
  - [ ] A run after a stop starts clean.
- **Baseline:** [x] Implemented: `apps/web/tests/code-runner-stop.test.ts` shipped.
- **Dependencies:** PLAT-1038.
- **Notes:** Stop semantics are where runners usually lie (reporting success on kill); the suite pins honesty at both the stop and timeout paths.

### PLAT-1040 Arena server-issued settlement contract

- **What it does:** tests/arena-api.test.ts (1187 lines) pins the full arena settlement contract: GET deals a session and issues a server-owned run, POST settles only against that run, and the outcome is recomputed server-side.
- **Repo placement:** `apps/web/tests/arena-api.test.ts` over `app/api/arena/route.ts` (PLAT-986).
- **Rules:**
  - GET builds the session from real due cards through the review engine and issues a `runId` bound to the exact queue it dealt; the client cannot choose the queue.
  - POST settles only against that run: invented cards and repeated cards are rejected (400), unknown runs 404, a fresh in-progress claim 409s, and a stale claim can be reclaimed by a retry.
  - The outcome is recomputed server-side: a client reporting inflated bestCombo or a wrong result cannot change coins or XP.
  - Settlement is exactly-once: an identical replay returns the stored response with no re-mint, an altered log on a settled run is 409, and concurrent duplicate POSTs settle once.
  - Anti-cheat is the point: every client-asserted value that touches rewards is recomputed or rejected.
- **Acceptance:**
  - [ ] A POST with a card not in the dealt queue is 400.
  - [ ] A replayed identical POST returns the stored response without re-minting.
  - [ ] Two concurrent identical POSTs settle exactly once.
- **Baseline:** [x] Implemented: `apps/web/tests/arena-api.test.ts` shipped.
- **Dependencies:** PLAT-986, DISC-110 (arena settlement repo).
- **Notes:** This is the server-authoritative mirror of the client arena flow (DISC-077 onward); both halves exist and are pinned separately.

### PLAT-1041 Categorization host parity contract

- **What it does:** tests/categorization-host-parity.test.ts (114 lines) pins byte-for-byte agreement for the categorization domain across all four hosts: web, headless REST, MCP tools, and CLI.
- **Repo placement:** `apps/web/tests/categorization-host-parity.test.ts`.
- **Rules:**
  - The four hosts covered: web handler (/api/categorization and /api/prototype-exemplar), headless REST (/cognitive/categorization/_), MCP tools (categorization\__ and prototype_exemplar_*), and CLI (learning-hub categorization).
  - All hosts call the pure engines in @learning-hub/core and must return identical response envelopes; envelope shape is part of parity, not just payload values.
  - A host-specific fork (own categorization logic, own envelope) fails this suite.
  - Parity suites exist per cognitive domain; this one is the categorization slice (PLAT-994 pattern).
- **Acceptance:**
  - [ ] The same input yields the same envelope on all four hosts.
  - [ ] A host returning a differently shaped envelope fails.
- **Baseline:** [x] Implemented: `apps/web/tests/categorization-host-parity.test.ts` shipped.
- **Dependencies:** PLAT-994, PLAT-982, DISC-338.
- **Notes:** Parity at the envelope level, not just values, is what keeps clients host-agnostic.

### PLAT-1042 Headless server composition guard

- **What it does:** tests/headless-composition.test.ts (118 lines) is the TD-11 regression guard: it pins the whole headless route-table composition so a split-module refactor cannot silently drop routes.
- **Repo placement:** `apps/web/tests/headless-composition.test.ts` over `apps/server/src/routes.ts` and `apps/server/src/routes/`.
- **Rules:**
  - `apps/server/src/index.ts` imports `{ dispatch, routes }` from './routes', which binds `routes.ts`, not `routes/index.ts`, under bundler resolution; the TD-11 split only works while `routes.ts` stays a pure re-export of the area modules (PLAT-1009).
  - A merge resurrecting a monolithic `routes.ts` (or an area module that stops being concatenated) compiles fine and passes every functional test on still-registered paths while silently dropping the rest; this test exists to catch exactly that.
  - The guard asserts: every area table contributes, nothing is duplicated, and the parity domains shipped in TD-11 are actually reachable.
  - Route-table edits must keep this guard green; a deliberate removal updates the guard and the spec together.
- **Acceptance:**
  - [ ] Every area module's table appears in the composed routes.
  - [ ] No route is registered twice.
  - [ ] A monolithic resurrection fails this suite.
- **Baseline:** [x] Implemented: `apps/web/tests/headless-composition.test.ts` shipped.
- **Dependencies:** PLAT-1009, PLAT-994.
- **Notes:** Composition guards are cheap insurance against the class of bug where the build passes and half the API is gone.
