# 25. Platform specific: low-resource devices

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per resource-constraint failure mode. Crash and diagnostics live in 26-crash-and-diagnostics-platform; these entries cover memory, storage, CPU and GPU pressure per platform.

### PLAT-506 Low-RAM Android devices

- **Parent / sub-features:** 01-android.
- **What it does:** Behavior on Android devices with small memory.
- **Rules and edge cases:**
  1. The app targets operation within 2 GB RAM devices (proposal floor) without functional loss (new rule).
  2. Background process death mid-sync resumes via checkpoints on relaunch (aligns with folder 26, LSYN-081) (new rule).
  3. Large-file editing streams rather than loading whole files on low-memory devices (new rule).
  4. The OEM matrix (40-android-oem-variants) includes one low-RAM device class (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** 40-android-oem-variants entries.
- **Acceptance:**
  - [ ] Core flows complete on 2 GB devices.
- **Test plan:** Low-RAM emulator and device runs.
- **Sources:** Floor is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-507 iOS jetsam and memory warnings

- **Parent / sub-features:** 02-ios.
- **What it does:** Surviving iOS memory pressure.
- **Rules and edge cases:**
  1. Memory warnings trigger cache eviction before the OS kills the app (new rule).
  2. Jetsam kills during sync resume from checkpoints per LSYN-081 (new rule).
  3. State restoration brings the user back to the same view after a jetsam relaunch (new rule).
  4. Memory-warning storms log for diagnostics, counts only (new rule).
- **Data:** Restoration state.
- **API and events:** Memory warning events.
- **UI:** Restored views.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** 26-crash-and-diagnostics-platform entries.
- **Acceptance:**
  - [ ] Jetsam mid-sync resumes cleanly.
- **Test plan:** Simulated memory warnings and kills.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-508 Windows memory pressure

- **Parent / sub-features:** 03-windows.
- **What it does:** Behavior under Windows memory pressure.
- **Rules and edge cases:**
  1. Memory pressure signals reduce caches and defer non-essential background work (new rule).
  2. The editor stays responsive as the first priority; sync and indexing yield (new rule).
  3. Sustained pressure shows a one-time notice suggesting a restart if usage stays critical (new rule).
  4. WebView memory limits follow 08-webview-shell budgets (new rule).
- **Data:** None.
- **API and events:** Memory pressure events.
- **UI:** One-time notice.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** 08-webview-shell entries.
- **Acceptance:**
  - [ ] Editing stays responsive under pressure.
- **Test plan:** Memory pressure simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-509 macOS memory pressure

- **Parent / sub-features:** 04-macos-linux.
- **What it does:** Behavior under macOS memory pressure.
- **Rules and edge cases:**
  1. Memory pressure notifications reduce caches; the app responds to the platform pressure levels (unverified API details) (new rule).
  2. Compression and swap are the OS's job; the app never disables them (new rule).
  3. Long-running sync adapts chunk sizes downward under pressure (aligns with LSYN-082 adaptation) (new rule).
  4. Pressure state appears in diagnostics counters (new rule).
- **Data:** None.
- **API and events:** Pressure events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** 04-macos-linux entries.
- **Acceptance:**
  - [ ] Pressure response reduces footprint measurably.
- **Test plan:** Pressure injection via test hooks.
- **Sources:** API details unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-510 Web memory limits

- **Parent / sub-features:** 05-web-pwa.
- **What it does:** Tab memory ceilings for the web app.
- **Rules and edge cases:**
  1. The web app assumes tabs can be killed at any time; all state checkpoints aggressively (aligns with 36-web-storage-limits) (new rule).
  2. Large vaults virtualize lists and editors so working set stays bounded (new rule).
  3. A tab killed mid-work restores on reload without data loss (new rule).
  4. Memory usage feeds the same diagnostics counters as native platforms (new rule).
- **Data:** Checkpoint state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** 36-web-storage-limits entries.
- **Acceptance:**
  - [ ] Killed tabs restore with no loss.
- **Test plan:** Forced tab kill and reload.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-511 Low-storage devices

- **Parent / sub-features:** 11-storage-locations.
- **What it does:** Behavior when the device is nearly full.
- **Rules and edge cases:**
  1. The app keeps its own footprint minimal; caches evict per LSYN-096 under pressure (new rule).
  2. Install and update sizes follow the PLAT-340 budgets (new rule).
  3. On devices under 1 GB free (proposal), non-essential prefetching stops (new rule).
  4. The storage indicator (LSYN-126) helps users see what the app holds (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared (`unknown`).
- **Dependencies:** PLAT-340, folder 26 LSYN-096, LSYN-126.
- **Acceptance:**
  - [ ] Prefetch stops under the floor.
- **Test plan:** Low-storage volume simulation.
- **Sources:** Floor is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-512 Old CPU and thermal-constrained devices

- **Parent / sub-features:** 14-version-support.
- **What it does:** Keeping the app usable on old hardware.
- **Rules and edge cases:**
  1. The oldest supported CPUs per platform (per 14-version-support) run all core flows; features may degrade, never break (new rule).
  2. Thermal-constrained devices lengthen background intervals (aligns with folder 26, LSYN-066) (new rule).
  3. Animation-heavy surfaces degrade to simple transitions under thermal pressure (aligns with PLAT-490) (new rule).
  4. Reference old-hardware runs are part of release testing (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Degraded transitions.
- **Repo placement:** Shared (`unknown`).
- **Dependencies:** 14-version-support entries, PLAT-490.
- **Acceptance:**
  - [ ] Core flows work on the oldest supported CPUs.
- **Test plan:** Reference old-hardware pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-513 Software and fallback rendering

- **Parent / sub-features:** 25-fonts-and-text-rendering.
- **What it does:** Devices without usable GPU acceleration.
- **Rules and edge cases:**
  1. The app runs on software rendering where GPU drivers fail or are blocklisted (new rule).
  2. Fallback rendering keeps full functionality; only animation smoothness degrades (new rule).
  3. GPU blocklist states are detected and logged, not worked around silently (unverified per platform) (new rule).
  4. The web app respects browser software-rendering fallbacks without app changes (new rule).
- **Data:** Renderer state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** 25-fonts-and-text-rendering entries.
- **Acceptance:**
  - [ ] Software rendering keeps every flow functional.
- **Test plan:** Forced software-rendering runs.
- **Sources:** Detection unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
