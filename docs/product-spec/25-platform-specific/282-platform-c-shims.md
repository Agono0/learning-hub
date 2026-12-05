# Platform Spec Entries - Platform C and Shims

**Status:** reachable - `apps/web/src/platform/shims/better-sqlite3.ts` exists and the import graph reaches it; `apps/web/tests/update-progress.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 164, file 3 of 3: update progress bridge, then the Tauri-target shims directory. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1805 Update progress bridge contract

What it does: Update download progress bridge (the file cites O1-27/O1-29, recorded descriptively) - subscribes the webview to the Rust downloader's update://download-progress events (O1-16: `{ downloaded, total }` emitted from update_download_file), derives the banner's live bar, and fires the "update ready, restart to apply" OS notification when the download completes (through the shared notifications gate in @/platform/permissions - permission is requested, never assumed). Null off-Tauri or before any event - the banner simply shows its plain "Preparing..." state. The listener is dynamic-imported (haptics pattern).

Repo placement: `apps/web/src/platform/update-progress.ts` (88 lines, 'use client').

Rules:

- Subscribes to update://download-progress with the `{ downloaded, total }` payload.
- Completion notification goes through the shared permissions gate; permission requested, never assumed.
- Null off-Tauri and before the first event; the banner shows its plain preparing state.
- Dynamic-imported listener (haptics pattern).

Acceptance:

- [x] Event-driven progress with completion notification
- [x] Null-safe off-Tauri behavior and gated notification

Baseline: Implemented. Update progress bridge shipped.

Dependencies: PLAT-1792 Platform permissions adapter contract; PLAT-1793 Platform updater bridge contract.

Notes: The banner has an honest empty state, so the bridge never fakes progress.

### PLAT-1806 Tauri shims directory contract

What it does: The platform/shims directory holds the Tauri-target stand-ins for packages whose real implementations cannot run (or bundle) inside the webview. Every shim is aliased in next.config.ts for LEARNING_HUB_TARGET=tauri only, and every shim either throws loudly on use (for code paths the Tauri build never takes) or loads the real thing from a vendored static asset (for code paths it does).

Repo placement: `apps/web/src/platform/shims/` (better-sqlite3.ts, node-builtins.ts, sqlite-wasm.ts).

Rules:

- Shims alias only under LEARNING_HUB_TARGET=tauri.
- Two shim kinds: fail-loud stand-ins and vendored loaders.
- A shim's job is resolution, never silent misbehavior.

Acceptance:

- [x] Tauri-only aliasing rule recorded
- [x] Fail-loud versus vendored-load taxonomy

Baseline: Implemented. Tauri shims directory shipped.

Dependencies: next.config.ts aliasing; hub worker PLAT-1786 (the consumer that never takes the shimmed paths).

Notes: The directory exists so shared packages keep importing their usual module names while the webview substitutes reality.

### PLAT-1807 better-sqlite3 shim contract

What it does: Tauri-target stand-in for the native better-sqlite3 addon. drizzle-orm/better-sqlite3 imports the addon at module top-level (only to support drizzle('path.db')). The hub worker never takes that path - it hands drizzle the sqlite-wasm shim - so the import just has to resolve. The stand-in class throws on construction: better-sqlite3 is not available in the Tauri webview, use the sqlite-wasm driver.

Repo placement: `apps/web/src/platform/shims/better-sqlite3.ts` (15 lines).

Rules:

- Import resolves; construction throws with the recorded message.
- Aliased for LEARNING_HUB_TARGET=tauri only.

Acceptance:

- [x] Resolving stand-in that throws on use

Baseline: Implemented. better-sqlite3 shim shipped.

Dependencies: PLAT-1806 (the directory rules); sqlite-wasm shim PLAT-1809 (the real driver).

Notes: Fail-loud by design: reaching the constructor means a wiring bug, and the error says exactly what to use instead.

### PLAT-1808 Node builtins shim contract

What it does: Tauri-target stand-in for the Node built-ins (node:fs, node:path, node:module, node:url, node:fs/promises) that shared packages import for their Node-only code paths (db path resolution, fs image store, filesystem plugin scanning). Under Tauri those paths are never taken - the worker passes explicit paths/drivers and uses the DB-backed image store - so these only need to resolve. Anything that does reach them fails loudly instead of silently misbehaving.

Repo placement: `apps/web/src/platform/shims/node-builtins.ts` (58 lines).

Rules:

- Five built-ins stubbed: fs, path, module, url, fs/promises.
- Every reached stub throws `${name} is not available in the Tauri webview`.
- Aliased for LEARNING_HUB_TARGET=tauri only.

Acceptance:

- [x] Five fail-loud built-in stubs
- [x] Recorded never-taken rationale

Baseline: Implemented. Node builtins shim shipped.

Dependencies: PLAT-1806 (the directory rules).

Notes: Explicit paths and the DB-backed image store are what make these paths dead code under Tauri.

### PLAT-1809 sqlite-wasm shim contract

What it does: Tauri-target loader for @sqlite.org/sqlite-wasm. The package's browser build contains `new Worker(new URL(<dynamic>))` code paths (the Worker1 promiser and the OPFS async proxy) that Turbopack refuses to bundle. The app uses neither - the hub worker runs sqlite in-thread on the opfs-sahpool VFS - so instead of bundling, the untouched dist files are served as static assets (copied to public/vendor/sqlite-wasm by scripts/vendor-sqlite-wasm.mjs) and imported at runtime from VENDOR_URL '/vendor/sqlite-wasm/index.mjs'. sqlite3.wasm is located next to index.mjs via its own import.meta.url.

Repo placement: `apps/web/src/platform/shims/sqlite-wasm.ts` (22 lines).

Rules:

- Runtime import from /vendor/sqlite-wasm/index.mjs, never bundled.
- Vendored by scripts/vendor-sqlite-wasm.mjs into public/vendor.
- In-thread opfs-sahpool VFS is the used path; Worker1 and the async proxy are not.

Acceptance:

- [x] Vendored runtime loader with recorded URL
- [x] Turbopack-bundle refusal worked around, not patched

Baseline: Implemented. sqlite-wasm shim shipped.

Dependencies: PLAT-1806 (the directory rules); hub worker PLAT-1786; the vendored asset pipeline entries PLAT-998 family.

Cross-references: DISC-1095 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Serving the untouched dist keeps upgrades honest: vendor script, no forked code.

---

_Batch 164, file 3 of 3. Entries PLAT-1805 through PLAT-1809. Sources: apps/web/src/platform/update-progress.ts head, apps/web/src/platform/shims heads, 2026-11-29._
