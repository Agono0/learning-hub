# Platform Spec Entries - Native Config

Platform-specific entries for the platform-specific lane. Batch 166, file 2 of 3: the Tauri shell configuration - tauri.conf.json, Cargo.toml, and the capability files. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1814 Tauri conf contract

What it does: The Tauri 2 shell configuration: productName "Learning HUB", identifier dev.learninghub.app, version 0.1.0. Build wiring: beforeDevCommand and beforeBuildCommand run scripts/tauri-web.mjs (dev/build), devUrl http://localhost:3000, and frontendDist points at ../../web/.next-tauri - the static export the shell ships.

Repo placement: `apps/native/src-tauri/tauri.conf.json`.

Rules:

- The shell serves the .next-tauri static export, never a live Next server in production.
- Web build runs through scripts/tauri-web.mjs for both dev and build.
- App identifier dev.learninghub.app.

Acceptance:

- [x] Static-export frontend wiring
- [x] Recorded product identity fields

Baseline: Implemented. Tauri conf shipped.

Dependencies: DISC-1296 Static export server contract (the same export served for browser checks); hub worker PLAT-1786.

Notes: frontendDist is the load-bearing line: it is why the offline backend has to live in the webview.

### PLAT-1815 Native Cargo manifest contract

What it does: The Rust shell's Cargo manifest. Tauri 2 with build-dependencies tauri-build; runtime plugins: dialog, fs, http, log, notification on every target, haptics on Android/iOS only (cfg-gated), and platform-specific dependency sections for Windows versus mobile.

Repo placement: `apps/native/src-tauri/Cargo.toml` (Cargo.lock committed alongside).

Rules:

- Plugin set: dialog, fs, http, log, notification everywhere; haptics mobile-only.
- Dependencies cfg-gated per platform family.

Acceptance:

- [x] Recorded plugin set with platform gating

Baseline: Implemented. Native Cargo manifest shipped.

Dependencies: capabilities files PLAT-1816 (the permission side of these plugins); platform haptics PLAT-1787.

Notes: The capability files grant what this manifest links; both halves are specced.

### PLAT-1816 Tauri capabilities default contract

What it does: The default capability set, shared by every platform, kept minimal by the file's own description: the backend runs in the webview, so the shell only needs save dialogs, writing the file the user picked, outbound HTTP for the user's configured AI provider, notifications and logging. Permissions: core:default, dialog:default, dialog:allow-save, fs:allow-write-file, notification:default, log:default, and http:default with an explicit allow list of http/https URL patterns.

Repo placement: `apps/native/src-tauri/capabilities/default.json`.

Rules:

- Minimal by design: the shell gets no permissions the webview backend does not need.
- fs access is write-file only (the file the user picked via save dialog).
- HTTP allowed broadly because the user's AI provider endpoint is user-configured.

Acceptance:

- [x] Minimal default capability set
- [x] Recorded rationale per permission

Baseline: Implemented. Default capabilities shipped.

Dependencies: net-host DISC-1198 (why HTTP must be native); backup save dialog entries.

Notes: The description field carries the security model; it is recorded here descriptively.

### PLAT-1817 Tauri capabilities platform contract

What it does: The platform-specific capability files. desktop.json (windows, macOS, linux): window-state:default for window geometry persistence and updater:default for the shell self-updater (the file cites O1-10, recorded descriptively). mobile.json (android, iOS): haptics:default for haptic feedback on review grading.

Repo placement: `apps/native/src-tauri/capabilities/desktop.json`, `apps/native/src-tauri/capabilities/mobile.json`.

Rules:

- Desktop adds exactly window-state and updater.
- Mobile adds exactly haptics.
- Both scope to the main window only.

Acceptance:

- [x] Minimal per-platform additions over the default set

Baseline: Implemented. Platform capabilities shipped.

Dependencies: PLAT-1816 (the shared base); updater bridge PLAT-1793; haptics PLAT-1787.

Notes: Each platform file is one or two permissions: capability drift has nowhere to hide.

---

_Batch 166, file 2 of 3. Entries PLAT-1814 through PLAT-1817. Sources: apps/native/src-tauri/tauri.conf.json, Cargo.toml, capabilities heads, 2026-11-29._
