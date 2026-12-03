# Browser extension: capture, friction, state, lock sync and the service worker

Grounded in `apps/extension/src/{capture,friction,state,sync,service-worker}.ts` (headers and bodies read this session).

### PLAT-1011 Extension capture module

- **What it does:** apps/extension/src/capture.ts builds context-menu capture requests and sends them to the first reachable backend, kept free of `chrome.*` so it is unit-testable in Node.
- **Repo placement:** `apps/extension/src/capture.ts`.
- **Rules:**
  - The module is pure request builders plus a transport-agnostic sender; the service worker supplies `fetch` and the candidate base URLs.
  - Candidate backends try in priority order: the native loopback bridge first, then the local web dev server.
  - A selection becomes a card front capped at `MAX_CARD_FRONT` (1,000 characters); giant selections never produce giant cards.
  - Builders cover card creation (`buildCardCreate`), reader ingest (`buildReaderIngest`), and deck resolution (`resolveDeck`); each returns a `{ path, body }` pair with no side effects.
  - `sendToFirst` walks candidates in order; a backend failure falls through to the next without surfacing partial success.
- **Acceptance:**
  - [ ] The module imports cleanly in Node with no chrome globals.
  - [ ] A 5,000-character selection produces a 1,000-character front.
  - [ ] With loopback down, capture lands on the web dev server.
- **Baseline:** [x] Implemented: `apps/extension/src/capture.ts` shipped.
- **Dependencies:** PLAT-938 (loopback contract), DISC-381.
- **Notes:** Chrome-free modules are the extension's testing strategy; the service worker is the only chrome-aware layer.

### PLAT-1012 Extension friction capture

- **What it does:** apps/extension/src/friction.ts records distraction attempts during Max Focus: the DNR rules block the domains, but the attempt itself is the learning signal, captured where it actually happens.
- **Repo placement:** `apps/extension/src/friction.ts`.
- **Rules:**
  - During an active Max Focus session the DNR rules already block distraction domains; friction capture exists because the blocked attempt is exactly the leak the web app records via its friction gate, and the browser is where it happens (F-10).
  - The decision function is pure and testable (`decideFriction` over core's `isDomainAllowed` and `normalizeDomain`); the service worker wires it to navigation events and reports fire-and-forget.
  - Silent by contract: no popups, no counters; a navigation either produces one friction event or nothing.
  - One navigation produces at most one event; repeated loads of the same blocked page do not multiply events per navigation.
  - Friction reports go to the same capture transport (`buildFrictionReport` returns a `CaptureRequest`).
- **Acceptance:**
  - [ ] A blocked navigation during a lock produces exactly one friction event.
  - [ ] Navigations outside a lock produce none.
  - [ ] The decision function runs in Node tests without chrome globals.
- **Baseline:** [x] Implemented: `apps/extension/src/friction.ts` shipped.
- **Dependencies:** DISC-394 (friction ledger), PLAT-934, PLAT-1011.
- **Notes:** Silence is the design: the user already knows the page is blocked; the event is for their review data, not for interruption.

### PLAT-1013 Extension state reader

- **What it does:** apps/extension/src/state.ts is the one validated reader for persisted extension state, shared by the service worker and the popup.
- **Repo placement:** `apps/extension/src/state.ts`.
- **Rules:**
  - `chrome.storage` hands back untyped data (stale from an older version or edited by hand), so nothing is trusted without checking its shape (`parseStoredState`).
  - The native loopback bridge defaults to port 47615 (`DEFAULT_PORT`).
  - Cached locks carry a provenance label: `loopback-verified` (a native bridge reply whose nonce-bound HMAC proof verified), `fallback-verified` (a web response whose nonce-bound HMAC proof verified), or `legacy` (written before provenance existed, may have come from an unsigned web response, and is never relabeled as verified). The label set is `apps/extension/src/state.ts:42`.
  - Both verified labels mean the reply's proof checked out against a fresh nonce under the pairing token; an entry older versions labeled `loopback` came from an unauthenticated reply and reads back as `legacy` (`apps/extension/src/state.ts:59-63`). A label says how the entry arrived, not that the local process that served it is trustworthy on its own: possession of the port is still not authentication of the bridge binary.
  - One reader for both consumers: the service worker and the popup never parse state independently.
- **Acceptance:**
  - [ ] Hand-edited storage fails parsing and reads as defaults.
  - [ ] A `legacy` lock never upgrades to `fallback-verified` without a fresh verified response.
  - [ ] Popup and service worker render the same state for the same storage.
- **Baseline:** [x] Implemented: `apps/extension/src/state.ts` shipped.
- **Dependencies:** PLAT-934, PLAT-1014.
- **Notes:** The provenance labels document a real trust boundary: loopback possession is not authentication.

### PLAT-1014 Extension lock sync orchestration

- **What it does:** apps/extension/src/sync.ts orchestrates lock sync for the service worker, with every side effect injected so the decision flow is testable without chrome globals.
- **Repo placement:** `apps/extension/src/sync.ts`.
- **Rules:**
  - Source order: native loopback bridge, then the web fallback (accepted only with a verified HMAC proof via core's `verifyLockProof` and `isValidNonce`), then the cached lock.
  - Both sources are proof-checked, and the loopback reply is read only when its proof verifies (`apps/extension/src/sync.ts:126-152`, where a failed proof returns `unverified` and nothing is applied). What remains unchanged is the bridge's own trust boundary: the bearer token still goes to whichever local process owns the port, so a verified reply proves the process holds the token, not that it is the Learning HUB app.
  - A fallback response that does not verify never touches the DNR rules or the cache: it is treated exactly like a failed fetch, so the cached-lock decision runs.
  - Bounds: `MAX_RESPONSE_BYTES` 64 KiB and `FETCH_TIMEOUT_MS` 5,000 on the fallback fetch; lock horizons respect core's `MAX_LOCK_HORIZON_MS`.
  - Every side effect (fetch, storage, clock) is injected; the orchestration itself is a pure decision flow.
- **Acceptance:**
  - [ ] A forged fallback response leaves rules and cache untouched.
  - [ ] With loopback and fallback both failing, the cached lock applies.
  - [ ] The decision flow runs in Node tests with injected effects.
- **Baseline:** [x] Implemented: `apps/extension/src/sync.ts` shipped.
- **Dependencies:** PLAT-1013, PLAT-934; DISC-393.
- **Notes:** Treating unverified as unreachable is the fail-closed move; any "partially trusted" state would be a downgrade path.

### PLAT-1015 Focus enforcer service worker

- **What it does:** apps/extension/src/service-worker.ts is the MV3 background worker: it syncs with the native loopback bridge or web server, applies Declarative Net Request rules, and fail-closed guards active sessions.
- **Repo placement:** `apps/extension/src/service-worker.ts`.
- **Rules:**
  - DNR rules build in core (`buildDnrRules` from `@learning-hub/core/focus-lock`); the worker applies them, it does not compute them.
  - Fail-closed for active sessions: when state is uncertain during an active lock, the blocking posture holds.
  - All chrome awareness lives here: capture (PLAT-1011), friction (PLAT-1012), state (PLAT-1013), and sync (PLAT-1014) stay chrome-free and import here.
  - Session changes re-derive rules from the synced lock; rules never persist stale after a lock ends.
  - The worker parses stored state only through the validated reader.
- **Acceptance:**
  - [ ] Ending a lock removes its DNR rules.
  - [ ] A service-worker restart with a cached active lock re-applies blocking.
  - [ ] All core rule computation happens in `@learning-hub/core`, asserted by the import graph.
- **Baseline:** [x] Implemented: `apps/extension/src/service-worker.ts` shipped.
- **Dependencies:** PLAT-1011, PLAT-1012, PLAT-1013, PLAT-1014, PLAT-934.
- **Notes:** MV3's ephemeral worker lifecycle is why the cached lock matters: the worker wakes cold and must still enforce.
