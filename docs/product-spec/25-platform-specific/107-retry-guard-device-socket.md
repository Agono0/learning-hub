# Transport retry, host guard, device identity, and live socket contracts

**Status:** reachable - `apps/web/src/lib/device.ts` exists and the import graph reaches it; `apps/web/tests/device.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{transport-retry,host-guard,device,online-socket}.ts` (read this session).

### PLAT-954 GET-only transport retry policy

- **What it does:** transport-retry.ts adds classified, bounded retries to GET requests, and refuses on principle to auto-retry mutations, because a retried mutation can double-commit.
- **Repo placement:** `apps/web/src/lib/transport-retry.ts`.
- **Rules:**
  - Only GET flows through `apiGetRetry`; POST, PUT, PATCH, and DELETE are never auto-retried anywhere in the app, and the honest failure path (toast plus a retry button on the actual action) is the designed alternative.
  - Retry decisions and backoff timing live in `@learning-hub/core/errors` (`shouldRetry`, `nextRetryMs`); only failures a retry can fix (offline, server, timeout) are retried, with exponential backoff between attempts.
  - The wrapper's attempt bound is core's cap, `RETRY_MAX_ATTEMPTS` (2 attempts). `RetryOptions.attempts` can lower it and cannot raise it. Core's cap is the one that applies because retry policy lives in `@learning-hub/core/errors`: one place decides when a retry can help, and the wrapper only spends the attempts that policy allows, so no caller can turn a GET into a longer retry loop than the policy sanctions.
  - Classification uses `classifyError` with the live `navigator.onLine` value (defaulting to online off-browser), so offline and server failures classify differently.
  - The thrown error is rebuilt from the last failure's classification: callers render `title` and `recovery` verbatim and show a retry button only when `canRetry` is set; `status`, `detail`, and `cause` ride along for diagnostics.
  - `now` is injectable for tests; backoff sleeps rely on the page's timers and are not compensated when the page is hidden.
- **Acceptance:**
  - [ ] A GET failing with a 500 retries with growing delays and eventually throws the classified error.
  - [ ] A GET failing with a 400 throws immediately with no retry.
  - [ ] A mutation helper does not exist in this module (code audit).
  - [ ] The thrown error carries `canRetry: false` for non-retryable classes.
- **Baseline:** [x] Implemented: `apps/web/src/lib/transport-retry.ts` shipped.
- **Dependencies:** PLAT-946 (the seam it wraps), PLAT-155 (error surfaces).
- **Notes:** There is one attempt number, not two: core's cap in `@learning-hub/core/errors`. Record any change to it here when it happens.

### PLAT-955 Host and origin guard for the no-login web server

- **What it does:** host-guard.ts closes the DNS-rebinding and cross-site request routes against the Node web server, which has no login, by refusing Host and Origin values the app does not serve.
- **Repo placement:** `apps/web/src/lib/host-guard.ts`; the thin Next shell is `proxy.ts`.
- **Rules:**
  - Loopback hostnames are exactly `localhost`, `127.0.0.1`, and `[::1]`; additional served hostnames come from `allowedHosts`, where a `host:port` entry also pins the port.
  - Cross-origin requests are accepted only from exact `allowedOrigins` entries or, on non-secret routes, from `chrome-extension://` origins when `extensionIds` is empty, or from pinned extension ids when it is not.
  - Secret routes (the `/api/focus/bridge` prefix, which returns the pairing token) are never reachable cross-origin by any allowlist or extension, no exceptions.
  - Secret-route matching checks both the raw path and a canonical form: percent-decoded repeatedly (bounded at 3 passes), lower-cased, with duplicate slashes and dot segments resolved, so an encoded or oddly cased spelling cannot dodge the rule.
  - Verdicts are typed: `ok`, or `403`/`421` with a reason; safe methods (GET, HEAD, OPTIONS) still pass Host checks.
  - The guard is honest about scope: it is a browser-side defense only; a request with no Origin header (curl, a script, any local program) is allowed, and nothing here authenticates a non-browser client or stops a local attacker who can already read the database.
  - The module is pure functions with no Next imports so it is unit-tested directly.
- **Acceptance:**
  - [ ] A browser page on an attacker domain re-pointed at 127.0.0.1 gets 421 on any API route.
  - [ ] `/api/focus/bridge` with a foreign Origin is refused even with an extension allowlist configured.
  - [ ] An encoded spelling of a secret route (percent-encoded or mixed case) is still refused.
  - [ ] A curl request with no Origin succeeds against an ordinary route.
- **Baseline:** [x] Implemented: `apps/web/src/lib/host-guard.ts` shipped with unit tests.
- **Dependencies:** PLAT-130, PLAT-260 (webview hardening is a separate layer).
- **Notes:** SECURITY.md records the no-login model this guard compensates for; any new secret route must join `SECRET_ROUTE_PREFIXES`.

### PLAT-956 Device identity outside the database

- **What it does:** device.ts holds the per-device identity used by the multi-device sync roster, deliberately in localStorage rather than the database, because snapshots travel between devices wholesale and a DB-resident identity would collide.
- **Repo placement:** `apps/web/src/lib/device.ts`.
- **Rules:**
  - The identity is a stable UUID stored under `lh-device-id` in localStorage, generated and persisted on first call; clearing site data creates a new device as far as sync is concerned, which is the accepted tradeoff of the design.
  - The editable device name lives under `lh-device-name` and is the label other devices show in the roster.
  - Platform detection maps the user agent to `web`, `windows`, `android`, or `other`; any Tauri runtime (or a LearningHUB user agent) counts as the Windows shell today, and the mapping is a display hint, not a security boundary.
  - All storage access sits behind function calls, never module-level code, so server-side rendering never touches window (the Phase-M19 hydration pattern).
  - Server-side or non-window contexts return an empty-id identity (`deviceId: ''`, platform 'other'); callers must tolerate the empty id and never persist it.
  - The device id travels with sync requests and the server stores it in `sync_devices`, mirroring the roster back through snapshots; the id itself is not a secret and authenticates nothing.
- **Acceptance:**
  - [ ] Two calls on one device return the same id; a second browser profile gets a different id.
  - [ ] Importing a snapshot from another device does not change this device's id.
  - [ ] Rendering during SSR produces the empty-id identity without throwing.
  - [ ] Renaming the device updates the label peers show after the next sync.
- **Baseline:** [x] Implemented: `apps/web/src/lib/device.ts` shipped.
- **Dependencies:** DISC-348 (the sync orchestrator consuming the id).
- **Notes:** If identity ever needs to survive storage clears, that is a product decision requiring a server-side roster claim, not a schema tweak.

### PLAT-957 Live study socket contract

- **What it does:** online-socket.ts is the runtime-neutral WebSocket client for Live Study Rooms and Raids, running unchanged in the web, the Tauri webview, and Android web workers, with bounded auto-reconnect.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`.
- **Rules:**
  - Reconnect uses exponential backoff capped at 5 attempts; after the cap the socket stays disconnected until the caller reconnects explicitly, so a dead server is not hammered forever.
  - The join payload is built and sent in `onOpen` on every open, first connect and each reconnect alike; nothing is cached or queued, so a rejoined room always sees fresh state.
  - Frames route by their `type` field only; the socket does not validate the server's room-state or chat shapes (they are the caller's generics), keeping the client agnostic to protocol evolution.
  - A server refusal (for example an unverified or replayed join) surfaces through `onRefused` with the server's code and does not trigger reconnect loops.
  - A heartbeat timer keeps the connection alive and detects silent drops; the timers are cleared on explicit close, which sets `closedExplicitly` to suppress reconnect.
  - Connection status is the four-state union disconnected, connecting, connected, error; UI reflects exactly these states.
- **Acceptance:**
  - [ ] Killing the server produces backoff retries, then a stable disconnected state after the 5th attempt.
  - [ ] A reconnect sends a fresh join payload, not a replay of the first one.
  - [ ] A refusal frame calls `onRefused` once and stops reconnecting.
  - [ ] Calling close leaves no running timers (leak check).
- **Baseline:** [x] Implemented: `apps/web/src/lib/online-socket.ts` shipped.
- **Dependencies:** DISC-406 (the engagement servers this connects to).
- **Notes:** Validation-by-generics is deliberate; schema checking belongs at the room handler, not in the socket.
