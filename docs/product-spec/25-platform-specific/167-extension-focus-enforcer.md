# Platform contracts: browser extension (Max Focus enforcer)

Grounded in `apps/extension/src/{manifest.json,service-worker.ts,capture.ts,friction.ts,popup.ts,state.ts,sync.ts}` (read this session).

### PLAT-1239 Extension manifest contract

- **What it does:** apps/extension/src/manifest.json (29 lines) declares the MV3 extension "Learning HUB - Max Focus Enforcer": it enforces website allowlists and friction gates during deep-learning sessions.
- **Repo placement:** `apps/extension/src/manifest.json`.
- **Rules:**
  - Manifest V3 with declarativeNetRequest and declarativeNetRequestWithHostAccess for blocking, plus storage, alarms, tabs, contextMenus, and webNavigation.
  - The permission set is the whole enforcement surface; no broader host powers than DNR needs.
- **Acceptance:**
  - [ ] The manifest lists exactly the pinned permission set.
- **Baseline:** [x] Implemented: `apps/extension/src/manifest.json` shipped.
- **Dependencies:** PLAT-994.
- **Notes:** DNR (not webRequest) is the MV3-compatible blocking path; the permission choice is forced by the platform.

### PLAT-1240 Extension service worker contract

- **What it does:** apps/extension/src/service-worker.ts (177 lines) is the MV3 background worker: it syncs with the native loopback bridge or web server, applies DNR rules, and fail-closed guards active sessions.
- **Repo placement:** `apps/extension/src/service-worker.ts` over `@learning-hub/core/focus-lock` (buildDnrRules) and the local capture module.
- **Rules:**
  - DNR rules come from the core focus-lock module, not extension-local logic.
  - Active sessions fail closed: when state is uncertain, blocking stays on.
  - The worker orchestrates capture endpoints, deck resolution, and send-to-first transport.
- **Acceptance:**
  - [ ] Rule application uses buildDnrRules output.
- **Baseline:** [x] Implemented: `apps/extension/src/service-worker.ts` shipped.
- **Dependencies:** PLAT-1239, DISC-738.
- **Cross-references:** DISC-1261 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Fail-closed is the enforcer's reason to exist; a fail-open focus lock is a suggestion.

### PLAT-1241 Extension capture contract

- **What it does:** apps/extension/src/capture.ts (115 lines) implements context-menu capture as pure request builders plus a transport-agnostic sender, free of chrome.* so it is unit-testable in Node.
- **Repo placement:** `apps/extension/src/capture.ts` (MAX_CARD_FRONT, CaptureRequest, buildCardCreate, buildReaderIngest, captureEndpoints, resolveDeck, sendToFirst).
- **Rules:**
  - MAX_CARD_FRONT caps a selection turned into a card front at 1000 characters.
  - The service worker supplies fetch and the candidate base URLs: native loopback bridge first, then the local web dev server.
  - All request construction is pure; no chrome globals in this module.
- **Acceptance:**
  - [ ] Builders produce their pinned request shapes without a browser.
- **Baseline:** [x] Implemented: `apps/extension/src/capture.ts` shipped.
- **Dependencies:** PLAT-1240.
- **Cross-references:** DISC-1263 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The chrome-free seam is why capture logic can be tested in the Node suite instead of an extension harness.

### PLAT-1242 Extension friction and popup contract

- **What it does:** apps/extension/src/friction.ts (101 lines) and popup.ts (50 lines) pin friction capture and the pairing popup: blocked-attempt recording and the pairing-token UI.
- **Repo placement:** `apps/extension/src/friction.ts` over `@learning-hub/core/focus-lock` (isDomainAllowed, normalizeDomain) and `./state` (StoredLock); `apps/extension/src/popup.ts` over `./state` (STATE_KEYS, isLockActive, normalizePort, parseStoredState).
- **Rules:**
  - During an active Max Focus session a blocked navigation produces one friction event, fire-and-forget, silent by contract: no popups, no counters.
  - The decision function is pure and testable; the service worker wires it to navigation events.
  - The popup reads and writes pairing token and loopback port through the validated state reader.
- **Acceptance:**
  - [ ] A blocked navigation yields exactly one friction event.
  - [ ] Popup state round-trips through parseStoredState.
- **Baseline:** [x] Implemented: `apps/extension/src/{friction,popup}.ts` shipped.
- **Dependencies:** PLAT-1240, PLAT-1243.
- **Notes:** The attempt is the learning signal: the gate blocks, the friction event teaches (the file header names the repo's F-10 plan item).

### PLAT-1243 Extension state and sync contract

- **What it does:** apps/extension/src/state.ts (79 lines) and sync.ts (211 lines) pin persisted state and lock sync: one validated reader, source-labeled locks, and a hardened web fallback.
- **Repo placement:** `apps/extension/src/state.ts` (DEFAULT_PORT 47615, StoredLock source labels) and `apps/extension/src/sync.ts` over `@learning-hub/core/focus-lock` (MAX_LOCK_HORIZON_MS, isValidNonce, verifyLockProof).
- **Rules:**
  - chrome.storage data is untrusted: nothing is used without shape validation (parseStoredState shared by worker and popup).
  - Sync order: native loopback bridge, then web fallback (accepted only with a verified nonce-bound HMAC proof), then cached lock.
  - A response that does not verify never touches rules or cache; it is treated exactly like a failed fetch.
  - Source labels are descriptive, not a security assurance for loopback: the bearer token goes to whichever local process owns the port (the files' own documented limitation).
- **Acceptance:**
  - [ ] An unverifiable web response leaves rules and cache untouched.
- **Baseline:** [x] Implemented: `apps/extension/src/{state,sync}.ts` shipped.
- **Dependencies:** PLAT-1242, LSYN-003.
- **Notes:** The verify-or-ignore rule keeps a spoofed web response from unlocking the browser.
