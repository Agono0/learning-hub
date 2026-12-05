# Tracked titles, Tauri shims, the hub protocol and the worker DB recipe

Grounded in `apps/web/src/lib/use-tracked-title.ts`, `apps/web/src/platform/shims/{better-sqlite3,node-builtins,sqlite-wasm}.ts`, and `apps/web/src/hub/{protocol,worker}.ts` (headers and bodies read this session).

### PLAT-996 Tracked window title hook

- **What it does:** lib/use-tracked-title.ts renders the SP tracked window title as a hook: the tab shows live tracking context and always returns to the app default when the page unmounts.
- **Repo placement:** `apps/web/src/lib/use-tracked-title.ts`.
- **Rules:**
  - All logic and formatting live in core's unit-tested `trackedTitle`; the hook is a thin effect wrapper with no formatting of its own.
  - With a current task set, the tab shows the compact form "12m · Task title"; idle days show "Today 1h 5m"; an empty day restores the app default.
  - The title write is effect-only, never at render: SSR renders no DOM side effects.
  - The app default is restored on unmount, so leaving a page never leaves a stale task in the browser chrome.
  - Inputs are injected; the day defaults to the client clock read inside the effect, which is the one legitimate place to read it (never during render, where server and client clocks would diverge).
- **Acceptance:**
  - [ ] With a task tracking, the tab title matches core's `trackedTitle` output for the same inputs.
  - [ ] Navigating away restores the default title.
  - [ ] SSR HTML contains no tracked-title side effect.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-tracked-title.ts` shipped.
- **Dependencies:** DISC-448 (the time logs feeding the totals), PLAT-987 (effect discipline).
- **Notes:** The injected-clock rule exists because a render-time clock read is a hydration mismatch waiting to happen.

### PLAT-997 Tauri-target native-module shims

- **What it does:** platform/shims/better-sqlite3.ts and node-builtins.ts are stand-ins that let Tauri-target bundles resolve imports whose code paths are never taken in the webview, failing loudly if they ever are.
- **Repo placement:** `apps/web/src/platform/shims/better-sqlite3.ts` and `platform/shims/node-builtins.ts`.
- **Rules:**
  - `drizzle-orm/better-sqlite3` imports the native addon at module top-level; the hub worker never takes that path (it hands drizzle the sqlite-wasm shim), so the import only has to resolve, and constructing the stand-in class throws.
  - Node built-ins (`node:fs`, `node:path`, `node:module`, `node:url`, `node:fs/promises`) are imported by shared packages for Node-only code paths (db path resolution, fs image store, filesystem plugin scanning); under Tauri those paths are never taken because the worker passes explicit paths and drivers and uses the DB-backed image store.
  - Anything that does reach a shim throws immediately with a clear message; silent misbehavior is worse than a loud failure.
  - The aliases apply for `LEARNING_HUB_TARGET=tauri` only (next.config.ts); the web and Node builds use the real modules.
- **Acceptance:**
  - [ ] The Tauri bundle builds with no native addon and no node: built-ins.
  - [ ] Calling any shimmed function in the webview throws the "not available in the Tauri webview" error.
  - [ ] Non-Tauri builds are unaffected by the aliases.
- **Baseline:** [x] Implemented: `apps/web/src/platform/shims/{better-sqlite3,node-builtins}.ts` shipped.
- **Dependencies:** PLAT-930, PLAT-999.
- **Notes:** The shim set doubles as documentation of exactly which Node paths the Tauri target must never take.

### PLAT-998 sqlite-wasm vendored asset pipeline

- **What it does:** platform/shims/sqlite-wasm.ts loads the sqlite-wasm package from vendored static assets at runtime; PLAT-933 covers the build-alias side, this entry covers the asset pipeline itself.
- **Repo placement:** `apps/web/src/platform/shims/sqlite-wasm.ts`.
- **Rules:**
  - The package's browser build contains `new Worker(new URL(<dynamic>))` paths (the Worker1 promiser and the OPFS async proxy); the hub worker uses neither, running sqlite in-thread on the opfs-sahpool VFS.
  - Instead of bundling, the untouched dist files serve as static assets, copied to `public/vendor/sqlite-wasm` by scripts/vendor-sqlite-wasm.mjs, and imported at runtime from `/vendor/sqlite-wasm/index.mjs`.
  - `sqlite3.wasm` is located next to index.mjs via its own `import.meta.url`; no hardcoded wasm path.
  - The alias applies for `LEARNING_HUB_TARGET=tauri` only.
  - The vendored files are byte-untouched; patching them would create an unmaintainable fork.
- **Acceptance:**
  - [ ] The Tauri build contains no attempt to bundle the package's worker paths.
  - [ ] The vendored module initializes sqlite in the webview.
  - [ ] Upgrading the package is a re-run of the vendor script with no manual edits.
- **Baseline:** [x] Implemented: `apps/web/src/platform/shims/sqlite-wasm.ts` shipped.
- **Dependencies:** PLAT-997, PLAT-999.
- **Notes:** Vendoring is the documented workaround; if Turbopack ever handles the dynamic worker URL, this shim can retire.

### PLAT-999 Hub protocol message catalog

- **What it does:** hub/protocol.ts defines the complete message contract between the main thread and the hub worker: initialization, request/response, network streaming, and disposal.
- **Repo placement:** `apps/web/src/hub/protocol.ts`.
- **Rules:**
  - Main-to-worker messages: `HubInitMessage`, `HubRequestMessage`, `HubDisposeMessage`, and the network channel (`HubNetRequestMessage`, `HubNetAbortMessage`, and the worker's head/chunk/end/error replies).
  - Worker-to-main messages: `HubReadyMessage` or `HubReadyErrorMessage` after init, `HubResponseMessage` with a JSON or bytes body, the stream triple (`HubStreamOpenMessage`, `HubStreamChunkMessage`, `HubStreamEndMessage`), and `HubErrorMessage`.
  - Request bodies are `HubJsonBody` or `HubFormBody`; form bodies rebuild as FormData with real File objects on the worker side, and GET/HEAD carry no body.
  - Responses serialize JSON/text as `{kind:'json',text}` and everything else as `{kind:'bytes',bytes}`; ArrayBuffers are transferred, not cloned, via `takeTransferables`.
  - `takeTransferables(message)` lists exactly the buffers to transfer, so large payloads move between threads without copying.
- **Acceptance:**
  - [ ] Every message type has a matching handler on the receiving side (no dead variants).
  - [ ] A binary response arrives as transferred bytes, not a structured clone.
  - [ ] A form POST rebuilds File objects worker-side.
- **Baseline:** [x] Implemented: `apps/web/src/hub/protocol.ts` shipped.
- **Dependencies:** PLAT-941 (the transport speaking this protocol).
- **Notes:** The protocol is the stability boundary: worker internals may change freely while these message shapes hold.

### PLAT-1000 Hub worker DB recipe

- **What it does:** hub/worker.ts runs the whole backend inside a dedicated webview worker: sqlite-wasm persisted to OPFS, the runtime-neutral handlers, and the protocol contract, with a documented recipe for installing the opfs-sahpool VFS that initDb cannot express.
- **Repo placement:** `apps/web/src/hub/worker.ts`.
- **Rules:**
  - The DB recipe exists because `initDb` cannot opt into a VFS: the driver's `SqliteWasmOpenOptions.vfs` exists, but `DbInitOptions` never forwards it, and opfs-sahpool must additionally be installed first (it locks the pool's SyncAccessHandles at install time, so sqlite-wasm does not auto-register it).
  - The worker wires it manually: `initSqliteWasm()`, then `installOpfsSAHPoolVfs({ name: 'opfs-sahpool' })` and registers the pool as the DEFAULT VFS, which is exactly what initDb's `vfs ?? null` resolves to; then `initDb({ driver: 'sqlite-wasm', path })` brings the database up to schema.ts and wires drizzle.
  - Everything written through opfs-sahpool persists immediately (crash-safe); `dispose`, sent on pagehide, additionally closes the handle cleanly, releasing the pool's SyncAccessHandles before unload.
  - The request pipeline turns a protocol message into `new Request('http://hub.local' + path)`, matches the registry, runs the handler, and serializes per PLAT-999.
  - The worker is spawned only through `new Worker(new URL('./worker.ts', import.meta.url))` from lib/transport.ts; no second spawn path.
- **Acceptance:**
  - [ ] A fresh webview opens the database through the opfs-sahpool VFS with the schema fully applied.
  - [ ] Writes survive a webview crash without an explicit dispose.
  - [ ] Pagehide disposal releases the pool handles (no OPFS lock leak across reloads).
- **Baseline:** [x] Implemented: `apps/web/src/hub/worker.ts` shipped.
- **Dependencies:** PLAT-998, PLAT-999, PLAT-941, DISC-374.
- **Notes:** The recipe comment is the authority on why the wiring looks manual; do not "simplify" it into initDb without forwarding VFS support first.
