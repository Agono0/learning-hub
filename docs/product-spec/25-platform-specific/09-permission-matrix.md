# 25. Platform-specific: permission matrix per platform

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per permission the product touches, with per-platform rules, validation and denial states. The existing catalog is `packages/core/src/permissions/index.ts` (ids: `notifications`, `push`, `exact_alarms`, `battery_optimization`) with the adapter in `apps/web/src/platform/permissions.ts`. New permissions extend that catalog. The adapter never reports a status it cannot query (existing rule: manual or unsupported, never fabricated).

### PLAT-140 Notifications permission, per platform

- **Parent / sub-features:** PLAT-003.
- **What it does:** Local reminders need the notifications permission, handled identically in the UI and differently per platform underneath.
- **Rules and edge cases:**
  1. Catalog id `notifications` ships on web, android, ios and desktop (existing).
  2. Web: `Notification.requestPermission()`; a blocked site setting shows browser-specific recovery copy (PLAT-085).
  3. Android 13+: runtime prompt through the Tauri plugin; denial with do-not-ask-again routes to system settings (existing manual path pattern).
  4. iOS: one-shot system prompt; later changes only in system Settings, reached by the deep link.
  5. Desktop (macOS): one-shot prompt, recovery in System Settings; Linux depends on the notification daemon (PLAT-065).
  6. Denied state: reminders become in-app badges with a visible banner, never silent loss (PLAT-003 rule 4).
- **Data:** Snapshot `notifications: granted|denied|prompt|manual|unsupported` (existing model).
- **API and events:** `requestPermission('notifications')`, `onPermissionsMaybeChanged` (existing).
- **UI:** Permission Center row with per-platform action.
- **Repo placement:** `packages/core/src/permissions/index.ts`, `apps/web/src/platform/permissions.ts`, `reminders.ts` (existing).
- **Dependencies:** PLAT-003.
- **Acceptance:**
  - [ ] Each platform's denial path reaches its system settings.
  - [ ] Denial never drops a reminder silently.
- **Test plan:** Per-platform permission walkthrough matrix.
- **Sources:** `packages/core/src/permissions/index.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Permission copy localized; system UI follows the OS locale.

### PLAT-141 Push permission and subscription lifecycle

- **Parent / sub-features:** PLAT-140.
- **What it does:** Web push is a separate catalog entry (`push`, existing) because it needs both notification permission and a push subscription.
- **Rules and edge cases:**
  1. Push resolves to granted only when permission is granted and a subscription exists (existing `isPushSubscribed` check).
  2. Push is web-only in the catalog today (existing); native shells use local notifications (PLAT-140).
  3. Subscription rotation by the browser is detected at launch and re-stored server-side (new rule).
  4. Sign-out removes the subscription locally and server-side (PLAT-083 rule 5).
  5. Subscriptions are device-local credentials (LSYN-011).
- **Data:** `push_subscriptions` (existing, device-local).
- **API and events:** `subscribeToPush`, `isPushSubscribed` (existing).
- **UI:** Push row in the Permission Center, separate from notifications.
- **Repo placement:** `apps/web/src/platform/pwa.ts` (existing).
- **Dependencies:** PLAT-083, PLAT-140.
- **Acceptance:**
  - [ ] Revoked notification permission drops push to non-granted at next check.
  - [ ] A rotated subscription is restored without user action.
- **Test plan:** Subscription lifecycle e2e.
- **Sources:** `apps/web/src/platform/pwa.ts` (existing code).
- **Baseline:** [x] Exists; rotation handling is [ ].
- **Arabic and RTL:** Row copy localized.

### PLAT-142 Exact alarms (Android)

- **Parent / sub-features:** PLAT-003.
- **What it does:** Precise reminder times on Android need the exact-alarms capability; without it, reminders degrade to inexact windows with the user's knowledge.
- **Rules and edge cases:**
  1. Catalog id `exact_alarms` (existing); its status is not queryable from JS and resolves to `manual` on Android, `unsupported` elsewhere (existing adapter rule).
  2. The manual path opens the system Alarms and reminders settings screen (new deep link; platform behavior).
  3. Without exact alarms, reminder dispatch uses inexact scheduling and the Permission Center says reminders may be delayed (new honest copy).
  4. The setting re-checks on app resume (`onPermissionsMaybeChanged`, existing).
- **Data:** Status `manual` (existing).
- **API and events:** None.
- **UI:** Permission Center row with the settings deep link.
- **Repo placement:** `packages/core/src/permissions/index.ts`, `apps/web/src/platform/permissions.ts` (existing).
- **Dependencies:** PLAT-003.
- **Acceptance:**
  - [ ] The row never claims granted without platform proof.
  - [ ] The deep link lands on the right settings screen.
- **Test plan:** Manual walkthrough on Android 12 to 14.
- **Sources:** `packages/core/src/permissions/index.ts`, `apps/web/src/platform/permissions.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Row and delay copy localized.

### PLAT-143 Battery optimization exemption (Android)

- **Parent / sub-features:** PLAT-003.
- **What it does:** Reliable reminders may need the battery-optimization exemption; the app asks for it only as a manual, explained step.
- **Rules and edge cases:**
  1. Catalog id `battery_optimization` (existing); status resolves to `manual` on Android, `unsupported` elsewhere (existing rule).
  2. The ask explains what changes (reminders fire on time) and what it costs (battery), with a direct settings link (new copy rule).
  3. The app never requires the exemption: without it, reminders degrade to the inexact path (PLAT-142) and the app says so.
  4. Discovery and sync never justify the exemption; only reminders do (scope rule).
- **Data:** Status `manual` (existing).
- **API and events:** None.
- **UI:** Permission Center row with cost-and-benefit copy.
- **Repo placement:** `packages/core/src/permissions/index.ts`, `apps/web/src/platform/permissions.ts` (existing).
- **Dependencies:** PLAT-142.
- **Acceptance:**
  - [ ] The app is fully usable with the exemption denied.
  - [ ] The ask copy names the cost.
- **Test plan:** Manual walkthrough; copy review.
- **Sources:** `packages/core/src/permissions/index.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Ask copy localized and reviewed for tone.

### PLAT-144 Camera permission (QR pairing and capture scanning)

- **Parent / sub-features:** PLAT-001. New catalog id (proposal: `camera`).
- **What it does:** The camera is used for QR pairing scans (DISC-033) and document capture; nothing else.
- **Rules and edge cases:**
  1. The camera permission is requested in context: opening the QR scanner or the capture scanner, never at install (new rule, consistent with the in-context pattern).
  2. Denial falls back to the typed pairing code or manual entry, with the scanner greyed out and the reason shown.
  3. No photo or video is stored unless the user confirms the capture (new rule).
  4. Camera frames for scanning are processed in memory and never written to disk or synced (new rule).
  5. Platform notes: Android runtime permission; iOS usage description string required (`new` entry in the bundle); web uses getUserMedia with its own prompt and HTTPS requirement.
- **Data:** Catalog status per platform (`new` id).
- **API and events:** None.
- **UI:** Scanner screens with fallback links.
- **Repo placement:** `packages/core/src/permissions/index.ts` (existing, add id), scanner UI (`new`).
- **Dependencies:** DISC-033.
- **Acceptance:**
  - [ ] Denial offers the typed fallback in one tap.
  - [ ] No frame persists after scanning (code audit).
- **Test plan:** Permission walkthrough per platform; storage audit.
- **Sources:** Our design; in-context pattern from `packages/core/src/permissions/index.ts` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Scanner copy localized.

### PLAT-145 Local network permission (iOS, iPadOS, macOS 15+)

- **Parent / sub-features:** PLAT-020. New catalog id (proposal: `local_network`). Related: DISC-026.
- **What it does:** Local discovery on Apple platforms needs the local network privilege; the app models its three states and every edge case documented in the research.
- **Rules and edge cases:**
  1. States: undetermined, allowed, denied (DISC-026); the first foreground local operation triggers the system alert.
  2. The system may deny before the user answers; operations wait for connectivity or retry (DISC-026 rule 4).
  3. Background triggers are forbidden: a background attempt is denied without recording, so discovery starts only in the foreground (DISC-026 rule 7).
  4. Recovery is the Settings deep link; MDM cannot preset the state (research).
  5. Platforms without the model (Android, Windows, Linux, web) report `unsupported` for this id, never granted.
- **Data:** Snapshot value from the bridge (`new`).
- **API and events:** `requestPermission('local_network')` (`new` adapter branch).
- **UI:** Permission Center row; Nearby sheet Denied state (DISC-010).
- **Repo placement:** `packages/core/src/permissions/index.ts` (add id), `apps/web/src/platform/local-network.ts` (`new`).
- **Dependencies:** DISC-026, DISC-027, DISC-028.
- **Acceptance:**
  - [ ] Non-Apple platforms report `unsupported`.
  - [ ] Denial routes to the Denied state with the deep link.
- **Test plan:** On-device matrix (simulator cannot test it, DISC-030).
- **Sources:** `../research/local-discovery-sync-08.md` section 8 (summarized; verified retrieval).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Usage description and row copy localized (DISC-027).

### PLAT-146 Nearby devices and Bluetooth permissions (Android)

- **Parent / sub-features:** PLAT-001. New catalog id (proposal: `nearby_devices`). Related: DISC-021, DISC-016.
- **What it does:** BLE scanning, advertising and connecting, plus Wi-Fi Direct on Android 13+, need the nearby-devices runtime permissions; the app models them as one row with version-specific detail.
- **Rules and edge cases:**
  1. Android 12+: `BLUETOOTH_SCAN`, `BLUETOOTH_ADVERTISE`, `BLUETOOTH_CONNECT` are runtime; the system shows one Nearby devices dialog for the group (DISC-021).
  2. Android 13+ Wi-Fi Direct adds `NEARBY_WIFI_DEVICES` with the `neverForLocation` flag rule (DISC-016).
  3. Android 11 and lower fall back to `BLUETOOTH` plus location permission (DISC-021 rule 5); the row explains why location is involved on old versions.
  4. Denial disables BLE and Wi-Fi Direct transports only; LAN keeps working (DISC-016 rule 5).
  5. The Companion Device Manager alternative (Android 8+) is offered when the user refuses the permission set (DISC-021 rule 6).
- **Data:** Snapshot value per transport.
- **API and events:** `requestPermission('nearby_devices')` (`new` branch).
- **UI:** Permission Center row with per-version explanation.
- **Repo placement:** `packages/core/src/permissions/index.ts` (add id), bridges `apps/web/src/platform/ble.ts`, `wifi-direct.ts` (`new`).
- **Dependencies:** DISC-016, DISC-021.
- **Acceptance:**
  - [ ] The manifest set matches the version matrix in DISC-021.
  - [ ] Denial degrades transports independently.
- **Test plan:** Emulator matrix across API 29 to 34.
- **Sources:** `../research/local-discovery-sync-08.md` sections 6.1 and 7.1 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation copy localized.

### PLAT-147 Microphone permission (voice capture)

- **Parent / sub-features:** PLAT-001. New catalog id (proposal: `microphone`). Related: area 17 capture.
- **What it does:** Voice notes and audio capture need the microphone permission, requested only when the user starts a recording.
- **Rules and edge cases:**
  1. Request in context on the first record tap, never at install (new rule).
  2. Denial keeps voice capture off with the reason shown; text capture is unaffected.
  3. A recording indicator is always visible while recording (platform plus in-app, new rule).
  4. Audio is stored locally and follows the same sync and backup rules as other content; no audio leaves the device unencrypted (LSYN-003).
  5. Platform notes: Android runtime permission; iOS usage description; web getUserMedia with HTTPS.
- **Data:** Catalog status per platform (`new` id).
- **API and events:** None.
- **UI:** Record button with permission states.
- **Repo placement:** `packages/core/src/permissions/index.ts` (add id), capture UI (`new`).
- **Dependencies:** PLAT-003.
- **Acceptance:**
  - [ ] Denial never breaks text capture.
  - [ ] The indicator shows during every recording.
- **Test plan:** Permission walkthrough per platform.
- **Sources:** Our design; pattern from the existing catalog.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Permission copy localized.

### PLAT-148 Photos and media access (attachments)

- **Parent / sub-features:** PLAT-001. New catalog id (proposal: `media_library`).
- **What it does:** Attaching images or media uses the system pickers, which need no broad library permission on modern platforms; the app never asks for full-library access.
- **Rules and edge cases:**
  1. Android 13+: the photo picker needs no permission; older versions use the document picker (PLAT-012), still no broad permission (new rule).
  2. iOS: the system picker needs no permission; limited-library mode is respected when the user chose it (new rule).
  3. The app never requests `READ_MEDIA_*` or full photo library access (hard rule).
  4. Picked media is copied into app storage; the original stays untouched.
  5. A picked item that later becomes inaccessible (revoked URI) re-prompts instead of erroring (PLAT-012 rule 4).
- **Data:** Attachment rows (existing).
- **API and events:** None.
- **UI:** System pickers only.
- **Repo placement:** Picker bridges (`new`), capability notes in `apps/native` manifests (`new`).
- **Dependencies:** PLAT-012.
- **Acceptance:**
  - [ ] The manifest declares no media read permission.
  - [ ] Limited-library mode on iOS works.
- **Test plan:** Manifest lint; picker matrix per platform.
- **Sources:** Our design; `apps/native/src-tauri/capabilities/default.json` minimal intent (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Picker-adjacent copy localized.

### PLAT-149 Permission prompt timing and fatigue guard

- **Parent / sub-features:** PLAT-003.
- **What it does:** The app decides when to ask, so users are not prompt-bombed: each permission has a context, a snooze memory and a hard stop after repeated denials.
- **Rules and edge cases:**
  1. Prompt preferences are device-local in localStorage `lh-permission-prefs` and never synced (existing `permissions.ts`).
  2. Decisions are recorded through `recordPermissionDecision` (existing); a denied permission waits a cooling period (proposal: 7 days) before any in-app re-ask, and the system prompt itself is never re-fetched more often than the OS allows.
  3. `resetPermissionPrefs()` (existing) clears the memory from settings.
  4. A permission that was never requested in context shows a one-time explainer, not the raw system prompt (new rule).
  5. The Permission Center always offers the manual settings path regardless of prompt state.
- **Data:** `PermissionPromptPrefs` (existing).
- **API and events:** `getPermissionPrefs`, `savePermissionPrefs`, `recordPermissionDecision`, `resetPermissionPrefs` (existing).
- **UI:** Explainers, Permission Center.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (existing).
- **Dependencies:** Every PLAT-140..149 entry.
- **Acceptance:**
  - [ ] No permission prompts twice inside its cooling period.
  - [ ] Prefs never appear in a sync payload.
- **Test plan:** Unit tests on timing; sync exclusion test.
- **Sources:** `apps/web/src/platform/permissions.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Explainer copy localized.
