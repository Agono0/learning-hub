# Native apps (Windows + Android) — Tauri 2

One codebase, three runtimes. `apps/web` is the **only** place UI and backend
logic live; the browser, the Windows app and the Android app all run it
unchanged. A change to any page or handler ships to every platform on the next
build — there is no per-platform code to keep in sync.

## How it fits together

```
apps/web (Next.js)
├── app/**/page.tsx          UI — identical on every platform
├── app/api/**/route.ts      thin shims → src/server/handlers   (web target only)
├── src/server/handlers/**   the backend: pure Request → Response functions
├── src/lib/transport.ts     THE network seam: apiGet/apiSend/apiUpload/apiStream/apiDownload
└── src/hub/                 in-webview backend for the native apps
    ├── worker.ts            Web Worker: sqlite-wasm (OPFS) + the same handlers
    ├── handlers-registry.ts static route table (test-enforced to match app/api)
    ├── protocol.ts          main ⇄ worker message contract
    └── net-bridge.ts        worker fetch → main thread → native HTTP (AI providers)

apps/native/src-tauri        thin Rust shell: dialogs, file writes, HTTP,
                             notifications, haptics, window state — no app logic
```

| Target          | Build                                  | `/api` served by              | Database                               |
| --------------- | -------------------------------------- | ----------------------------- | -------------------------------------- |
| `web` (default) | `next dev` / `next build`              | Next.js route shims (Node)    | better-sqlite3, `data/learning-hub.db` |
| `tauri`         | static export → `apps/web/.next-tauri` | hub worker inside the webview | sqlite-wasm on OPFS (`opfs-sahpool`)   |

The target is chosen by `LEARNING_HUB_TARGET=tauri` (set by the scripts
below). In that mode `next.config.ts` drops the `.ts` route shims from the
build and aliases Node-only modules (`better-sqlite3`, `node:fs`, …) to
`src/platform/shims/*` — they are imported by shared packages for their Node
code paths but never executed in the webview.

### Why AI calls go through the main thread

Provider APIs block browser CORS. Under Tauri, `@learning-hub/ai-adapters`
routes every request through `networkFetch`, which the worker points at
`net-bridge.ts`; the main thread executes it with `tauri-plugin-http` (Rust
reqwest) and streams the body back, so chat streaming still works. Tauri IPC is
not reachable from Web Workers, hence the hop.

## Commands

| Task                                   | Command                                         |
| -------------------------------------- | ----------------------------------------------- |
| Windows app, hot reload                | `npm run app:dev`                               |
| Windows installer (NSIS)               | `npm run app:build`                             |
| Android on device/emulator, hot reload | `npm run android:dev`                           |
| Android APK                            | `npm run android:build`                         |
| Build the native web bundle only       | `npm run web:tauri`                             |
| Run that exact bundle in Chrome/Edge   | `npm run preview:tauri` → http://localhost:4173 |

`scripts/tauri-android.mjs` prepares the Android environment automatically:
newest NDK under `ANDROID_HOME`, and a JDK Gradle can run on (Android Studio's
bundled JBR, or `ANDROID_JAVA_HOME`). Very new JDKs (27+) fail inside Gradle
with _Unsupported class file major version_.

## Build order

Two generated assets have to exist before `next build` runs in Tauri mode, and the order matters:
vendor sqlite-wasm, bundle the hub worker, then build. `npm run web:tauri`
(`scripts/tauri-web.mjs`) runs all three in that order, and it is the Tauri `beforeBuildCommand`
and `beforeDevCommand`, so a build started through the app commands is already correct. This is the
same order written down for a build driven by hand:

1. **Vendor sqlite-wasm** - `node scripts/vendor-sqlite-wasm.mjs`
   Copies `@sqlite.org/sqlite-wasm`'s `index.mjs`, `sqlite3.wasm` and `sqlite3-opfs-async-proxy.js`
   into `apps/web/public/vendor/sqlite-wasm`. The Tauri build aliases the package to
   `apps/web/src/platform/shims/sqlite-wasm.ts`, which imports `/vendor/sqlite-wasm/index.mjs` at
   runtime instead of bundling it, because the package's browser build contains
   `new Worker(new URL(...))` paths Turbopack refuses. Skipping this step does not fail the build;
   it fails at runtime. The hub worker cannot boot, the console says
   `Failed to fetch dynamically imported module: /vendor/sqlite-wasm/index.mjs`, and the screen says
   "Couldn't load today's dashboard" - the same screen the process bug produced, so it reads as a
   regression rather than as a missing step.
2. **Bundle the hub worker** - `node scripts/build-hub-worker.mjs`
   Bundles `apps/web/src/hub/worker.ts` with esbuild into `apps/web/public/hub/`: a loader, a build
   stamp, the entry and its chunks. The worker is the native backend, so without it the webview has
   no `/api`. Web builds skip this (`--only-tauri`); the Tauri build runs it explicitly. It also
   runs step 1 itself, so a deploy that reaches the worker build has the vendored sqlite-wasm
   without anyone remembering the line - `--check` is the one mode that writes nothing and skips it.
   `node scripts/build-hub-worker.mjs --check` bundles in memory and writes nothing, for a quick
   "does it still build" without a full export.
3. **Build the export** - `cd apps/web && LEARNING_HUB_TARGET=tauri npx next build`
   Writes the static export to `apps/web/.next-tauri`, which is what `tauri.conf.json`'s
   `frontendDist` points at.

Both output directories are generated and gitignored: `apps/web/public/vendor/sqlite-wasm` and
`apps/web/public/hub`. Neither is committed, so a fresh clone has neither until step 1 and step 2
run.

## CI

- `ci.yml` (every push/PR): tests, the web build **and** the native web bundle
  (`npm run web:tauri`) — catches native-only breakage cheaply.
- `native.yml` (push to `main`, `v*` tags, manual): full Windows installer and
  Android APK builds. APKs are published directly to GitHub Releases as standalone
  `.apk` files (never wrapped in a `.zip`) and uploaded as workflow artifacts.

### Android APK Signing & Size Optimization

- **Signed APK by default:** Release builds are configured with `signingConfigs.release`.
  If custom credentials (`KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`
  or `ANDROID_KEYSTORE_BASE64` secret in CI) are present, it signs using the production key;
  otherwise it falls back to standard v1+v2 signing so the APK is always signed and
  immediately installable on Android devices without certificate errors.
- **Direct `.apk` distribution:** `native.yml` publishes raw `.apk` assets directly to
  GitHub Releases (`Learning-HUB-arm64-v8a.apk`, `Learning-HUB-armeabi-v7a.apk`,
  `Learning-HUB-x86_64.apk`), bypassing GitHub Actions zip wrappers. One job builds one ABI
  and uploads it as a workflow artifact; the `publish` job uploads the three together, and
  only after checking that each APK carries its own `lib/<abi>/*.so` and that all three are
  present. A missing ABI fails that job instead of publishing a half-built set.
- **No `universal` release asset.** The `universal` product flavor (`buildSrc` RustPlugin)
  builds an APK that is universal only when one build compiles every Rust target, and every
  job compiles one. A single-ABI APK under that name installs and then cannot load the
  shell, so `latest` carries per-ABI assets only.
- **Deep size optimizations:**
  - **ABI splits:** Produces dedicated `arm64-v8a` APKs for modern devices (slashing binary
    size by 60%+ compared to bundling all 4 ABIs). A split is written for every ABI in
    `splits.abi` even when that ABI has no native code, so a split only becomes a canonical
    `Learning-HUB-<abi>.apk` when it actually carries `lib/<abi>/*.so`.
  - **R8 Full Mode & Minification:** `isMinifyEnabled = true`, `isShrinkResources = true`,
    and `android.enableR8.fullMode = true` strip unused AndroidX / Material classes and resources.
  - **Rust release optimization:** `opt-level = "z"`, `codegen-units = 1`, `lto = true`,
    and symbol stripping in `Cargo.toml`.
  - **Packaging cleanup:** Excludes superfluous license, metadata, and proto files from APK assets.

Auto-update via the Tauri updater plugin is planned but not wired — do not add
the `@tauri-apps/plugin-updater` npm dependency until the full chain lands:
Cargo plugin in `src-tauri/Cargo.toml`, plugin registration in `lib.rs`, the
`updater:default` capability, a `plugins.updater` section (pubkey + endpoints)
in `tauri.conf.json`, a UI update check, and release signing as the
prerequisite.

## Home-screen widgets

Android has a real home-screen widget (native `AppWidgetProvider` + `RemoteViews`) with a settings
page in the app that chooses its rows, accent, theme, density and refresh cadence. iOS source for the
WidgetKit extension is prepared but unbuilt, and Windows 11's widget board is out of reach for an
NSIS-packaged app. The per-platform evidence, the data flow and the steps to check it on a device:
[widgets.md](native/widgets.md).

## GPU acceleration (Settings → Appearance)

The setting `appearance.gpu-acceleration` (registry:
`packages/core/src/settings/l3-definitions.ts`) is on by default and drives two
real, per-view WebView levers. What was measured before writing it, because
"GPU acceleration" on Android is already on by default and a switch for it would
do nothing:

- `AndroidManifest.xml` sets no `android:hardwareAccelerated`, so the window is
  hardware accelerated (Android's default since targetSdk 14).
- Nothing in this shell calls `View.setLayerType`, and wry's
  `RustWebView : WebView` sets only JS/storage/geolocation/media settings: no
  layer type, no pre-rasterisation.
- `WebSettings.offscreenPreRaster` is therefore false at runtime, so tiles are
  rasterised on demand as a long page scrolls.

So `gpu_android_apply` (Rust `gpu.rs` → Kotlin `GpuAccelerationPlugin`) applies
`setOffscreenPreRaster(true)` plus the platform's hardware-accelerated path when
the setting is on, and `setOffscreenPreRaster(false)` plus `LAYER_TYPE_SOFTWARE`
when it is off. Both take effect immediately, with no reload, and the reply
carries the state that actually landed. Chromium's GPU rasterisation and the GPU
blocklist have no app-facing switch: WebView reads command-line flags only from
`/data/local/tmp/webview-command-line` on userdebug/eng builds.

The web side is `apps/web/src/platform/gpu-acceleration.ts`. The shell mounts
`GpuAccelerationApplier` once, so the stored value is applied at boot and on
every change, and the Settings row reads the published outcome to say so when a
device refuses the change. Off Android the command answers "unsupported" and the
row still stores the choice.

## Rules that keep it working

- **UI never calls `fetch` directly** — always `@/lib/transport`.
- **A new API route needs a registry entry** in `src/hub/handlers-registry.ts`;
  `tests/hub-registry.test.ts` fails otherwise.
- **Handlers stay runtime-neutral**: no static `node:*` imports; Node-only work
  goes behind a dynamic import or an injected port (see `src/server/storage.ts`).
  ESLint enforces this for `src/server/handlers`, `src/hub` and `src/lib`.
- **Don't change the webview origin** (`useHttpsScheme`, `identifier`): OPFS
  data is scoped to it, so changing either orphans every user's database.
- **Responsive by default**: navigation comes from `src/components/nav.ts`
  (phone tab bar + sheet, tablet rail, desktop sidebar); wide content scrolls
  inside `.scroll-x`; touch targets grow automatically on coarse pointers.
