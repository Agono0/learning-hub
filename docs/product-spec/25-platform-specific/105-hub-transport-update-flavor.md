# Hub transport, worker protocol, and update flavor contracts

**Status:** reachable - `apps/web/src/hub/protocol.ts` exists and the import graph reaches it; `apps/web/tests/transport-coalescing.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/transport.ts`, `apps/web/src/lib/updates.ts`, `apps/web/src/hub/protocol.ts`, and `apps/web/src/hub/worker.ts` (read this session).

### PLAT-946 Network seam transport contract

- **What it does:** transport.ts is the only network seam for UI code: every page and component talks to the backend through `apiGet`/`apiSend`/`apiUpload`/`apiStream`/`apiDownload` (or `hubFetch` for odd call sites), and the same call works over HTTP in a browser and over worker RPC in the Tauri webview.
- **Repo placement:** `apps/web/src/lib/transport.ts`.
- **Rules:**
  - UI code never calls `fetch` directly; every request funnels through the seam so the transport can switch underneath it.
  - Two transports, one contract: browsers use plain fetch against relative /api paths served by the Next.js route shims; Tauri runtimes use the hub protocol against the in-webview worker hosting sqlite-wasm plus the same handlers.
  - Both transports normalize into the shared `HubTunnelResponse` shape (status, headers, bodyText or bodyBytes) and the shared assertions (`expectJson`, `throwForStatus`), so a non-2xx throws the same `HubApiError`, built from the server's error envelope, in both modes.
  - `isTauri` detects the webview by the presence of `__TAURI_INTERNALS__`; `usesHubWorker` is true for any Tauri runtime or any build of the static-export target, which ships no API routes and can therefore also run in a plain Chromium for testing.
  - The worker's database path is the fixed OPFS-scoped virtual path `/learning-hub.db`; host filesystem paths never cross into the worker.
  - Binary payloads cross as transferables (ArrayBuffers moved, not cloned), and JSON/form bodies are pre-serialized so handlers receive byte-identical Requests on both transports.
- **Acceptance:**
  - [ ] A repository scan of UI code finds no direct `fetch(` outside the seam and its helpers.
  - [ ] The same component loads its data in `next dev` and in the Tauri webview with no code change.
  - [ ] A 404 from either transport throws `HubApiError` with identical status and message.
  - [ ] The static export opened in plain Chromium still serves data through the worker.
- **Baseline:** [x] Implemented: `apps/web/src/lib/transport.ts` shipped.
- **Dependencies:** PLAT-930 (build targets), PLAT-947, PLAT-948.
- **Notes:** `HubApiError.detail` carries the server's structured detail when present; error UIs read it instead of parsing message text.

### PLAT-947 Hub worker protocol message contract

- **What it does:** hub/protocol.ts defines the message contract between the UI main thread and the in-webview worker that hosts the whole backend, covering bootstrap, request/response, streaming, and disposal.
- **Repo placement:** `apps/web/src/hub/protocol.ts`.
- **Rules:**
  - Every message is structured-cloneable; binary payloads ride as ArrayBuffer and are listed by `takeTransferables` so postMessage transfers them zero-copy instead of cloning.
  - A request/response pair shares one numeric id; streaming responses reuse the same id as `stream-open`, zero or more `stream-chunk`, and `stream-end` (or a lone error), and the worker never multiplexes two streams onto one id.
  - Ids come from a monotonic counter on the main thread; the worker never invents ids.
  - Bodies are pre-serialized before crossing: JSON as its exact text with stable key order (`serializeJsonBody`), forms as flat fields plus explicit file entries, so the worker rebuilds a Request whose bytes are identical to a browser fetch.
  - The init message carries the worker-side dbPath (a virtual, origin-scoped OPFS path; host paths are ignored because a webview cannot touch the Rust filesystem), an optional VFS name, an optional template database image for first-run seeding, and the `nativeNet` flag.
  - `nativeNet` routes the worker's outbound traffic (AI providers) through the main thread's tauri-plugin-http instead of the worker's CORS-bound fetch; plain browsers omit it.
  - The dispose message (pagehide or explicit flush) persists and closes the database; after dispose the worker only answers a fresh init.
- **Acceptance:**
  - [ ] Two concurrent streaming responses keep their chunks correctly separated by id.
  - [ ] A JSON body with unstable key order arrives at the handler byte-identical to the serialized text.
  - [ ] Init with a template image seeds a first-run database; init against an existing database ignores the image.
  - [ ] After dispose, a request message receives an error, not a hang.
- **Baseline:** [x] Implemented: `apps/web/src/hub/protocol.ts` shipped.
- **Dependencies:** PLAT-946, PLAT-948.
- **Notes:** The no-multiplexing rule is what lets the main thread correlate chunks without a second counter; keep it when adding message types.

### PLAT-948 Hub worker database bootstrap and request pipeline

- **What it does:** hub/worker.ts runs the entire backend inside a dedicated webview worker: it installs the OPFS SAH pool VFS, opens the database through it, brings the schema up to date, and serves protocol requests through the shared handler registry.
- **Repo placement:** `apps/web/src/hub/worker.ts`.
- **Rules:**
  - The worker does the VFS wiring itself because `initDb` cannot forward a VFS option: it calls `initSqliteWasm()`, then `installOpfsSAHPoolVfs({ name: 'opfs-sahpool' })`, then registers the pool as the default VFS, which is exactly what initDb's fallback resolves to.
  - The pool VFS must be installed before opening because it locks the pool's SyncAccessHandles at install time; sqlite-wasm does not auto-register it.
  - `initDb({ driver: 'sqlite-wasm', path })` then brings the database up to schema.ts: runtime DDL for missing tables, versioned migrations, indexes, and views, then drizzle wiring.
  - Everything written through opfs-sahpool persists immediately (crash-safe); dispose additionally closes the handle cleanly, releasing the pool's SyncAccessHandles before unload.
  - Requests become `new Request('http://hub.local' + path)` with form bodies rebuilt as FormData with File objects; GET and HEAD carry no body.
  - Responses serialize as JSON/text with a text body, or as bytes for anything else (ArrayBuffers transferred, not cloned); text/plain streams without content-disposition (the AI chat) are piped as stream messages instead of being buffered.
  - The worker is spawned from the main thread via `new Worker(new URL('./worker.ts', import.meta.url))`; no other spawn path is supported.
- **Acceptance:**
  - [ ] A fresh webview boot yields a database at full schema with no drizzle-kit involvement.
  - [ ] Writes survive an immediate kill -9 of the webview process (OPFS persistence), verified by reopening.
  - [ ] An AI chat response streams chunk by chunk rather than arriving as one buffered blob.
  - [ ] A file upload arrives at the handler as a real File in FormData.
- **Baseline:** [x] Implemented: `apps/web/src/hub/worker.ts` shipped.
- **Dependencies:** PLAT-933 (the vendored wasm loader), PLAT-947; DISC-368, DISC-370.
- **Notes:** The header documents the DbInitOptions vfs-forwarding gap; if packages/db later forwards vfs, simplify this wiring deliberately and update this entry.

### PLAT-949 Update build flavor resolution

- **What it does:** lib/updates.ts resolves the build's update flavor once at import time and exposes the constants every update surface checks, encoding the rule that a Play Store build can never self-update.
- **Repo placement:** `apps/web/src/lib/updates.ts` (contract shapes in `@learning-hub/core/update`; ops in docs/updates.md).
- **Rules:**
  - The flavor comes from `LH_UPDATE_CHANNEL`, baked at build time through the next.config `env` map into every bundle; it is never fetched at runtime, so a Play build can never grow a network path to the updater by accident.
  - Recognized values are `play` (store build, self-update off) and the release channels `nightly`, `beta`, `stable` (self-update on); matching is case-insensitive and whitespace-trimmed.
  - Anything else, including empty or unset, falls back to `nightly` with self-update enabled: the sideload/dev default.
  - The module evaluates the value exactly once at import time and exposes `UPDATE_BUILD_FLAVOR` and `SELF_UPDATE_ENABLED`; Settings > Updates and the update banner must check `SELF_UPDATE_ENABLED` before offering any update action.
  - The module is runtime-neutral: no Node built-ins; `process.env` references are replaced at build time, the same pattern as transport.ts.
  - Core owns only the data shapes (`UpdateChannel`, settings schema); the flavor is an app build artifact and must not move into core.
- **Acceptance:**
  - [ ] A build with `LH_UPDATE_CHANNEL=play` exposes `SELF_UPDATE_ENABLED === false` and shows no update action anywhere.
  - [ ] A build with the variable unset reports the nightly flavor with self-update enabled.
  - [ ] `PLAY` (with spaces and capitals) resolves to the play flavor.
  - [ ] No code path performs a network fetch to decide the flavor.
- **Baseline:** [x] Implemented: `apps/web/src/lib/updates.ts` shipped.
- **Dependencies:** PLAT-930 (the env map doing the baking), PLAT-941 (the native engine the gate protects).
- **Notes:** The store-policy reasoning (Play forbids self-updating) is recorded in docs/updates.md; this entry exists so the gate's why survives refactors.
