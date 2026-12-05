# Local Sync Spec Entries - Scripts B

Local-sync and device-discovery entries for the local-sync lane. Batch 165, file 2 of 3: the scripts vein finishes (static server, Android build env, OTA manifest, UX screenshots, wasm vendor). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1296 Static export server contract

What it does: Zero-dependency static server for the Tauri-target export (apps/web/.next-tauri). Lets you run the exact bundle Tauri ships in any Chromium browser - the hub worker plus sqlite-wasm plus OPFS work on localhost. Usage: node scripts/serve-static.mjs [dir] [port].

Repo placement: `scripts/serve-static.mjs` (44 lines).

Rules:

- Zero dependencies (node:http only).
- Serves the real .next-tauri export so localhost behaves like the webview.

Acceptance:

- [x] Dependency-free static server for the Tauri export

Baseline: Implemented. Static export server shipped.

Dependencies: hub worker PLAT-1786 (what the export runs); sqlite-wasm shim PLAT-1809.

Notes: The offline stack's smoke-test loop: build the export, serve it, open Chromium.

### DISC-1297 Tauri Android env wrapper contract

What it does: `tauri android ...` with a correctly prepared environment, so Android builds work the same on every machine without hand-set env vars. JAVA_HOME: Gradle's Groovy cannot parse class files from very new JDKs (the file records JDK 27's "Unsupported class file major version 71"), so it uses ANDROID_JAVA_HOME if set, else Android Studio's bundled JBR, else the current JAVA_HOME. NDK_HOME: the newest NDK under $ANDROID_HOME/ndk when unset. KEYSTORE: decodes ANDROID_KEYSTORE_BASE64 or generates release.keystore. Post-build: ensures release APKs are signed and creates clean canonical APKs.

Repo placement: `scripts/tauri-android.mjs` (213 lines).

Rules:

- JAVA_HOME resolution order: ANDROID_JAVA_HOME, bundled JBR, current JAVA_HOME.
- NDK_HOME defaults to the newest installed NDK.
- Keystore from env or generated; release APKs verified signed.

Acceptance:

- [x] Deterministic Android build environment
- [x] Keystore handling and post-build signing check

Baseline: Implemented. Tauri Android env wrapper shipped.

Dependencies: native workflow Android jobs DISC-1303 family.

Notes: Encodes a real toolchain trap (Groovy versus new JDKs) so nobody debugs it twice.

### DISC-1298 OTA manifest generator contract

What it does: OTA manifest generator (the file cites Epic O1-07, recorded descriptively). Hashes a .next-tauri web export into the content-addressed UpdateManifestLike format defined by packages/core/src/update/index.ts, and emits delta "hot update" patch bundles against up to 5 previous manifests. Used by the CI nightly workflow: node scripts/update-manifest.mjs --dir apps/web/.next-tauri ...

Repo placement: `scripts/update-manifest.mjs` (482 lines; update-manifest.d.mts is its type declaration).

Rules:

- Content-addressed manifest over the whole export.
- Delta patches against at most 5 previous manifests.
- Manifest format is the core update module's, not a local invention.

Acceptance:

- [x] Content-addressed manifest generation
- [x] Bounded delta chain (5 manifests)

Baseline: Implemented. OTA manifest generator shipped.

Dependencies: core update contract PLAT-1259 family; nightly pipeline DISC-1303.

Cross-references: PLAT-1289 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The 5-manifest bound caps both patch storage and the worst-case catch-up chain.

### DISC-1299 UX screenshot tool contract

What it does: UX-audit screenshot tool - NOT a test, NOT a build. Assumes a dev server at BASE_URL (default http://localhost:3000); polls internally every 300 ms until it answers (no shell sleeps). Captures full-page PNGs (dark desktop plus phone 390 plus a light desktop subset) OUTSIDE the repo, never committed. Usage: node scripts/ux-shots.mjs [BASE_URL] [OUT_DIR].

Repo placement: `scripts/ux-shots.mjs` (119 lines, Playwright chromium).

Rules:

- Polls the server every 300 ms; no fixed sleeps.
- Three capture profiles: dark desktop, phone 390, light desktop subset.
- Output lives outside the repo and is never committed.

Acceptance:

- [x] Poll-until-ready capture with three profiles
- [x] Out-of-repo output rule

Baseline: Implemented. UX screenshot tool shipped.

Dependencies: Playwright; the dev server.

Cross-references: PLAT-1295 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Explicitly not a test: it exists so a human (or agent) can audit visuals without wiring assertions.

### DISC-1300 sqlite-wasm vendor script contract

What it does: Copies the @sqlite.org/sqlite-wasm browser build into apps/web/public so the Tauri target can load it as a static asset (see the sqlite-wasm platform shim). Runs before every Tauri build; the output directory is gitignored.

Repo placement: `scripts/vendor-sqlite-wasm.mjs` (22 lines).

Rules:

- Copies the package's untouched browser build; no patching.
- Output is gitignored and regenerated before each Tauri build.

Acceptance:

- [x] Untouched-copy vendoring ahead of Tauri builds

Baseline: Implemented. sqlite-wasm vendor script shipped.

Dependencies: sqlite-wasm shim PLAT-1809 (the runtime loader that expects these files).

Notes: The supply half of the vendored-loader pattern: this script produces what the shim imports.

---

_Batch 165, file 2 of 3. Entries DISC-1296 through DISC-1300. Sources: scripts heads (serve-static.mjs, tauri-android.mjs, update-manifest.mjs, ux-shots.mjs, vendor-sqlite-wasm.mjs), 2026-11-29._
