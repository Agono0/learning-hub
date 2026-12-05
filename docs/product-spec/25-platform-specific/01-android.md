# 25. Platform-specific: Android

**Status:** reachable - `apps/web/src/lib/back-handler.ts` exists and the import graph reaches it; `apps/web/tests/back-handler.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The Android shell is the Tauri mobile target (`apps/native`, `minSdkVersion 26` in `apps/native/src-tauri/tauri.conf.json`, capability `mobile.json` grants `haptics:default` for android and iOS). Webview-side bridges live in `apps/web/src/platform/`. Existing code is cited per entry; new design is marked.

### PLAT-001 Android platform detection and capability gating

- **Parent / sub-features:** PLAT-000 platform-specific features. Children: every Android entry below.
- **What it does:** The web layer detects it runs inside the Android shell and gates every Android-only feature behind that check, so no Android affordance renders on web or desktop.
- **Rules and edge cases:**
  1. Detection is `isTauri` plus an Android user-agent test (`isAndroid()` in `apps/web/src/platform/permissions.ts`, existing); the code comments state no better API exists.
  2. `currentPlatform()` returns one of `web|android|ios|desktop` (existing); feature gates read it, never raw UA checks scattered through the app.
  3. A native call on the wrong host returns null or a no-op, never a crash (existing bridge pattern in `haptics.ts`, `sideload.ts`, `lock-task.ts`).
  4. A shell that predates a plugin returns null from its bridge; the UI shows an unknown or upgrade state, never a false positive (existing `deviceOwnerStatus` contract).
- **Data:** None.
- **API and events:** None.
- **UI:** Feature gates hide or disable per platform.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (existing), `apps/web/src/lib/transport.ts` (existing, `isTauri`).
- **Dependencies:** All PLAT entries.
- **Acceptance:**
  - [ ] No Android-only control renders on web or desktop builds.
  - [ ] A stale shell shows the unknown state, not a wrong status.
- **Test plan:** Unit tests per platform value; web build smoke test.
- **Sources:** `apps/web/src/platform/permissions.ts`, `device-owner.ts`, `sideload.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-002 Haptic feedback on Android

- **Parent / sub-features:** PLAT-001.
- **What it does:** Review grading, milestones, warnings, hypercorrection alerts and the friction-gate breathing pulse give tactile feedback, with a single opt-out.
- **Rules and edge cases:**
  1. Native path uses the Tauri haptics plugin (`plugin:haptics|impact` and `vibrate`), granted by `haptics:default` in `mobile.json` (existing, android and iOS).
  2. Web fallback uses `navigator.vibrate` with fixed patterns: light 12 ms, medium 25 ms, heavy 50 ms, warning [40, 60, 40], hypercorrection [20, 40, 20], breathe [20, 100, 20, 100, 30] (existing `haptics.ts`).
  3. The master switch persists in `user_settings.haptics_enabled` (migration 027, existing) and applies at boot; every helper is a no-op while disabled (calm-by-default invariant, existing comment).
  4. Desktop has no haptics: the plugin import fails and the web fallback no-ops silently (existing catch path).
  5. Vibration errors (blocked by permissions) are swallowed by design; haptics never surface an error UI.
- **Data:** `user_settings.haptics_enabled` boolean (existing, migration 027).
- **API and events:** None.
- **UI:** Settings toggle; no per-event UI.
- **Repo placement:** `apps/web/src/platform/haptics.ts` (existing), capability `apps/native/src-tauri/capabilities/mobile.json` (existing).
- **Dependencies:** PLAT-001.
- **Acceptance:**
  - [ ] Each named event fires its documented pattern on Android.
  - [ ] The opt-out silences every helper without reload.
  - [ ] Desktop runs without errors.
- **Test plan:** Unit tests on the enabled flag; manual device pass per event.
- **Sources:** `apps/web/src/platform/haptics.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-003 Android notifications, exact alarms and battery optimization

- **Parent / sub-features:** PLAT-001.
- **What it does:** Study reminders arrive as local notifications. The permission model distinguishes notifications, exact alarms and battery optimization, and never fakes a status it cannot query.
- **Rules and edge cases:**
  1. The permission catalog (existing `packages/core/src/permissions/index.ts`) lists `notifications`, `push`, `exact_alarms`, `battery_optimization` with per-platform behavior; Android ships `notifications`, `exact_alarms`, `battery_optimization`.
  2. Statuses that JS cannot query (`exact_alarms`, `battery_optimization`) resolve to `manual` on Android and `unsupported` elsewhere, never a fabricated granted (existing adapter comment).
  3. Notification permission requests go through the single adapter `requestPermission(id)` (existing); prompt timing preferences are device-local in localStorage `lh-permission-prefs`, never synced (existing).
  4. Reminders dispatch only through `deliverNotification` after a permission check (existing `reminders.ts`); a denied permission records the skip.
  5. Exact alarms and battery optimization open their system settings screens through the adapter's manual path.
- **Data:** Permission snapshot and prompt prefs as above.
- **API and events:** `onPermissionsMaybeChanged` listener (existing) re-reads the snapshot on app resume.
- **UI:** Permission Center entries with per-permission state and action.
- **Repo placement:** `apps/web/src/platform/permissions.ts`, `reminders.ts` (existing), catalog `packages/core/src/permissions/index.ts` (existing).
- **Dependencies:** PLAT-001.
- **Acceptance:**
  - [ ] Denied notifications produce a recorded skip, not a crash or silent loss.
  - [ ] `exact_alarms` and `battery_optimization` show manual with a settings deep link on Android.
  - [ ] Prompt prefs never appear in a sync payload.
- **Test plan:** Unit tests on the adapter matrix; manual permission walkthrough on Android 13+.
- **Sources:** `apps/web/src/platform/permissions.ts`, `reminders.ts`, `packages/core/src/permissions/index.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Rationale and Permission Center copy localized; system dialogs follow the OS locale.

### PLAT-004 Max Focus Tier 1: Device Owner provisioning

- **Parent / sub-features:** PLAT-001.
- **What it does:** The strongest Android focus tier requires the app to be Device Owner, which cannot be granted from inside the app. A setup wizard walks the user through the one-time ADB command and then reports true status.
- **Rules and edge cases:**
  1. Provisioning runs `adb shell dpm set-device-owner dev.learninghub.app/dev.learninghub.app.MaxDeviceAdminReceiver` from a computer on a device with no accounts (existing constant `DEVICE_OWNER_ADB_COMMAND`).
  2. The wizard renders the exact command with a copy button (existing `device-owner.ts` contract).
  3. Status comes from the native plugin command `focus_android_provision_status` returning `packageName`, `isDeviceOwner`, `isLockTaskPermitted` (existing interface).
  4. Off-Android or a shell without the plugin returns null and the wizard shows an unknown-state note, never a false provisioned claim (existing comment).
  5. Tier 1 features (lock task, silent install sessions) stay disabled until status confirms provisioning.
- **Data:** None persisted beyond the OS provisioning state.
- **API and events:** Native command `focus_android_provision_status` (existing).
- **UI:** Setup wizard with command copy and status panel.
- **Repo placement:** `apps/web/src/platform/device-owner.ts` (existing), Kotlin plugin `max-focus-android` registered in `apps/native/src-tauri/src/lib.rs` (existing), limits doc `docs/LIMITATIONS.md` (existing, referenced).
- **Dependencies:** PLAT-005.
- **Acceptance:**
  - [ ] The wizard shows the verbatim command above.
  - [ ] A non-provisioned device reports false, never null-as-true.
- **Test plan:** Unit tests on the bridge; manual ADB provisioning run.
- **Sources:** `apps/web/src/platform/device-owner.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Wizard copy localized; the ADB command stays verbatim ASCII.

### PLAT-005 Max Focus Tier 1: Lock Task Mode

- **Parent / sub-features:** PLAT-004.
- **What it does:** On provisioned devices, a focus session pins the Android foreground to the session's allowlisted packages; other apps cannot open until the session ends or the emergency exit runs.
- **Rules and edge cases:**
  1. `startLockTask(packages)` runs only when Device Owner is live; the native side rejects otherwise and the bridge returns null so the UI routes to the Tier 2 fallback (existing `lock-task.ts`).
  2. The allowlist comes from the session the user configured before start; the emergency dialer package must be in it, validated web-side before the call (existing comment, M2-15).
  3. `stopLockTask()` is idempotent and runs on session end and emergency exit (existing).
  4. A successful start echoes the active allowlist (`LockTaskStartResult`); the UI shows what is pinned.
  5. Tier 2 devices (not owner) never call Tier 1 commands; the fallback is the accessibility watcher (PLAT-006).
- **Data:** Session allowlist from focus session settings (existing focus feature).
- **API and events:** Native commands `focus_android_start_lock_task`, `focus_android_stop_lock_task` (existing).
- **UI:** Session start shows pinned state; emergency exit control always reachable.
- **Repo placement:** `apps/web/src/platform/lock-task.ts` (existing), Kotlin plugin (existing).
- **Dependencies:** PLAT-004, PLAT-006.
- **Acceptance:**
  - [ ] A non-owner device gets null and the Tier 2 path.
  - [ ] The emergency dialer is validated into the allowlist before start.
  - [ ] Stop after a crashed session still unpins (idempotent).
- **Test plan:** Unit tests on the bridge; manual lock and exit run on a provisioned device.
- **Sources:** `apps/web/src/platform/lock-task.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Session and exit copy localized.

### PLAT-006 Max Focus Tier 2: accessibility watcher fallback

- **Parent / sub-features:** PLAT-005.
- **What it does:** Devices without Device Owner use an Android AccessibilityService to watch the foreground app during a focus session and nudge the user back when they leave the allowlist.
- **Rules and edge cases:**
  1. The bridge reports support only on the Android shell (`accessibilityWatcherSupported()`, existing).
  2. Watch state is set per session through `setAccessibilityWatchState` (existing); the service runs only during sessions.
  3. Enabling the service is a manual system-settings step; `openAccessibilitySettings()` deep links there (existing).
  4. The watcher is the documented fallback when Tier 1 rejects (existing `lock-task.ts` comment); the UI explains the difference honestly (watching versus hard pinning).
  5. The service observes package names only; no content, keystrokes or personal data collection is allowed (design rule for the Kotlin side, `new`).
- **Data:** Watch state per session (`new` fields if persisted, `unknown`).
- **API and events:** Native watch events feed the focus session UI (existing commands).
- **UI:** Settings explanation, session banner when the watcher fires.
- **Repo placement:** `apps/web/src/platform/accessibility-watcher.ts` (existing), Kotlin plugin (existing).
- **Dependencies:** PLAT-005.
- **Acceptance:**
  - [ ] Off-Android, support reports false and the UI hides the toggle.
  - [ ] The settings deep link lands on the Accessibility screen.
  - [ ] The service collects no content (code review checklist item).
- **Test plan:** Unit tests on the bridge; manual watcher run.
- **Sources:** `apps/web/src/platform/accessibility-watcher.ts`, `lock-task.ts` (existing code).
- **Baseline:** [x] Bridge exists; data-collection rule is [ ] documented for the Kotlin side.
- **Arabic and RTL:** Explanation copy localized, reviewed for honesty in Arabic.

### PLAT-007 Android sideload updates with staged consent

- **Parent / sub-features:** PLAT-001. Related: PLAT-120 updater core.
- **What it does:** Android updates install through the system PackageInstaller with two visible consent stages; the app never installs silently on a normal device.
- **Rules and edge cases:**
  1. `androidDeviceInfo()` returns ABI (for example `arm64-v8a`), SDK level and whether the per-app install-unknown-apps grant exists (existing `AndroidDeviceInfo`).
  2. `installSideloadApk(apkPath)` never installs silently: without the grant it opens the system consent screen and returns `{ consentRequired: true }`; with it, it commits the PackageInstaller session and returns `{ committed: true, sessionId }`, and the system installer dialog is the final consent stage (existing `sideload.ts` contract).
  3. The APK is the per-ABI build, downloaded and sha256-verified before install (existing `downloadAndroidApk` in `updater.ts`; verification in `update.rs`).
  4. Every native error resolves to null and the UI shows an honest retry state, not a crash (existing contract).
  5. Silent install sessions exist only under Device Owner (Tier 1), per `docs/LIMITATIONS.md` (referenced by `device-owner.ts`).
- **Data:** None beyond the update slot state (PLAT-122).
- **API and events:** Native commands `update_android_device_info`, `update_install_android_apk` (existing).
- **UI:** Update sheet with consent stages and progress.
- **Repo placement:** `apps/web/src/platform/sideload.ts`, `updater.ts` (existing), `MaxUpdatePlugin` Kotlin plugin and `apps/native/src-tauri/src/update.rs` (existing).
- **Dependencies:** PLAT-120, PLAT-004.
- **Acceptance:**
  - [ ] Without the grant, the flow stops at the consent screen.
  - [ ] A tampered APK fails the hash check before install.
  - [ ] Errors show retry, never a crash.
- **Test plan:** Unit tests on the bridge; manual sideload run per ABI.
- **Sources:** `apps/web/src/platform/sideload.ts`, `updater.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Consent copy localized; system dialogs follow the OS locale.

### PLAT-008 Android back button and navigation semantics

- **Parent / sub-features:** PLAT-001.
- **What it does:** The Android back affordance follows a documented order in every view: close the topmost layer, then navigate back in the tab's history, then confirm before leaving a protected flow.
- **Rules and edge cases:**
  1. Order (new design): dialog or sheet, then in-tab history, then app-level back, then exit confirm on the root screen.
  2. During a focus session, back does not exit the session; it shows the early-exit gate (consistent with the M2-18 gate referenced by `lock_win.rs`).
  3. During pairing or a sync session, back cancels with a confirm naming what stops.
  4. In a form with unsaved changes, back prompts to discard or keep editing.
  5. The web build keeps browser back behavior; the Android shell maps the hardware or gesture back to the same order.
- **Data:** None.
- **API and events:** None.
- **UI:** Per-screen back behavior as above.
- **Repo placement:** `apps/web/src/lib/back-handler.ts` (`new`), wiring in `apps/native` (`new`).
- **Dependencies:** PLAT-001.
- **Acceptance:**
  - [ ] Each protected flow has its confirm or gate.
  - [ ] No view exits a focus session on a single back press.
- **Test plan:** Navigation e2e tests per state; manual gesture pass.
- **Sources:** Our design; focus gate anchor `apps/native/src-tauri/src/lock_win.rs` (existing comment, M2-18).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirm dialogs mirror in RTL.

### PLAT-009 Android share sheet and capture intents

- **Parent / sub-features:** PLAT-001. Related: area 17 capture.
- **What it does:** The app registers as a share target so text, links and images from other apps land in quick capture, and it can share content out through the system sheet.
- **Rules and edge cases:**
  1. Inbound share accepts `text/plain`, URLs and image types (new); every inbound payload is sanitized before it becomes a capture.
  2. Shared text with a URL prefills the capture with the link extracted; the raw text stays attached.
  3. Outbound share uses the system sheet; the app never enumerates target apps itself.
  4. A share received during a focus session queues silently and shows after the session (consistent with Max Focus rules).
  5. Large images are downscaled before storage with the original kept when under the attachment budget (`new` budget, `unknown` value).
- **Data:** Capture rows in `quick_captures` (existing table, part of EXACT_DEDUPE_TABLES in `sync.ts`).
- **API and events:** Share intent receiver in the Kotlin layer (`new`).
- **UI:** Capture confirmation toast; queued-during-focus notice.
- **Repo placement:** `apps/native` manifest and Kotlin (`new`), capture handling beside `packages/core/src/ingest.ts` (existing, `unknown`: confirm module).
- **Dependencies:** PLAT-001, area 17 capture entries.
- **Acceptance:**
  - [ ] Sharing a link from a browser creates one capture with the URL.
  - [ ] A share during focus does not break the session.
- **Test plan:** Manual share matrix; sanitization unit tests.
- **Sources:** Our design; capture table anchor `packages/db/src/sync.ts` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Shared Arabic text preserved verbatim; capture UI mirrors in RTL.

### PLAT-010 Android home screen widgets

- **Parent / sub-features:** PLAT-001.
- **What it does:** Small home screen widgets show today stats and review counts and offer one-tap entry into review and focus.
- **Rules and edge cases:**
  1. Widgets (new design): today summary, review due count, focus quick start.
  2. Widgets read only local data; they work offline and never block on network.
  3. Widget updates throttle (proposal: at most every 30 minutes plus on app close) to respect battery.
  4. Tapping a widget deep links into the matching screen; a stale deep link opens the app root, never an error.
  5. Widgets show no note content, only counts and progress, so a locked or shared device leaks nothing.
- **Data:** Reads today stats and review queues (existing modules under `packages/core/src/tasks/`).
- **API and events:** None.
- **UI:** Three widget layouts with empty states.
- **Repo placement:** `apps/native` Kotlin widget providers (`new`), data bridge (`new`).
- **Dependencies:** PLAT-001.
- **Acceptance:**
  - [ ] Widgets render with zero network.
  - [ ] Deep links land on the right screen or root.
  - [ ] No content text in any widget.
- **Test plan:** Manual widget matrix; offline test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Widget labels localized and RTL-mirrored; numerals per locale.

### PLAT-011 Android background execution and process death

- **Parent / sub-features:** PLAT-001.
- **What it does:** The app survives Android background limits honestly: no fake foreground services, reminders through the sanctioned alarm path, and all state recoverable after process death.
- **Rules and edge cases:**
  1. Reminder dispatch uses exact alarms where granted, with the manual settings path when not (PLAT-003); no workaround services.
  2. Discovery and sync never hold a foreground service to stay alive; they run in the duty cycles of DISC-015.
  3. Any in-progress edit survives process death through the existing local database; a killed app restores the last route and draft.
  4. Download and update work resumes through the slot mechanism (PLAT-122), not through kept-alive processes.
  5. The app declares no always-on background permission beyond what the permission catalog lists (existing).
- **Data:** Draft and route restore state (`new` if absent, `unknown`).
- **API and events:** None.
- **UI:** Restore is silent; no crash dialog after process death.
- **Repo placement:** `apps/native` (`new` manifest discipline), restore logic in the web app shell (`unknown`: confirm existing restore).
- **Dependencies:** PLAT-003, DISC-015.
- **Acceptance:**
  - [ ] A force-stopped app restores route and draft.
  - [ ] No foreground service appears for discovery or sync.
- **Test plan:** Process-death e2e; manifest audit.
- **Sources:** Our design; permission catalog `packages/core/src/permissions/index.ts` (existing).
- **Baseline:** [~] Reminders and alarms exist; restore behavior `unknown`.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-012 Android document and file picker

- **Parent / sub-features:** PLAT-001.
- **What it does:** Import, export and attachment flows use the system document picker, so the app needs no broad storage permission.
- **Rules and edge cases:**
  1. Exports (backup, log, vault) go through the save dialog; the shell capability allows exactly `dialog:allow-save` and `fs:allow-write-file` (existing `default.json` capability, intentionally minimal per its description).
  2. Imports use the system picker; the app reads only the picked file, never directories.
  3. The app requests no `MANAGE_EXTERNAL_STORAGE` or broad photo library access.
  4. Picked-file access that Android revokes after reboot re-prompts the user instead of failing with a raw error (new handling).
  5. Export filenames carry a timestamp and never overwrite without a confirm.
- **Data:** None.
- **API and events:** None.
- **UI:** System pickers; export confirm dialog.
- **Repo placement:** Capability `apps/native/src-tauri/capabilities/default.json` (existing), export flows `apps/web` (`unknown`: confirm handlers).
- **Dependencies:** PLAT-001.
- **Acceptance:**
  - [ ] The manifest declares no broad storage permission.
  - [ ] A revoked file grant re-prompts cleanly.
- **Test plan:** Manifest lint; manual export and re-import run.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (existing code).
- **Baseline:** [~] Save and write capability exists; picker flows `unknown` in part.
- **Arabic and RTL:** Dialog copy localized.
