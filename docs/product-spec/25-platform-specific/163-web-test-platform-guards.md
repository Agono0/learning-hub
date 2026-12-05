# Web test contracts: platform guards (share-channels fetch, sideload, smoke preload, sql sandbox, static export)

Grounded in `apps/web/tests/{share-channels-manifest-fetch,sideload-platform,smoke-preload,sql-sandbox,static-export-routes}.test.ts` (read this session).

### PLAT-1220 Share-channels manifest fetch contract

- **What it does:** tests/share-channels-manifest-fetch.test.ts (96 lines) pins that share-channels fetch-manifest reaches the host only through the pinned outbound transport, never the bare global fetch.
- **Repo placement:** `apps/web/tests/share-channels-manifest-fetch.test.ts` over the share-channels route, `@/server/bounded-fetch` (setPinnedFetch), and `@/server/pinned-fetch-node` (AddressRefusedError).
- **Rules:**
  - A stub stands in for the pinned fetch; the global fetch is replaced by a spy that fails the test if ever called. No network.
  - Refused addresses surface AddressRefusedError (PLAT-1030/1031).
  - Uses an isolated temp database per the handler test pattern.
- **Acceptance:**
  - [ ] The global fetch spy is never called across the suite.
- **Baseline:** [x] Implemented: `apps/web/tests/share-channels-manifest-fetch.test.ts` shipped.
- **Dependencies:** PLAT-1030, PLAT-1031.
- **Notes:** The test is the enforcement mechanism for the pinned-transport rule: any future code path that grabs global fetch turns the suite red.

### PLAT-1221 Sideload platform bridge contract

- **What it does:** tests/sideload-platform.test.ts (35 lines) pins the Android sideload bridge wrapper's web behavior: outside a Tauri shell the helpers are null/no-op and the consent result contract stays shape-stable.
- **Repo placement:** `apps/web/tests/sideload-platform.test.ts` over `src/platform/sideload` (sideloadSupported, androidDeviceInfo, installSideloadApk).
- **Rules:**
  - sideloadSupported is false outside a Tauri shell (plain web / node test env).
  - androidDeviceInfo returns null on non-Tauri hosts instead of throwing.
  - installSideloadApk keeps its consent-result shape even when unsupported.
- **Acceptance:**
  - [ ] All helpers behave as null/no-op in a non-Tauri environment.
- **Baseline:** [x] Implemented: `apps/web/tests/sideload-platform.test.ts` shipped.
- **Dependencies:** PLAT-994.
- **Notes:** The web build must never crash on a native-only bridge; the null contract lets the update service render everywhere.

### PLAT-1222 Smoke preload guard contract

- **What it does:** tests/smoke-preload.test.ts (137 lines) pins the smoke preload's argument shapes and denies: it installs net/dns/fs guards with fake objects only, and nothing can leave the machine.
- **Repo placement:** `apps/web/tests/smoke-preload.test.ts` over `tests/smoke/smoke-preload.cjs` (install, PUBLIC_LOOKING).
- **Rules:**
  - install takes an options object and returns a restore function.
  - Fake net, dns, and fs objects stand in for the real modules; no sockets or DNS are created.
  - PUBLIC_LOOKING pins the public-address classification used by the guard.
- **Acceptance:**
  - [ ] Deny paths trigger on the pinned argument shapes.
  - [ ] restore() removes the installed guards.
- **Baseline:** [x] Implemented: `apps/web/tests/smoke-preload.test.ts` shipped.
- **Dependencies:** PLAT-1030.
- **Notes:** The preload is how smoke tests prove no network egress; this suite tests the guard itself with fakes so the guard's own test cannot leak either.

### PLAT-1223 SQL sandbox contract

- **What it does:** tests/sql-sandbox.test.ts (55 lines) pins the SQLite WASM practice sandbox in the code runner: runnable-language recognition and isolated in-memory query execution.
- **Repo placement:** `apps/web/tests/sql-sandbox.test.ts` over `src/ui/exercises/code-runner` (canRunLanguage, runSqlTests).
- **Rules:**
  - canRunLanguage accepts javascript, ts, sql, and sqlite; rejects others (rust pinned false).
  - runSqlTests executes each test in an isolated :memory: database and compares 2D result rows plus columns.
  - The pinned fixture query filters unread long books.
- **Acceptance:**
  - [ ] Result comparison checks both rows and column names.
- **Baseline:** [x] Implemented: `apps/web/tests/sql-sandbox.test.ts` shipped.
- **Dependencies:** PLAT-994.
- **Notes:** Isolation per test means a earlier test's INSERT cannot leak into the next assertion.

### PLAT-1224 Static export routes guard contract

- **What it does:** tests/static-export-routes.test.ts (38 lines) pins the static-export guard: every dynamic `[param]` page under `app/` must define generateStaticParams, or use a flat route plus a query parameter.
- **Repo placement:** `apps/web/tests/static-export-routes.test.ts`, source-only scan of `apps/web/app/` (see `src/lib/use-id-param.ts`).
- **Rules:**
  - The native apps ship a static export, which cannot pre-render route segments whose values only exist at runtime.
  - The test walks the app directory and fails on any dynamic segment lacking generateStaticParams.
  - It reads source only and changes nothing.
- **Acceptance:**
  - [ ] No dynamic `[param]` page without generateStaticParams exists under app/.
- **Baseline:** [x] Implemented: `apps/web/tests/static-export-routes.test.ts` shipped.
- **Dependencies:** PLAT-987.
- **Notes:** The flat-route-plus-query-param escape hatch (use-id-param.ts) keeps shareable URLs working when static params cannot be enumerated.
