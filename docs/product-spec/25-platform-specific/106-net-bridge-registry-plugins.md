# Network bridge, handler registry, and plugin bootstrap contracts

**Status:** reachable - `apps/web/src/hub/handlers-registry.ts` exists and the import graph reaches it; `apps/web/tests/net-bridge.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/hub/net-bridge.ts`, `apps/web/src/lib/net-host.ts`, `apps/web/src/hub/handlers-registry.ts`, and `apps/web/src/lib/plugins.ts` (read this session).

### PLAT-950 Worker-side bridged fetch contract

- **What it does:** `createBridgedFetch` gives the hub worker a spec-shaped `fetch` that forwards each request to the main thread and rebuilds a streaming Response from net frames, so AI SDK streaming works unchanged while the actual HTTP runs natively, free of webview CORS.
- **Repo placement:** `apps/web/src/hub/net-bridge.ts`.
- **Rules:**
  - The returned object is a real `typeof fetch`: callers (AI adapters) cannot tell it apart from native fetch, and no call site may special-case it.
  - GET and HEAD requests never carry a body across the bridge; other methods cross as an ArrayBuffer of the exact request bytes.
  - Responses arrive as `net-head` (status, statusText, headers) followed by `net-chunk` frames and a `net-end`; the worker rebuilds a streaming `Response` so chat tokens render as they arrive.
  - AbortSignal is honored in both directions: an aborted signal before start rejects immediately, an abort mid-flight posts `net-abort` and either rejects the promise or errors the stream controller depending on settlement state.
  - In-flight requests are tracked in an id-keyed map with a `settled` flag; every terminal path (resolve, reject, abort) deletes its entry, so the map cannot leak.
  - The bridge is the only outbound network path for worker code when `nativeNet` is set; the worker's own CORS-bound fetch is not a fallback for AI traffic in Tauri.
- **Acceptance:**
  - [ ] An AI chat request streams chunks to the caller before the full body has arrived.
  - [ ] Aborting a chat mid-stream sends exactly one `net-abort` and frees the map entry.
  - [ ] A GET with an accidental body field crosses the bridge bodyless.
  - [ ] After 100 completed requests the in-flight map is empty.
- **Baseline:** [x] Implemented: `apps/web/src/hub/net-bridge.ts` shipped.
- **Dependencies:** PLAT-947 (the net message frames), PLAT-953.
- **Notes:** The `settled` flag exists because abort-after-head must error the stream, not reject an already-resolved promise; keep that two-phase logic intact.

### PLAT-951 Static handler registry contract

- **What it does:** handlers-registry.ts statically imports every runtime-neutral API handler so the hub worker bundle is fully self-contained: no filesystem route discovery and no Next.js runtime inside the worker.
- **Repo placement:** `apps/web/src/hub/handlers-registry.ts`; handlers live under `apps/web/src/server/handlers/**`.
- **Rules:**
  - Every handler module is imported eagerly; the registry is a static import list, and adding a dynamic import here defeats the self-contained bundle.
  - The registry tree mirrors `app/api/**` one-to-one: each handler exports `withRoute`-wrapped Request-to-Response functions, and the route shims in app/api are thin re-exports of the same modules.
  - `[id]` directories become single-segment parameters, at most 2 dynamic segments deep (for example /api/cards/:id); deeper dynamism is a design change, not a registry tweak.
  - Matching prefers literal segments over dynamic ones, so /api/ai/feynman/grade never collides with a dynamic peer.
  - The vitest suite walks the app/api route tree and asserts every exported method exists in the registry: a new API route added without registry coverage fails tests, not production.
  - The registry maps to handler modules, never to business logic; cross-cutting concerns stay in `withRoute`.
- **Acceptance:**
  - [ ] Adding a route.ts without a registry entry fails the registry test suite.
  - [ ] A literal route and a sibling `[id]` route both resolve to their own handlers.
  - [ ] The worker bundle builds with no Next.js server imports.
  - [ ] Every handler responds to a plain `Request` with a `Response` (no Next types) in the worker.
- **Baseline:** [x] Implemented: `apps/web/src/hub/handlers-registry.ts` shipped with the walking test.
- **Dependencies:** PLAT-948 (the worker hosting this registry), PLAT-930.
- **Notes:** The one-to-one mirror is what makes the two build targets serve identical APIs; keep the tree in sync when moving routes.

### PLAT-952 Plugin bootstrap contract

- **What it does:** lib/plugins.ts loads the server's plugins exactly once per process before any event can fire, surviving dev hot-reloads and degrading gracefully per plugin.
- **Repo placement:** `apps/web/src/lib/plugins.ts` (server-only).
- **Rules:**
  - API routes call `ensurePluginsLoaded()` once before their first event emission; plugins under `plugins/` must be registered before any event can fire.
  - The load promise is cached on `globalThis` so dev hot-reloads do not re-run setup, the same pattern as lib/db.ts.
  - `loadPlugins` dedupes by plugin name, so a re-run is a no-op, not a double registration.
  - Plugin loading is per-plugin graceful inside core; the bootstrap catches only a failure of the loop itself, logs it, and clears the cached promise so the next request retries instead of wedging the process.
  - The plugin directory is cwd-relative `plugins/`; deployment layouts must keep that relative position or set the working directory accordingly.
  - This bootstrap is server-only; the hub worker uses its own plugin path (`ensurePluginsLoaded` imported in the worker) and browser bundles never load plugins.
- **Acceptance:**
  - [ ] Two concurrent first requests register plugins exactly once.
  - [ ] A hot-reload in dev does not double-register any plugin.
  - [ ] One broken plugin does not prevent the rest from loading.
  - [ ] A loop-level failure retries on the next request rather than failing forever.
- **Baseline:** [x] Implemented: `apps/web/src/lib/plugins.ts` shipped.
- **Dependencies:** PLAT-948; DISC-370.
- **Notes:** The globalThis cache key `__learningHubPlugins` is process-global by design; tests that need isolation must reset it explicitly.

### PLAT-953 Main-thread network host contract

- **What it does:** lib/net-host.ts is the main-thread executor for the worker's net-request messages: it runs them through the native HTTP client and streams responses back as net frames, existing only inside Tauri.
- **Repo placement:** `apps/web/src/lib/net-host.ts`.
- **Rules:**
  - The native client is `@tauri-apps/plugin-http` (Rust reqwest, no webview CORS), imported dynamically so browser bundles never load the plugin module.
  - Each net-request gets its own AbortController keyed by message id; `net-abort` from the worker aborts exactly that request.
  - Responses stream back as `net-head` (status, statusText, flattened headers), then `net-chunk` frames whose ArrayBuffers are transferred, not cloned, then `net-end`.
  - A failure posts `net-error` with the message text, except when the request was aborted: aborted requests post nothing, because the worker already rejected its side.
  - The controllers map deletes its entry in a finally block, so completed, failed, and aborted requests all release it.
  - The handler returns whether a message was a net message, letting the transport dispatch non-net messages elsewhere without inspecting types twice.
- **Acceptance:**
  - [ ] In a browser build, the bundle contains no tauri-plugin-http import.
  - [ ] An abort before the response head produces no net frames at all.
  - [ ] Response chunks arrive as zero-copy transfers (verified by transfer list inspection in tests).
  - [ ] A network failure surfaces as one `net-error` with the underlying message.
- **Baseline:** [x] Implemented: `apps/web/src/lib/net-host.ts` shipped.
- **Dependencies:** PLAT-950, PLAT-947; PLAT-923 (the webview HTTP permission this native path complements).
- **Notes:** The silent-on-abort rule prevents double error reporting; if a debugging need arises, log locally rather than posting another frame.
