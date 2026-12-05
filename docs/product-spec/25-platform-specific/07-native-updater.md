# 25. Platform-specific: native OTA updater

**Status:** reachable - `apps/web/src/platform/update-progress.ts` exists and the import graph reaches it; `apps/web/tests/update-progress.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The updater is real code: `apps/native/src-tauri/src/update.rs` (channels, pointers, signed manifests, A/B slots, delta downloads, boot reconcile), webview side `apps/web/src/platform/updater.ts` and `update-progress.ts`, Android sideload in `sideload.ts` (PLAT-007). Existing code is cited per entry.

### PLAT-120 Update channels and pointer files

- **Parent / sub-features:** PLAT-000. Children: PLAT-121 to PLAT-128.
- **What it does:** Releases publish through named channels; a small pointer file per channel names the current manifest, and the app checks the pointer to learn about updates.
- **Rules and edge cases:**
  1. The pointer endpoint pattern is `releases/download/channel-pointers/latest.json` per channel (existing `tauri.conf.json` updater endpoint; `update.rs` `fetch_pointer`).
  2. The pointer parses through `parse_pointer` with typed errors (existing); a malformed pointer is a named failure, never a crash.
  3. The manifest URL comes from the pointer; the manifest parses through `parse_manifest` (existing).
  4. Channel choice is per install (stable versus nightly, PLAT-127); switching channels is an explicit user action with the channel named (new rule).
  5. Every fetch validates the signature chain (PLAT-121) before any byte is applied.
- **Data:** None.
- **API and events:** None.
- **UI:** Channel display in settings; update notice.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), `apps/web/src/platform/updater.ts` (existing `fetchVerifiedManifest`).
- **Dependencies:** PLAT-121.
- **Acceptance:**
  - [ ] A malformed pointer yields a named error state.
  - [ ] Channel switch is explicit and visible.
- **Test plan:** Unit tests on pointer and manifest parsing; error injection.
- **Sources:** `apps/native/src-tauri/src/update.rs`, `tauri.conf.json` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Update copy localized.

### PLAT-121 Signed manifests and hash verification

- **Parent / sub-features:** PLAT-120.
- **What it does:** Every update artifact is verified twice: the manifest is minisign-signed, and every downloaded file matches its recorded sha256.
- **Rules and edge cases:**
  1. Manifest signatures verify through `verify_minisign` and `verify_manifest_signature` against the embedded public key (existing `update.rs`; key in `tauri.conf.json`).
  2. File integrity: `verify_file_hash` for in-memory bytes and `verify_path_hash` for on-disk files (existing); mismatch refuses the file.
  3. A signature or hash failure aborts the whole update and keeps the current version (existing error paths).
  4. The public key rotates only with a signed transition (new rule; rotation procedure `unknown` today).
  5. Hashes use sha256 (existing `hash_hex`).
- **Data:** None.
- **API and events:** Verification errors map to update failure states (PLAT-128).
- **UI:** Failure notice with a plain reason.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing).
- **Dependencies:** PLAT-120.
- **Acceptance:**
  - [ ] A tampered manifest is refused.
  - [ ] A bit-flipped file is refused.
- **Test plan:** Tamper tests on manifest and files.
- **Sources:** `apps/native/src-tauri/src/update.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-122 A/B slots and boot reconciliation

- **Parent / sub-features:** PLAT-120.
- **What it does:** Web assets update into an inactive slot while the current slot keeps serving the app; a boot reconcile step promotes or rolls back, so a bad update can never brick the install.
- **Rules and edge cases:**
  1. Two slots (`SlotId` with `other()`, directory per slot, existing `update.rs`); `read_pointer` and `write_pointer_atomic` track the active slot.
  2. Downloads land in the inactive slot (`download_to_inactive_slot`, existing); promotion flips the pointer atomically (`promote_inactive_slot`, existing).
  3. On boot, `boot_reconcile` decides the active slot (existing); a slot that fails to boot is not confirmed, and `confirm_boot_ready` marks a good boot (existing).
  4. An unconfirmed new slot rolls back to the previous one on the next boot (existing reconcile contract).
  5. Slot status is queryable from the webview (`getSlotStatus` in `updater.ts`, existing `SlotStatus`).
- **Data:** Slot directories and pointer file under the app data dir (existing layout functions `slots_root`, `slot_dir`, `slot_manifest_path`).
- **API and events:** Native commands behind `updater.ts` (existing).
- **UI:** Update status in settings shows the active slot.
- **Repo placement:** `apps/native/src-tauri/src/update.rs`, `apps/web/src/platform/updater.ts` (existing).
- **Dependencies:** PLAT-120, PLAT-121.
- **Acceptance:**
  - [ ] A killed download never affects the running slot.
  - [ ] A bad new slot rolls back on next boot.
- **Test plan:** Fault-injection at each stage; rollback e2e.
- **Sources:** `apps/native/src-tauri/src/update.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-123 Delta patches and resumable downloads

- **Parent / sub-features:** PLAT-122.
- **What it does:** Updates download only what changed (delta patches and ranged fetches), and an interrupted download resumes instead of restarting.
- **Rules and edge cases:**
  1. Range requests are built with `range_header(start)` (existing `update.rs`); resume continues from the byte count on disk.
  2. Delta application goes through `applyDeltaPatch` (existing `updater.ts`); a failed delta falls back to the full file (expected path, `unknown`: verify in `update.rs`).
  3. Every resumed or patched file still passes the sha256 check (PLAT-121); resume never skips verification.
  4. Download progress reports bytes done and total through `UpdateDownloadProgress` (existing `update-progress.ts`).
- **Data:** Partial files in the inactive slot (PLAT-122).
- **API and events:** Progress events (PLAT-126).
- **UI:** Progress bar with resume after interruption.
- **Repo placement:** `apps/native/src-tauri/src/update.rs`, `apps/web/src/platform/updater.ts`, `update-progress.ts` (existing).
- **Dependencies:** PLAT-122.
- **Acceptance:**
  - [ ] A 50 percent interrupted download resumes from 50 percent.
  - [ ] A failed delta falls back to full download and still verifies.
- **Test plan:** Interruption matrix; delta-versus-full equivalence test.
- **Sources:** `apps/native/src-tauri/src/update.rs`, `apps/web/src/platform/updater.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-124 Update gating during focus sessions

- **Parent / sub-features:** PLAT-122.
- **What it does:** An update never applies in the middle of a Max Focus session; the check is explicit.
- **Rules and edge cases:**
  1. `can_apply_update(session_active)` returns an error when a session is live (existing `update.rs`); promotion goes through `promote_inactive_slot_if_allowed` (existing).
  2. Downloads may continue during a session; only the apply step gates (existing split).
  3. A queued apply runs at session end without a second download (new rule).
  4. The user can always defer; updates never force a restart during any active work (new rule).
- **Data:** None new.
- **API and events:** None.
- **UI:** Post-session update prompt.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing).
- **Dependencies:** PLAT-044, PLAT-122.
- **Acceptance:**
  - [ ] Apply during a session is refused with a named reason.
  - [ ] The apply runs after session end without re-downloading.
- **Test plan:** Session-active gating test.
- **Sources:** `apps/native/src-tauri/src/update.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Prompt copy localized.

### PLAT-125 Windows update install and Android APK selection

- **Parent / sub-features:** PLAT-122. Related: PLAT-007, PLAT-041.
- **What it does:** Windows updates install through the shell updater with visible progress; Android downloads the APK that matches the device's ABI.
- **Rules and edge cases:**
  1. Windows: `installWindowsUpdate` with `WindowsUpdateProgress` reporting (existing `updater.ts`); install mode is passive (PLAT-041).
  2. Android: the device ABI (`androidDeviceInfo().abi`, existing) selects the APK variant; a missing variant for the device ABI is a named failure, never a wrong-ABI install (new rule).
  3. Every downloaded APK verifies sha256 before the sideload consent flow starts (PLAT-007).
  4. Update checks are manual or on a schedule (proposal: on launch plus every 24 hours), never on every keystroke (new rule).
- **Data:** Progress and slot state as above.
- **API and events:** `UpdateDownloadProgress` events.
- **UI:** Progress bar; failure states per platform.
- **Repo placement:** `apps/web/src/platform/updater.ts`, `sideload.ts` (existing).
- **Dependencies:** PLAT-007, PLAT-041, PLAT-123.
- **Acceptance:**
  - [ ] The downloaded APK matches the device ABI.
  - [ ] A missing ABI variant is a clear error.
- **Test plan:** ABI matrix; progress event test.
- **Sources:** `apps/web/src/platform/updater.ts`, `sideload.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Progress and error copy localized.

### PLAT-126 Update readiness notification and progress UI

- **Parent / sub-features:** PLAT-120.
- **What it does:** The user sees download progress and gets one clear notification when an update is ready to apply.
- **Rules and edge cases:**
  1. Progress derives from `UpdateDownloadProgress`; `progressRatio` and `isDownloadComplete` are the single source for the bar (existing `update-progress.ts`).
  2. `notifyUpdateReady()` sends one notification when the download completes (existing); it re-sends at most once per version (new rule).
  3. The hook `useUpdateDownloadProgress` (existing) feeds the settings UI live.
  4. The notification respects the notification permission state (PLAT-003); without permission, the in-app badge carries the state.
- **Data:** None.
- **API and events:** As above.
- **UI:** Settings update panel with live progress.
- **Repo placement:** `apps/web/src/platform/update-progress.ts` (existing).
- **Dependencies:** PLAT-003, PLAT-123.
- **Acceptance:**
  - [ ] One readiness notification per version.
  - [ ] The bar matches byte counts within one progress event.
- **Test plan:** Event-driven UI test; notification de-dupe test.
- **Sources:** `apps/web/src/platform/update-progress.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Update UI copy localized.

### PLAT-127 Nightly channel and release artifacts

- **Parent / sub-features:** PLAT-120.
- **What it does:** A nightly channel publishes builds (web, Windows installer, Android APKs) with signed manifests and diff patches, for testers.
- **Rules and edge cases:**
  1. The nightly workflow publishes `nightly-*` releases with APKs, a Windows installer, a signed manifest and diff patches (project release setup after PR #199; releases also run on push to main).
  2. Nightly builds identify themselves in settings with the channel name and version (new rule).
  3. Switching from nightly to stable is a clean install path or a documented downgrade, never a silent in-place flip (new rule).
  4. Nightly artifacts pass the same signature and hash checks as stable (PLAT-121); no channel skips verification.
- **Data:** None.
- **API and events:** None.
- **UI:** Channel badge in settings.
- **Repo placement:** `.github/workflows` (existing release workflows), `apps/native/src-tauri/src/update.rs` (existing).
- **Dependencies:** PLAT-120, PLAT-121.
- **Acceptance:**
  - [ ] A nightly install shows its channel.
  - [ ] Nightly artifacts verify like stable ones.
- **Test plan:** Channel-switch walkthrough; artifact verification test.
- **Sources:** Project CI and release setup (existing workflows).
- **Baseline:** [x] Workflow exists.
- **Arabic and RTL:** Channel labels localized.

### PLAT-128 Update failure states and rollback honesty

- **Parent / sub-features:** PLAT-122.
- **What it does:** Every update failure lands in a named state with a next action, and rollback is the slot mechanism, not luck.
- **Rules and edge cases:**
  1. Named failures: pointer fetch failed, manifest invalid, signature invalid, hash mismatch, download interrupted, apply refused (session active), boot unconfirmed (rolled back).
  2. Each failure keeps the current version running; partial downloads live only in the inactive slot (PLAT-122).
  3. A boot that never confirms rolls back automatically and the settings page shows that the rollback happened (new UI rule).
  4. Repeated failures (proposal: 3 in a row) surface a support link and pause auto-retry until the next launch.
  5. Update failures never lose user data; the database and settings are outside the slots (architecture rule).
- **Data:** Slot pointer and status (existing).
- **API and events:** Failure events per stage.
- **UI:** Per-state failure copy in settings.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), settings UI (`unknown`: confirm route).
- **Dependencies:** PLAT-122, PLAT-124.
- **Acceptance:**
  - [ ] Each named failure renders its state in a UI test.
  - [ ] A forced bad boot rolls back and says so.
- **Test plan:** Fault-injection matrix; rollback e2e.
- **Sources:** `apps/native/src-tauri/src/update.rs` (existing code).
- **Baseline:** [x] Machinery exists; rollback UI notice is [ ].
- **Arabic and RTL:** Failure copy localized.
