# Core contracts: web server ports A (net port, online signing, image storage, event engines)

**Status:** reachable - `apps/web/src/server/engine/index.ts` exists and the import graph reaches it; `apps/web/tests/net-bridge.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/{net,online-signing,storage,engine/index}.ts` (read this session).

### DISC-844 Outbound network port contract

- **What it does:** server/net.ts (27 lines) is the runtime-neutral outbound-network port for handlers, injected per target.
- **Repo placement:** `apps/web/src/server/net.ts` exporting setRemoteFetch and remoteFetch.
- **Rules:**
  - Handlers must never call global fetch directly: on web the port is global fetch, but under the hub worker the native HTTP bridge (tauri-plugin-http executing in Rust) is installed at boot, so remote calls are not subject to webview CORS; a direct fetch would work on web and silently depend on permissive CORS headers on native (the header marks this the repo's MASTER-FIX-PLAN F-07 item, recorded descriptively).
  - Injection follows the storage port pattern: handlers import only these functions; targets wire the implementation at boot.
  - The default implementation is the global fetch, replaced exactly once per target boot.
- **Acceptance:**
  - [ ] No handler file imports or calls global fetch for outbound traffic.
  - [ ] Under the hub worker, remoteFetch routes through the native bridge.
- **Baseline:** [x] Implemented: `apps/web/src/server/net.ts` shipped.
- **Dependencies:** PLAT-946, PLAT-1249, DISC-809.
- **Cross-references:** DISC-1069 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Twenty-seven lines that decide whether native builds can talk to league authorities at all.

### DISC-845 Online request signing contract

- **What it does:** server/online-signing.ts (70 lines) signs worker requests and room-join assertions with the device key.
- **Repo placement:** `apps/web/src/server/online-signing.ts` over core identity-crypto (digestHex, requestSigningPayload, joinAssertionPayload, signIdentityPayload) and the db online identity.
- **Rules:**
  - The private key never leaves the server: the browser only ever receives a finished, short-lived join assertion.
  - A device without a key or not in device_key mode gets null and stays anonymous, exactly as before signing existed.
  - Request signatures bind method, host, path-and-query, timestamp, and the SHA-256 of the body into the signed payload; headers are x-lh-key, x-lh-ts, and x-lh-sig.
  - Join assertions are single-use per room per worker with a 2-minute TTL (the worker allows at most 5), a random jti, and a signature over host, room, exp, and jti.
- **Acceptance:**
  - [ ] A device in offline mode receives null and no headers.
  - [ ] A join assertion older than its TTL is invalid by construction of exp.
- **Baseline:** [x] Implemented: `apps/web/src/server/online-signing.ts` shipped.
- **Dependencies:** DISC-684, PLAT-1126, DISC-454.
- **Notes:** Short TTL plus single-use jti is what makes a leaked assertion nearly worthless.

### DISC-846 Image storage port contract

- **What it does:** server/storage.ts (138 lines) is the ImageStore port for occlusion-card image bytes: DB-backed by default, with the Node-fs store kept as the legacy read fallback.
- **Repo placement:** `apps/web/src/server/storage.ts` defining ImageStore, DbImageStore, and NodeFsImageStore.
- **Rules:**
  - Route handlers talk only to the port through getImageStore and never touch node:fs themselves; the seam is deliberate.
  - The DB store base64-encodes bytes into the images.data column so uploads work identically on Windows, Android (Tauri), and browser or worker runtimes with no filesystem; base64 uses chunked btoa to stay under engine argument limits.
  - Rows written before the DB store existed have data NULL and their bytes on disk; DbImageStore.get falls through to NodeFsImageStore for exactly those rows.
  - put stores the bytes and registers the images row, resolving to the storage id (a sanitized-extension uuid filename) and the registry row id; the MIME arrives pre-validated from the upload route, which owns the allow-list and size cap, and is stored verbatim for get to serve back.
  - Both implementations lazy-load their node: and db imports inside methods, so importing the module keeps them out of the static import graph and the DB store runs on the sqlite-wasm driver.
  - Mapping the app-level id to a storage id stays with the caller: registry metadata is not byte storage.
- **Acceptance:**
  - [ ] A legacy row with null data still serves its bytes from disk.
  - [ ] put sanitizes the extension to lowercase alphanumerics with a png fallback.
- **Baseline:** [x] Implemented: `apps/web/src/server/storage.ts` shipped.
- **Dependencies:** PLAT-1310, DISC-836, PLAT-1249.
- **Cross-references:** DISC-1072 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The port pattern is what lets the same upload route run inside a webview worker with no filesystem at all.

### DISC-847 In-app event engines contract

- **What it does:** server/engine/index.ts (52 lines) holds the server-side event-bus subscribers that turn platform events into cross-system behavior without any page calling them directly.
- **Repo placement:** `apps/web/src/server/engine/index.ts` over core eventBus with db guild and identity repos.
- **Rules:**
  - Boot is lazy and idempotent: ensureEnginesLoaded runs once per process, the same pattern as ensurePluginsLoaded, and handlers call it.
  - The guild XP bridge: every committed review contributes its earned XP to the learner's guild using the same alias the social surfaces use; anti-cheat stays in the review engine, this bridge only distributes XP already committed.
  - The streak guardian: a broken streak pings the local notification channel when the browser Notification API exists and permission is granted, with a fixed gentle message; CLI and MCP hosts get this from the streak-guardian plugin instead.
  - Engine failures never break the emitter: every subscriber wraps its body in try and logs, the same isolation as plugins.
- **Acceptance:**
  - [ ] A throwing subscriber leaves eventBus emission working for the next subscriber.
  - [ ] A review with zero or negative XP contributes nothing to the guild.
- **Baseline:** [x] Implemented: `apps/web/src/server/engine/index.ts` shipped.
- **Dependencies:** DISC-810, PLAT-1343, DISC-814.
- **Notes:** Event engines are how cross-feature behavior happens without handlers growing coupling: the review route knows nothing about guilds.
