# Device & Sync Spec Entries - Extension A

Device-sync lane entries for local-sync and device-discovery concerns. Batch 161, file 1 of 3: the browser extension vein (service-worker, popup, capture, friction, state). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1261 Extension service worker contract

What it does: Learning HUB Focus Enforcer - Background Service Worker (MV3). Synchronizes with the native app's loopback bridge or the web server, applies Declarative Net Request rules, and fail-closed guards active sessions. DNR rules build via core `buildDnrRules` from focus-lock.

Repo placement: `apps/extension/src/service-worker.ts` (177 lines).

Rules:

- Syncs against the native loopback bridge first, web server as fallback.
- DNR rules come from core `buildDnrRules`.
- Active sessions are guarded fail-closed.

Acceptance:

- [x] Loopback-first synchronization
- [x] Core-built DNR rules applied
- [x] Fail-closed session guard

Baseline: Implemented. Extension service worker shipped.

Dependencies: focus-lock core DISC-1115; sync orchestration DISC-1265.

Cross-references: Duplicate of PLAT-1240 (canonical) for the same subject.

Notes: Fail-closed means a sync failure during Max Focus keeps the block rules in place.

### DISC-1262 Extension popup contract

What it does: Extension popup - the pairing form (pairing token plus loopback port), status badge and saved-message surface. Reads and normalizes persisted state via the shared state module (`STATE_KEYS`, `isLockActive`, `normalizePort`, `parseStoredState`).

Repo placement: `apps/extension/src/popup.ts` (50 lines).

Rules:

- Pairing form fields: pairing token, loopback port.
- State access only through the validated state module.

Acceptance:

- [x] Pairing form over validated state helpers
- [x] Port normalization and lock-status display

Baseline: Implemented. Extension popup shipped.

Dependencies: state module DISC-1264.

Notes: The popup is thin by design; all trust decisions live in the validated state reader.

### DISC-1263 Extension capture contract

What it does: Context-menu capture - pure request builders plus a transport-agnostic sender. Kept free of `chrome.*` so it can be unit-tested in Node. The service worker supplies `fetch` and the candidate base URLs (native loopback bridge first, then the local web dev server).

Repo placement: `apps/extension/src/capture.ts` (115 lines).

Rules:

- No `chrome.*` references in this module (Node-testable).
- Transport injected: the service worker supplies fetch and base-URL candidates.
- Base-URL order: native loopback first, local web dev server second.

Acceptance:

- [x] chrome-free pure builders with injected transport
- [x] Recorded base-URL fallback order

Baseline: Implemented. Extension capture shipped.

Dependencies: service worker DISC-1261 (the injector).

Cross-references: Duplicate of PLAT-1241 (canonical) for the same subject.

Notes: chrome-free-by-construction is the testability stance shared across the extension's pure modules.

### DISC-1264 Extension state contract

What it does: Persisted extension state - one validated reader shared by the service worker and the popup. `chrome.storage` hands back untyped data (it can be stale from an older version or edited by hand), so nothing is trusted without checking its shape. Also defines the native app loopback bridge default port.

Repo placement: `apps/extension/src/state.ts` (79 lines).

Rules:

- All chrome.storage reads validate shape before use.
- One reader shared by service worker and popup.
- Loopback default port defined here.

Acceptance:

- [x] Validated shared state reader
- [x] Loopback default port constant

Baseline: Implemented. Extension state shipped.

Dependencies: popup DISC-1262 and service worker DISC-1261 (consumers).

Notes: Shape-check-everything is the extension's corrupted-store rule, same family as the web device-local stores.

### DISC-1265 Extension sync orchestration contract

What it does: Lock sync orchestration for the service worker, with every side effect injected so the real decision flow is testable without chrome globals. Scope (recorded descriptively from the header): this hardens the WEB FALLBACK only; the native loopback path is unchanged and is NOT authenticated by this change - the bearer token goes to whichever local process owns the port; `source` labels are descriptive, not a security assurance for loopback.

Repo placement: `apps/extension/src/sync.ts` (211 lines).

Rules:

- Every side effect injected (testable decision flow).
- Bearer hardening applies to the web fallback path only.
- Loopback bearer tokens are not a security boundary (recorded explicitly).

Acceptance:

- [x] Injected side effects for testability
- [x] Web-fallback hardening scope recorded
- [x] Loopback trust caveat recorded verbatim from the header's stance

Baseline: Implemented. Extension sync orchestration shipped.

Dependencies: service worker DISC-1261; focus-lock repo DISC-1166 (bridge pairing counterpart).

Notes: The header's honesty about loopback trust is part of the contract: no surface may present the token as loopback authentication.

---

_Batch 161, file 1 of 3. Entries DISC-1261 through DISC-1265. Sources: apps/extension/src heads (service-worker.ts, popup.ts, capture.ts, state.ts, sync.ts), 2026-11-29._
