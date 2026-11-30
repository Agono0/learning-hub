# Tauri-target build aliases and browser shims

Grounded in `apps/web/next.config.ts` and `apps/web/src/platform/shims/*.ts` (read this session).

### PLAT-930 Two-target build selection

- **What it does:** One Next.js app builds two targets from the same source, selected by the `LEARNING_HUB_TARGET` environment variable. The default `web` target runs the Node server where `app/api/**` route shims serve the shared handlers on better-sqlite3. The `tauri` target produces a static export bundled into the Tauri shell for Windows and Android, where the in-webview hub worker serves the same handlers on sqlite-wasm through `src/lib/transport.ts`.
- **Repo placement:** `apps/web/next.config.ts` (`isTauri` flag, target-dependent config spreads).
- **Rules:**
  - The web target is the default: any value of `LEARNING_HUB_TARGET` other than the exact string `tauri` (including unset) builds the Node server target.
  - The Tauri target sets `output: 'export'`, `distDir: '.next-tauri'`, `trailingSlash: true`, and `images: { unoptimized: true }`; none of these may leak into the web build.
  - The Tauri target restricts `pageExtensions` to `['tsx']`, which drops the `.ts` API route shims from the static export; pages must never depend on a route shim existing in the Tauri bundle.
  - The build publishes `NEXT_PUBLIC_LEARNING_HUB_TARGET` (`'tauri'` or `'web'`) through `env` so client code can branch on the target at runtime.
  - The Tauri export uses a deterministic build ID: Next's default random build ID is embedded in every prerendered HTML page and RSC payload, so a random ID would re-hash the whole HTML surface on a zero-code-change nightly and defeat the OTA diff.
  - The Node web target (and only it) attaches the security header set and a `no-store` Cache-Control header on `/api/:path*` responses, since a static export has no server to send headers.
- **Acceptance:**
  - [ ] `LEARNING_HUB_TARGET=tauri next build` emits a static export under `.next-tauri` with no `route.ts` artifacts.
  - [ ] A plain `next build` produces the Node server target with no `.next-tauri` directory.
  - [ ] Two consecutive Tauri exports of unchanged source produce byte-identical HTML for the same route.
  - [ ] Web-target API responses carry `Cache-Control: no-store`; Tauri export carries no response headers at all.
- **Baseline:** [x] Implemented: both target branches shipped in `apps/web/next.config.ts`.
- **Dependencies:** PLAT-130; DISC-370 (the worker-side driver the Tauri target loads).
- **Notes:** The deterministic build ID exists specifically to keep docs-only nightlies from re-hashing every page.

### PLAT-931 Browser alias contract for Node-only imports

- **What it does:** The hub worker is part of the client bundle in both build targets, and its import graph reaches Node-only branches (db path resolution, fs image store, filesystem plugin scanning) that never execute in the browser but must still resolve at bundle time. `next.config.ts` maps five Node built-ins plus two packages to browser shims under `src/platform/shims/` via Turbopack `resolveAlias`.
- **Repo placement:** `apps/web/next.config.ts` (`NODE_BUILTINS`, `browserAliases`, `turbopack.resolveAlias`); `apps/web/src/platform/shims/node-builtins.ts`.
- **Rules:**
  - The aliased built-ins are exactly `node:fs`, `node:fs/promises`, `node:path`, `node:module`, and `node:url`; adding a Node-only import to shared code requires adding its module to this list or the Tauri build breaks at bundle time.
  - Aliases apply to both targets, not just Tauri, because the worker is bundled into the web client too (transport.ts constructs it lazily, but Turbopack still bundles it).
  - Shim behavior must fail loudly, never silently misbehave: `fs.existsSync` returns `false`, and `fs.mkdirSync`, `readFileSync`, `readdirSync`, `statSync`, `fs/promises` `mkdir`, `writeFile`, `readFile`, and `module.createRequire` all throw an error naming the unavailable function.
  - `node:path` helpers are safe to implement and are implemented purely in the shim: `sep` is `'/'`, `join`/`resolve` join with slashes and collapse duplicates, `dirname`, `basename`, and `extname` are string operations.
  - `node:url` is implemented as `pathToFileURL` prefixing `file://` and `fileURLToPath` returning the URL pathname.
  - Code that does reach a throwing shim has hit a real bug (a Node-only path executing in the webview); the thrown function name is the diagnostic and must stay in the message.
- **Acceptance:**
  - [ ] Calling `readFileSync` from the shim in a Tauri build throws an error whose message names `fs.readFileSync`.
  - [ ] `existsSync` from the shim returns `false` without throwing.
  - [ ] `join('a', '', 'b')` from the shim returns `'a/b'`.
  - [ ] Removing one module from `NODE_BUILTINS` while shared code still imports it fails the Tauri build at bundle time, not at runtime.
- **Baseline:** [x] Implemented: alias map in `apps/web/next.config.ts`, shim surface in `apps/web/src/platform/shims/node-builtins.ts`.
- **Dependencies:** PLAT-930.
- **Notes:** The shim default-exports the full surface so namespace imports also resolve.

### PLAT-932 better-sqlite3 Tauri stand-in

- **What it does:** `drizzle-orm/better-sqlite3` imports the native addon at module top level to support constructing a database from a path string. The hub worker never takes that path (it hands drizzle the sqlite-wasm driver), so under Tauri the import only has to resolve; the alias maps the package to a stand-in class whose constructor throws.
- **Repo placement:** `apps/web/src/platform/shims/better-sqlite3.ts`; alias in `apps/web/next.config.ts`; the real package stays in `serverExternalPackages` for the Node target.
- **Rules:**
  - The stand-in is a default-exported class; constructing it throws an error directing the caller to the sqlite-wasm driver.
  - The stand-in only needs to satisfy the module-top-level import; any code path that actually constructs it is a wiring bug, not a supported mode.
  - `better-sqlite3` must remain listed in `serverExternalPackages` so the Node target keeps using the real native addon instead of bundling it.
  - The alias is keyed on the exact package name `better-sqlite3`; subpath imports of the native binding are not aliased and must never appear in shared code.
  - Web-target server code paths (API route shims, scripts) continue to use the real addon; the alias only rewrites browser bundles.
- **Acceptance:**
  - [ ] The Tauri bundle contains no native binding binary or node-gyp artifacts for better-sqlite3.
  - [ ] Constructing the stand-in in a Tauri build throws, and the error text points at the sqlite-wasm driver.
  - [ ] The Node web target still opens databases through the real addon (a server-side smoke test passes).
- **Baseline:** [x] Implemented: `apps/web/src/platform/shims/better-sqlite3.ts` shipped and aliased.
- **Dependencies:** PLAT-930, PLAT-931; DISC-366 (the shim's graduation criteria for the driver that replaces this path).
- **Notes:** The comment on the stand-in documents why the import must resolve even though it never runs: drizzle imports the addon unconditionally at module scope.

### PLAT-933 Vendored sqlite-wasm loader

- **What it does:** The browser build of `@sqlite.org/sqlite-wasm` contains dynamic Worker construction code paths (the Worker1 promiser and the OPFS async proxy) that Turbopack refuses to bundle. The hub worker uses neither, running sqlite in-thread on the opfs-sahpool VFS, so the alias maps the package to a loader that imports the untouched dist files served as static assets at runtime.
- **Repo placement:** `apps/web/src/platform/shims/sqlite-wasm.ts`; vendoring script `scripts/vendor-sqlite-wasm.mjs` (repo root) copies the dist files to `public/vendor/sqlite-wasm`.
- **Rules:**
  - The loader imports from the fixed URL `/vendor/sqlite-wasm/index.mjs`, resolved against `self.location.origin`, with both `turbopackIgnore` and `webpackIgnore` comments so neither bundler tries to analyze the dynamic import.
  - `sqlite3.wasm` is located next to `index.mjs` via its own `import.meta.url`; the vendored directory must keep the dist layout intact, with no renaming or pruning of files.
  - The vendoring script runs as part of the build preparation; a missing `public/vendor/sqlite-wasm` directory must fail loudly at runtime import, not silently degrade.
  - The loader's default export is an async function matching the upstream `sqlite3InitModule` signature, forwarding its arguments, so call sites are indistinguishable from the real package.
  - The in-thread opfs-sahpool choice is deliberate: any future switch to the Worker1 promiser or OPFS async proxy invalidates this loader and requires a bundling story for those code paths.
- **Acceptance:**
  - [ ] `scripts/vendor-sqlite-wasm.mjs` populates `public/vendor/sqlite-wasm` with the package's dist files unchanged.
  - [ ] A Tauri build with the vendored directory deleted fails on worker startup with an import error, not a blank screen.
  - [ ] The hub worker initializes sqlite in-thread under Tauri with no Worker construction for the database.
  - [ ] The dynamic import carries both bundler-ignore comments (grep-verified).
- **Baseline:** [x] Implemented: loader in `apps/web/src/platform/shims/sqlite-wasm.ts`, vendoring script at `scripts/vendor-sqlite-wasm.mjs`.
- **Dependencies:** PLAT-930, PLAT-931; DISC-363 (the wasm driver surface this loader feeds).
- **Notes:** The loader exists because bundling the package was tried and Turbopack rejected the Worker code paths; do not "fix" it by removing the ignore comments.
