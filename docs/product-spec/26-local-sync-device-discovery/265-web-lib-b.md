# Device & Sync Spec Entries - Web Lib B

**Status:** reachable - `apps/web/src/lib/device.ts` exists and the import graph reaches it; `apps/web/tests/device.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 151, file 3 of 3: apps/web/src/lib modules in this lane's scope (device, host-guard, net-host, online-socket, updates). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1196 Web device identity contract

What it does: Client-side device identity for the multi-device sync roster. The identity deliberately does NOT live in the database: snapshots travel between devices wholesale, so any DB-resident identity would collide. A stable UUID in localStorage stays on the device and is sent with sync requests - the server stores it in `sync_devices` and mirrors the roster back through snapshots. Hydration-safe: everything is behind function calls, never module-level.

Repo placement: `apps/web/src/lib/device.ts` (77 lines).

Rules:

- Identity is a stable UUID in localStorage, never in the database.
- DB-resident identity is forbidden because snapshots travel wholesale between devices and would collide.
- The UUID is sent with sync requests; the server stores it in `sync_devices` and mirrors the roster back through snapshots.
- Hydration-safe: all access behind function calls, nothing at module level.

Acceptance:

- [x] Stable localStorage UUID as device identity
- [x] Sent with sync requests and stored server-side in `sync_devices`
- [x] No DB-resident identity; no module-level access

Baseline: Implemented. Web device identity shipped.

Dependencies: sync-meta device roster PLAT-1699 (server side); sync route DISC-790.

Notes: This is the device-discovery anchor on the client: the roster entry keys off this UUID.

### DISC-1197 Web host guard contract

What it does: Host/Origin guard for the Node web server (`LEARNING_HUB_TARGET=web`). Why: the app has no login (SECURITY.md). A page on another site can reach it by DNS rebinding (the attacker's hostname re-pointed at 127.0.0.1 so the browser treats the app as same-origin with that hostname), and a cross-site form or fetch can try to send a request. Browsers always send the real Host and Origin, so refusing names the app does not serve closes that route. What this is NOT: a browser-side defense only - requests with no Origin (curl, scripts, local programs) are allowed, and nothing here authenticates a non-browser client.

Repo placement: `apps/web/src/lib/host-guard.ts` (189 lines).

Rules:

- Refuse Host/Origin names the app does not serve (DNS-rebinding defense).
- Requests without an Origin are allowed (non-browser clients).
- The guard does not authenticate non-browser clients and does not claim to.
- The no-login stance is from SECURITY.md, recorded descriptively.

Acceptance:

- [x] Unserved Host/Origin names refused
- [x] Origin-less requests allowed and documented as out of scope
- [x] DNS-rebinding rationale recorded in the header

Baseline: Implemented. Host guard shipped for the Node web server.

Dependencies: SECURITY.md stance; net-host and the server's request pipeline.

Notes: The guard's honesty about what it is NOT (no non-browser auth) is part of the contract: surfaces must not treat it as authentication.

### DISC-1198 Web net host contract

What it does: Main-thread side of the outbound network bridge (see hub/protocol.ts). Executes the hub worker's net-request messages with the native HTTP client (`@tauri-apps/plugin-http` - Rust reqwest, no webview CORS) and streams the response back as net-head / net-chunk / net-end frames. Only active inside Tauri; the plugin module is imported dynamically so browser bundles never load it.

Repo placement: `apps/web/src/lib/net-host.ts` (83 lines).

Rules:

- Executes worker net-request messages via the Tauri HTTP plugin (Rust reqwest), bypassing webview CORS.
- Response streams back as net-head, net-chunk, net-end frames.
- Tauri-only; dynamic import keeps the plugin out of browser bundles.

Acceptance:

- [x] Worker net requests executed via `@tauri-apps/plugin-http`
- [x] Response framing as net-head/net-chunk/net-end
- [x] Dynamic import so browser bundles never load the plugin

Baseline: Implemented. Net host bridge shipped.

Dependencies: hub/protocol.ts message types (`HubNetFromWorker`, `HubNetToWorker`); the ai-adapters network seam DISC-1192 (the worker side installs its fetch through that seam).

Notes: This is the Tauri counterpart of the ai-adapters network seam: the worker's fetch override ultimately lands here.

### DISC-1199 Web online socket contract

What it does: Runtime-neutral WebSocket client for Learning HUB Live Study Rooms and Raids. Runs in Web, Tauri WebView and Android Web Workers. Features auto-reconnect with exponential backoff and message typing. Connection status is a four-state union: 'disconnected', 'connecting', 'connected', 'error'. Options are generic over state and chat types (`OnlineSocketOptions<TState, TChat>`).

Repo placement: `apps/web/src/lib/online-socket.ts` (194 lines).

Rules:

- Runtime-neutral: Web, Tauri WebView and Android Web Workers.
- Auto-reconnect with exponential backoff.
- Connection status is exactly the four-state union listed.
- Message typing generic over TState and TChat.

Acceptance:

- [x] WebSocket client runs in all three runtimes
- [x] Exponential-backoff auto-reconnect
- [x] Four-state connection status union
- [x] Generic state/chat typing

Baseline: Implemented. Online socket shipped.

Dependencies: online core DISC-1138 and the rooms/raids route family DISC-849.

Notes: Runtime neutrality mirrors sync-crypto's stance: one implementation, every runtime the product ships to.

### DISC-1200 Web updates service contract

What it does: Client-side update service - the build-flavor reader, Play-Store gate, device-local settings store, changelog fetch and background check scheduler for the OTA delta-update system (the header notes mega-run Epic 1, recorded descriptively; contract in `@learning-hub/core/update`, ops docs in docs/updates.md). Why this lives here and not in core: core only defines the data shapes (`UpdateChannel = nightly | beta | stable`). The build flavor is a build artifact of this app - CI bakes `LH_UPDATE_CHANNEL=play` into store-distributed Android builds (see docs/updates.md Play policy) - and store policy gates updates on it.

Repo placement: `apps/web/src/lib/updates.ts` (582 lines).

Rules:

- Core owns only the data shapes (`UpdateChannel = nightly | beta | stable`).
- Build flavor is an app build artifact: CI bakes `LH_UPDATE_CHANNEL=play` into store Android builds.
- Play-Store policy gating happens here, on the build flavor.
- Covers settings store, changelog fetch and the background check scheduler.

Acceptance:

- [x] Build-flavor reader and Play-Store gate implemented app-side
- [x] Update channel union matches the core contract (nightly, beta, stable)
- [x] Changelog fetch and background check scheduler present
- [x] `LH_UPDATE_CHANNEL=play` baking recorded descriptively

Baseline: Implemented. Web updates service shipped.

Dependencies: core update contract PLAT-1662; docs/updates.md; the Tauri update consumer.

Notes: The core/app split is deliberate: store policy is a property of the build, not of the update protocol.

---

_Batch 151, file 3 of 3. Entries DISC-1196 through DISC-1200. Sources: apps/web/src/lib heads (device.ts, host-guard.ts, net-host.ts, online-socket.ts, updates.ts), 2026-11-29._
