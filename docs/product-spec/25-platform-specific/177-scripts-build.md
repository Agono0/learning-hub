# Platform contracts: build and dev scripts

Grounded in `scripts/{serve-static.mjs,tauri-android.mjs,tauri-web.mjs,vendor-sqlite-wasm.mjs,ux-shots.mjs}` (read this session).

### PLAT-1291 Static export dev server contract

- **What it does:** scripts/serve-static.mjs (44 lines) is a zero-dependency static server for the Tauri-target export (apps/web/.next-tauri), so the exact bundle Tauri ships runs in any Chromium browser.
- **Repo placement:** `scripts/serve-static.mjs` (node scripts/serve-static.mjs [dir] [port]).
- **Rules:**
  - Serves the static export with correct path normalization.
  - The hub worker, sqlite-wasm, and OPFS all work on localhost through it.
- **Acceptance:**
  - [ ] The exported bundle loads and functions over the server.
- **Baseline:** [x] Implemented: `scripts/serve-static.mjs` shipped.
- **Dependencies:** PLAT-1224, PLAT-1254.
- **Notes:** Debugging the real shipped bundle in a browser beats guessing inside the webview.

### PLAT-1292 Android build environment contract

- **What it does:** scripts/tauri-android.mjs (213 lines) wraps `tauri android` with a correctly prepared environment so builds work the same on every machine.
- **Repo placement:** `scripts/tauri-android.mjs`.
- **Rules:**
  - JAVA_HOME: uses ANDROID_JAVA_HOME, else Android Studio's bundled JBR, else current JAVA_HOME, because Gradle's Groovy cannot parse class files from very new JDKs.
  - NDK_HOME: the newest NDK under $ANDROID_HOME/ndk when unset.
  - KEYSTORE: decodes ANDROID_KEYSTORE_BASE64 or generates release.keystore.
- **Acceptance:**
  - [ ] A machine with Android Studio but no hand-set env builds successfully.
- **Baseline:** [x] Implemented: `scripts/tauri-android.mjs` shipped.
- **Dependencies:** PLAT-1254.
- **Notes:** Every rule is a machine-setup failure someone already hit; the script encodes them so the next machine does not.

### PLAT-1293 Tauri web build wrapper contract

- **What it does:** scripts/tauri-web.mjs (73 lines) builds and serves apps/web for the Tauri shell, called by tauri.conf.json's beforeDevCommand and beforeBuildCommand.
- **Repo placement:** `scripts/tauri-web.mjs` (dev and build modes).
- **Rules:**
  - dev runs next dev in Tauri mode with hot reload on Windows and on an Android device or emulator.
  - build produces the static export to apps/web/.next-tauri.
  - For Android dev, the server binds the LAN address from TAURI_DEV_HOST so the device can reach it.
- **Acceptance:**
  - [ ] Both modes produce their pinned behavior cross-platform without shell env syntax.
- **Baseline:** [x] Implemented: `scripts/tauri-web.mjs` shipped.
- **Dependencies:** PLAT-1291, PLAT-1224.
- **Notes:** Cross-platform means no shell-specific env syntax; the wrapper exists so tauri.conf.json stays declarative.

### PLAT-1294 SQLite WASM vendoring contract

- **What it does:** scripts/vendor-sqlite-wasm.mjs copies the @sqlite.org/sqlite-wasm browser build into apps/web/public so the Tauri target can load it as a static asset.
- **Repo placement:** `scripts/vendor-sqlite-wasm.mjs` (see apps/web/src/platform/shims/sqlite-wasm.ts); runs before every Tauri build.
- **Rules:**
  - The output directory is gitignored: vendored artifacts are build products, never source.
  - Runs before every Tauri build, so the asset cannot go stale relative to the installed package.
- **Acceptance:**
  - [ ] A fresh build places the wasm assets under public.
- **Baseline:** [x] Implemented: `scripts/vendor-sqlite-wasm.mjs` shipped.
- **Dependencies:** PLAT-1268, PLAT-1254.
- **Notes:** The database inside the native shell is this wasm build on OPFS; vendoring is what makes it a static asset.

### PLAT-1295 UX screenshot tool contract

- **What it does:** scripts/ux-shots.mjs (119 lines) is the UX-audit screenshot tool: explicitly not a test and not a build.
- **Repo placement:** `scripts/ux-shots.mjs` (node scripts/ux-shots.mjs [BASE_URL] [OUT_DIR]) over Playwright chromium.
- **Rules:**
  - Assumes a dev server at BASE_URL (default http://localhost:3000) and polls every 300 ms until it answers; no shell sleeps.
  - Captures full-page PNGs (dark desktop, phone 390, light desktop subset) outside the repo; never committed.
- **Acceptance:**
  - [ ] Captures land in the external output directory.
- **Baseline:** [x] Implemented: `scripts/ux-shots.mjs` shipped.
- **Dependencies:** PLAT-1225.
- **Cross-references:** Duplicate of DISC-1299 (canonical) for the same subject.
- **Notes:** Visual audits complement the contrast gate (PLAT-1226): math for tokens, pixels for everything else.
