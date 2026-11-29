# 16.83 Max Focus Android tiers and disclosures

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the Android device lock tiers, permission disclosures and emergency access, grounded in the files named in the first entry (read). Statements the repo makes about store policy are recorded as claims and are not verified here.

### MFD-001 Max Focus tiers on Android
- **Parent / sub-features:** MFD-000 device lock. Children MFD-002, MFD-003.
- **What it does:** The Android lock has two tiers; the screens must say which tier is active and never claim more than the device gives.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/platform/device-owner.ts`: Tier 1 needs the app to be Device Owner, which cannot be set from the app; it needs a computer and the exact command `adb shell dpm set-device-owner dev.learninghub.app/dev.learninghub.app.MaxDeviceAdminReceiver` on a device with no accounts; the native call `focus_android_provision_status` returns `{packageName, isDeviceOwner, isLockTaskPermitted}`; it returns null off Android or on an old shell, and the wizard then shows the command with an 'unknown state' note, never a false 'provisioned'.
  2. Verified in `lock-task.ts`: Tier 1 pins the foreground to the session's allowlisted packages through `focus_android_start_lock_task`; it returns null when not Android, when not owner, when the list is empty or on failure, and the caller shows the Tier 2 path instead of retrying; `stopLockTask` is idempotent.
  3. Verified in `accessibility-watcher.ts`: Tier 2 is an accessibility service that is armed per session with `focus_android_set_watch_state(active, packages)` and cleared at session end; the result is `{active, watcherConnected}`; opening system accessibility settings is a separate call.
  4. Verified in `max_focus_accessibility.xml`: event type `typeWindowStateChanged` only, `canRetrieveWindowContent="false"`, feedback type generic.
  5. Rule: the lock screen states the tier in words: 'Strong lock (Device Owner)', 'Watcher lock (accessibility)', or 'Soft lock'; the state is never shown by color alone.
  6. Rule: if the watcher service is off while a Tier 2 session is armed, the screen says 'Watcher is off, the lock is soft' and offers Open settings.
  7. Rule: the emergency dialer is always allowed in both tiers (see MFD-003).
  8. Rule: all native calls are wrapped so a failure returns null and the UI shows a plain sentence, never a stack.
- **Data:** `DeviceOwnerStatus {packageName, isDeviceOwner, isLockTaskPermitted}`, `WatchStateResult {active, watcherConnected}`, `LockTaskStartResult {active: true, packages}` (verified).
- **API and events:** Tauri commands `focus_android_provision_status`, `focus_android_start_lock_task`, `focus_android_stop_lock_task`, `focus_android_set_watch_state`, `focus_android_open_accessibility_settings` (called, verified by the bridge files).
- **UI:** Tier label, setup wizard with the copyable command, watcher off warning.
- **Repo placement:** `packages/core/src/apps/web/src/platform/*.ts (exist).ts` (new), tests `packages/core/tests/*.ts (exist).test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] On a non owner device startLockTask returns null and the UI shows the watcher path.
  - [ ] The wizard shows the exact command with a copy button and an unknown state when status is null.
  - [ ] The tier label is a text.
  - [ ] With the watcher off the screen says the lock is soft.
  - [ ] Stop is safe to call twice.
- **Test plan:** Tests (new, with the Tauri invoke mocked): `lock_task_null_off_android`, `lock_task_null_empty_packages`, `lock_task_null_on_failure_routes_to_tier2`, `stop_lock_task_idempotent`, `provision_status_null_shows_unknown`, `adb_command_exact_string`, `tier_label_text`, `watcher_off_soft_lock_message`. Existing core tests: `packages/core/tests/focus-lock-tiers.test.ts` and `packages/core/tests/focus-fallback-proof.test.ts` exist (names only, not read in full).
- **Sources:** `apps/web/src/platform/accessibility-watcher.ts`, `apps/web/src/platform/lock-task.ts`, `apps/web/src/platform/device-owner.ts`, `apps/web/src/components/MaxFocusDisclosures.tsx`, `apps/native/src-tauri/gen/android/app/src/main/res/xml/max_focus_accessibility.xml` and `packages/core/src/focus-lock/index.ts` (read).
- **Baseline:** `[~]` the three bridges and the accessibility config exist (verified by reading); the tier label, the soft lock warning and the bridge tests are `[ ]`.
- **Arabic and RTL:** Wizard and labels exist in Arabic; the adb command stays left to right inside right to left text.

### MFD-002 Disclosure screens before permission jumps
- **Parent / sub-features:** MFD-001.
- **What it does:** Two disclosure screens exist; the spec records what they say and what must be checked against the platform's real rules, because the source comments claim compliance that has not been verified here.
- **Rules and edge cases:**
  1. Verified in `MaxFocusDisclosures.tsx`: it returns nothing unless `accessibilityWatcherSupported()` (Tauri on Android); it exports `AccessibilityDisclosureContent` and `DeviceAdminDisclosureContent`, each with three paragraphs: what it does, what it never does, when it acts and how to revoke.
  2. Verified content: the watcher sees which app comes to the foreground and brings the app back when a non allowlisted app appears; it cannot read screen content; it acts only during an active session; revocation is in system accessibility settings. Device admin: shows the persistent session notification and, on Device Owner devices, can block uninstall and pin the screen; no wipe, no location, no data reading; revocation in system settings, Security, Device admin apps.
  3. Note: the code comments describe these screens as meeting store policy and call a rule a law; that is a claim in the repo, not checked here. Before release the text is reviewed against the store's current accessibility API declaration rules (open item, unverified).
  4. Rule: the disclosure is shown before `openAccessibilitySettings()` is called and the call needs an explicit button press labeled 'I understand, open settings'; the app never opens settings unasked.
  5. Rule: acknowledgement is stored with the date; the disclosure is shown again when the text version changes.
  6. Rule: each disclosure has a screen reader order: heading, three labeled paragraphs, then the button; the three labels ('What this permission does', 'What it can never read', 'When it acts') are real headings or strong labels.
  7. Rule: the text must stay true to the XML: if the service ever asks for content access the text and the review change in the same change.
  8. Rule: the app works without the permission; declining shows 'Soft lock' and nothing nags more than once per session.
- **Data:** Acknowledgement `{kind: 'accessibility'|'device_admin', textVersion, at}` (proposal, device local).
- **API and events:** Callbacks `onAccessibilityAcknowledged`, `onDeviceAdminAcknowledged` (exist).
- **UI:** Callout style disclosure with icon, three paragraphs, one button, revoke path text.
- **Repo placement:** `packages/core/src/apps/web/src/components/MaxFocusDisclosures.tsx (exists).ts` (new), tests `packages/core/tests/MaxFocusDisclosures.tsx (exists).test.ts` (new)
- **Dependencies:** MFD-001
- **Acceptance:**
  - [ ] Settings are not opened before the button press.
  - [ ] The disclosure reappears when its version changes.
  - [ ] Declining leaves the app usable with Soft lock.
  - [ ] A test fails if the XML sets content access to true while the text says never.
  - [ ] A screen reader reads headings in order.
- **Test plan:** Tests (new): `settings_not_opened_before_press`, `ack_stored_with_version`, `version_change_reshows`, `decline_soft_lock_no_repeat_nag`, `xml_content_access_false_matches_text` (reads the XML file), `disclosure_hidden_when_unsupported`, `heading_order`.
- **Sources:** `apps/web/src/platform/accessibility-watcher.ts`, `apps/web/src/platform/lock-task.ts`, `apps/web/src/platform/device-owner.ts`, `apps/web/src/components/MaxFocusDisclosures.tsx`, `apps/native/src-tauri/gen/android/app/src/main/res/xml/max_focus_accessibility.xml` and `packages/core/src/focus-lock/index.ts` (read).
- **Baseline:** `[~]` both disclosure contents exist (verified); acknowledgement storage, the XML consistency test and the policy review are `[ ]`.
- **Arabic and RTL:** Disclosure text exists in Arabic and is reviewed by a native reader.

### MFD-003 Emergency access and system allowlist
- **Parent / sub-features:** MFD-001, FNL-001.
- **What it does:** A lock must never block an emergency call; the core already guarantees it, and the spec records the exact behavior.
- **Rules and edge cases:**
  1. Verified in `packages/core/src/focus-lock/index.ts`: `SYSTEM_ALLOWED_APPS` has 11 Windows entries (explorer.exe, learning-hub.exe, chrome.exe, shellexperiencehost.exe, startmenuexperiencehost.exe, searchhost.exe, textinputhost.exe, lockapp.exe, ctfmon.exe, dwm.exe, taskmgr.exe); there is no Android package in the list, so the emergency dialer rule for Android depends on `mergeAllowlists` adding it (comment in `lock-task.ts` says the dialer package must be part of the list); the Android dialer package name is not in this constant (gap).
  2. Verified in the tests of `packages/core/tests/focus-lock-emergency.test.ts` (names): 'keeps the dialer reachable even with an empty user allowlist', 'unions user apps with the system set, normalized and deduplicated', 'never lets corruption or a hostile allowlist remove system apps', 'isAppAlwaysAllowed matches system packages across case/suffix forms', 'normalizeAppName lowercases, trims and strips .exe'.
  3. Gap: the system list contains `chrome.exe` and `taskmgr.exe`, which lets a user leave the lock through a browser or kill the lock; whether that is intended is an open product question (not decided here).
  4. Rule: Android adds the system dialer, emergency and settings packages to the system list through the platform resolver (the package names come from the OS default dialer query, unverified).
  5. Rule: a visible Emergency button on the lock screen opens the dialer and is the first item in tab order; it needs no PIN.
  6. Rule: leaving the lock for an emergency is logged as `emergency` without the number dialed.
  7. Rule: PIN exit needs a written reason (verified copy in the engaged notification) and has no typing time limit (see TMP rows).
- **Data:** Constant `SYSTEM_ALLOWED_APPS` (verified); proposed Android list resolved at runtime.
- **API and events:** `mergeAllowlists`, `isAppAlwaysAllowed`, `normalizeAppName` (exist).
- **UI:** Emergency button, tile in the allowlist screen (`EmergencyDialerTile.tsx` exists).
- **Repo placement:** `packages/core/src/packages/core/src/focus-lock/index.ts, apps/web/src/components/EmergencyDialerTile.tsx (exist).ts` (new), tests `packages/core/tests/EmergencyDialerTile.tsx (exist).test.ts` (new)
- **Dependencies:** MFD-001, FNL-001
- **Acceptance:**
  - [ ] With an empty user list the dialer is still reachable.
  - [ ] A hostile list cannot remove system apps.
  - [ ] The Emergency button is first in tab order and needs no PIN.
  - [ ] The log has no phone number.
  - [ ] An Android dialer package is part of the merged list.
- **Test plan:** Existing tests as named above (`packages/core/tests/focus-lock-emergency.test.ts`, names read). New: `android_dialer_in_merged_list`, `emergency_button_first_tab`, `emergency_no_pin`, `emergency_log_has_no_number`, `pin_exit_requires_reason`.
- **Sources:** `apps/web/src/platform/accessibility-watcher.ts`, `apps/web/src/platform/lock-task.ts`, `apps/web/src/platform/device-owner.ts`, `apps/web/src/components/MaxFocusDisclosures.tsx`, `apps/native/src-tauri/gen/android/app/src/main/res/xml/max_focus_accessibility.xml` and `packages/core/src/focus-lock/index.ts` (read).
- **Baseline:** `[~]` the system list and merge guarantee have tests on Windows names (verified); the Android package list, the button order and the log rule are `[ ]`.
- **Arabic and RTL:** Emergency text exists in Arabic.
