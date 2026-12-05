# Platform Spec Entries - Hub C and Platform A

**Status:** reachable - `apps/web/src/hub/handlers-registry.ts` exists and the import graph reaches it; `apps/web/tests/net-bridge.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 162, file 3 of 3: hub net-bridge and handlers-registry, then the platform adapter vein (permissions, updater, sideload). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1790 Hub net bridge contract

What it does: Worker side of the outbound network bridge (see protocol.ts). `createBridgedFetch` returns a spec-shaped `fetch` that forwards each request to the main thread and rebuilds a streaming Response from the net-head / net-chunk / net-end frames - so AI SDK streaming (chat) works unchanged while the actual HTTP runs natively (tauri-plugin-http), free of webview CORS. AbortSignal is honored in both directions.

Repo placement: `apps/web/src/hub/net-bridge.ts` (110 lines).

Rules:

- Worker-side fetch is spec-shaped, forwarding to the main thread.
- Responses rebuild as streams from net-head/net-chunk/net-end frames.
- AbortSignal honored in both directions.

Acceptance:

- [x] Bridged fetch with streaming rebuild
- [x] Bidirectional abort support
- [x] AI SDK streaming works unchanged over the bridge

Baseline: Implemented. Hub net bridge shipped.

Dependencies: net-host DISC-1198 (main-thread executor); ai network seam DISC-1192 (the fetch the adapters install).

Notes: This is where the ai-adapters network seam lands in Tauri: setNetworkFetch installs the bridged fetch.

### PLAT-1791 Hub handlers registry contract

What it does: Static handler registry for the hub worker - every runtime-neutral handler under src/server/handlers/**, imported EAGERLY so the worker bundle is self-contained (no filesystem route discovery, no Next.js runtime). The tree mirrors app/api/** one-to-one: each handler module exports withRoute-wrapped Request-to-Response functions; [id] directories become single-segment parameters (at most 2 dynamic segments deep).

Repo placement: `apps/web/src/hub/handlers-registry.ts` (599 lines).

Rules:

- Eager static imports; no runtime route discovery.
- Tree mirrors app/api/** one-to-one.
- Dynamic segments are single-segment parameters, at most 2 deep.

Acceptance:

- [x] Self-contained eager registry
- [x] One-to-one mirror of the API tree
- [x] Recorded dynamic-segment rule

Baseline: Implemented. Hub handlers registry shipped.

Dependencies: hub worker PLAT-1786 (the host); api helpers PLAT-1705 (withRoute).

Notes: The one-to-one mirror is the offline-parity guarantee: every API route exists in the worker.

### PLAT-1792 Platform permissions adapter contract

What it does: Platform permission adapter - the ONLY module that talks to OS/browser permission APIs (Tauri notification plugin, Web Notifications, push subscriptions). Everything else (Permission Center, nudge banner, settings summary) consumes the pure catalog from `@learning-hub/core/permissions` through this adapter, so behavior stays identical on web, Android, iOS and desktop while the runtime details live in exactly one file.

Repo placement: `apps/web/src/platform/permissions.ts` (302 lines).

Rules:

- Sole permission-API touch point.
- All consumers go through the pure core catalog via this adapter.
- Identical behavior across web, Android, iOS and desktop.

Acceptance:

- [x] Single permission adapter over OS/browser APIs
- [x] Core catalog consumed through the adapter
- [x] Cross-runtime behavior parity

Baseline: Implemented. Platform permissions adapter shipped.

Dependencies: permissions core DISC-1140; PermissionNudge DISC-1269 and NotificationBell DISC-1268 (consumers).

Notes: One file owns every runtime difference; that is what makes the nudge and center runtime-agnostic.

### PLAT-1793 Platform updater bridge contract

What it does: Native update bridge - the webview-side wrappers around the Rust update commands and the official Windows updater plugin. Mirrors platform/sideload.ts and platform/haptics.ts: dynamic `@tauri-apps/api` imports behind `isTauri`, null/no-op on plain web, and every native error resolves to a calm sentinel.

Repo placement: `apps/web/src/platform/updater.ts` (167 lines, 'use client').

Rules:

- Dynamic @tauri-apps/api imports gated on isTauri.
- Plain web gets null/no-op behavior.
- Native errors resolve to calm sentinels, never throws into the UI.

Acceptance:

- [x] isTauri-gated dynamic imports
- [x] No-op web behavior and calm error sentinels

Baseline: Implemented. Platform updater bridge shipped.

Dependencies: updates service DISC-1200 (orchestrator); core update contract PLAT-1662.

Notes: Calm sentinels keep update failures from crashing settings surfaces.

### PLAT-1794 Platform sideload bridge contract

What it does: Android sideload install bridge (the file cites O1-13, recorded descriptively) - the webview-side wrapper around the `MaxUpdatePlugin` Kotlin plugin (PackageInstaller) and its Rust commands (`update_android_device_info`, `update_install_android_apk`).

Repo placement: `apps/web/src/platform/sideload.ts` (74 lines, 'use client').

Rules:

- Wraps the MaxUpdatePlugin Kotlin PackageInstaller path.
- Rust commands: update_android_device_info, update_install_android_apk.

Acceptance:

- [x] Sideload bridge over the recorded plugin and commands

Baseline: Implemented. Platform sideload bridge shipped.

Dependencies: platform updater PLAT-1793 (sibling bridge); src-tauri update module (Rust side).

Notes: Sideload is the non-Play Android path; the Play build goes through the store gate in the updates service.

---

_Batch 162, file 3 of 3. Entries PLAT-1790 through PLAT-1794. Sources: apps/web/src/hub heads (net-bridge.ts, handlers-registry.ts), apps/web/src/platform heads (permissions.ts, updater.ts, sideload.ts), 2026-11-29._
