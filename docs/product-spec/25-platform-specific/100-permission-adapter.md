# 25. Platform: permission adapter module as implemented

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the shipped permission glue `apps/web/src/platform/permissions.ts` (302 lines), the only module that talks to OS and browser permission APIs. Feature entries elsewhere in this folder consume the pure catalog from `@learning-hub/core/permissions` through this adapter. Every baseline below was read in code.

### PLAT-926 Permission detection honesty

- **Parent / sub-features:** PLAT-000; design-level matrix in 09-permission-matrix.md and PLAT-140..147.
- **What it does:** `detectPermissions()` builds a snapshot of every catalog permission on the current device for the Permission Center. It classifies the runtime as web, android, ios or desktop (Tauri presence plus user-agent sniff, since no platform API exists), probes each permission through the right API, and degrades safely when a probe fails. It never throws.
- **Rules and edge cases:**
  1. A permission whose catalog definition does not list the current platform reports `unsupported`; no probe runs for it.
  2. `exact_alarms` and `battery_optimization` have no JavaScript query surface, so they resolve to `manual` on their platform and `unsupported` elsewhere; the code never fabricates a `granted` for them.
  3. A failing probe degrades only that one permission (to `undetermined` when the catalog says the status is queryable, else `manual`), so one broken API cannot blank the Permission Center.
  4. Notification status comes from the Tauri notification plugin inside the shell (`isPermissionGranted`, dynamic-imported, with a web-API fallback when the plugin is missing) and from `Notification.permission` on the web, mapping `default` to `undetermined`.
  5. Push status requires both the notification permission granted and an active push subscription; inside Tauri it reports `unsupported` because delivery goes through the OS, not web push.
  6. Re-detection triggers on window focus and visibility change (`onPermissionsMaybeChanged`), because the user may have flipped the permission in OS settings while the app was backgrounded; the returned unsubscribe function must be called by the consumer.
- **Data:** snapshot type `PermissionSnapshot` from `@learning-hub/core/permissions`; no schema change; no persistence of statuses.
- **API and events:** no routes; `onPermissionsMaybeChanged` is the only subscription.
- **UI:** Permission Center and settings summaries render the snapshot; states per permission: granted, denied, undetermined, manual, unsupported.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (`detectPermissions` line 73, `tauriNotificationStatus` near line 96, `currentPlatform` near line 35, `onPermissionsMaybeChanged` near line 280); catalog in `packages/core/src/permissions/index.ts`.
- **Dependencies:** PLAT-140, PLAT-141, PLAT-734; DISC-356 for the never-synced rule's sync-side enforcement.
- **Acceptance:**
  - [ ] `detectPermissions()` resolves (never rejects) even with every probe forced to throw.
  - [ ] `exact_alarms` never reports `granted` from detection.
  - [ ] Off-platform permissions report `unsupported` without any API call.
  - [ ] Flipping a permission in OS settings and refocusing the window updates the snapshot.
  - [ ] Push reports `granted` only when both notification permission and subscription exist.
- **Test plan:** unit tests with stubbed `Notification`, service worker and dynamic import; focus-event test with a fake listener.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/web/src/platform/permissions.ts`.
- **Arabic and RTL:** Permission Center strings localize; no direction-specific behavior.

### PLAT-927 Permission request flow as shipped

- **Parent / sub-features:** PLAT-926; prompt timing rules in PLAT-149 and PLAT-181.
- **What it does:** `requestPermission(id)` asks the OS or browser for one permission and returns the resulting status. The flow is uniform across runtimes: platform check first, real prompt second, honest result always. Manual capabilities can never prompt.
- **Rules and edge cases:**
  1. A permission that does not list the current platform, or whose catalog entry says it cannot request, returns `unsupported` without touching any API.
  2. On Tauri, notifications go through the plugin: an already-granted check short-circuits to `granted`, otherwise `requestPermission()` maps to `granted` or `denied`; a missing plugin returns `denied`, never a fabricated status.
  3. On the web, an already-decided notification permission (`granted` or `denied`) returns as-is without re-prompting; a thrown request returns `denied`.
  4. `push` requests ride on the notification permission by design: requesting push resolves to requesting notifications, while the subscription step itself lives in `subscribeToPush` (`apps/web/src/platform/pwa.ts`).
  5. The adapter never decides when to ask: timing, education and fatigue guards live in the catalog and Permission Center layer (PLAT-149), keeping the request function a pure mechanism.
- **Data:** none; statuses only.
- **API and events:** no routes.
- **UI:** the prompt is the OS or browser surface; the Permission Center shows the returned status after the flow.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (`requestPermission` near line 110); push subscription in `apps/web/src/platform/pwa.ts` (`subscribeToPush`).
- **Dependencies:** PLAT-149, PLAT-181, PLAT-926.
- **Acceptance:**
  - [ ] Manual capabilities return `unsupported` and never invoke a prompt API.
  - [ ] A second request after a web `denied` returns `denied` without re-prompting.
  - [ ] Requesting push never creates a subscription; it only resolves the notification permission.
  - [ ] A missing Tauri notification plugin yields `denied`, not an exception.
- **Test plan:** unit tests per runtime branch with stubbed plugin and Notification APIs; manual script on a real Android shell build.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/web/src/platform/permissions.ts`.
- **Arabic and RTL:** OS prompts follow the device locale; app-side copy localizes.

### PLAT-928 Local notification delivery and test message

- **Parent / sub-features:** PLAT-926; reminder pipeline rules in 13-notifications.md.
- **What it does:** Two helpers deliver one-off local notifications outside the reminder pipeline: `deliverLocalNotification` (bell opt-in and similar single messages) and `sendTestNotification` (the settings screen's verify-it-works button). Both return whether the OS accepted the notification; neither assumes permission.
- **Rules and edge cases:**
  1. Both helpers check granted status first and return false without calling the OS when permission is missing or the platform cannot deliver.
  2. `deliverLocalNotification` supports `tag` (notifications sharing a tag replace each other, keeping one persistent session-running toast instead of stacking, per the code's M2-31 reference) and `requireInteraction` (web hint to keep the toast until dismissed).
  3. Web delivery uses the page icon `/icons/icon-192.png`; Tauri delivery goes through the notification plugin; any exception returns false.
  4. `sendTestNotification` exists because a granted status alone does not prove delivery; its copy states how reminders and timer alerts will reach the user, and on the web clicking it focuses the window.
  5. These helpers are for one-off messages only; scheduled review reminders flow through `apps/web/src/platform/reminders.ts`, never through these functions.
- **Data:** none; no persistence.
- **API and events:** no routes.
- **UI:** Permission Center test button; bell opt-in toast; failure state tells the user the OS did not accept the notification.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (`deliverLocalNotification` near line 165, `sendTestNotification` near line 205); reminder pipeline `apps/web/src/platform/reminders.ts`.
- **Dependencies:** PLAT-926, PLAT-927.
- **Acceptance:**
  - [ ] Calling either helper without permission returns false and posts nothing.
  - [ ] Two notifications with the same tag never stack.
  - [ ] The test notification reports false when the OS rejects it.
  - [ ] No reminder-pipeline message routes through these helpers.
- **Test plan:** unit tests with stubbed plugin and Notification constructor; manual verification of the tag replacement on a desktop browser.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/web/src/platform/permissions.ts`.
- **Arabic and RTL:** notification copy localizes; no direction-specific behavior.

### PLAT-929 Device-local permission ask preferences

- **Parent / sub-features:** PLAT-926; fatigue guard design in PLAT-149.
- **What it does:** The user's prompt decisions (`ask_now`, `later`, `never`) and last-asked timestamps are stored in `localStorage` under `lh-permission-prefs`, on this device only. They drive when the Permission Center nudges again, and they are deliberately excluded from sync so one device's "never" cannot silence another.
- **Rules and edge cases:**
  1. The storage key is exactly `lh-permission-prefs`; the payload parses through `parsePermissionPrefs` from the core catalog, and corrupt JSON degrades to empty defaults instead of throwing.
  2. Writes are fire-and-forget safe: a storage failure (private-mode quota) leaves the UI working without persistence, by design per the code comment.
  3. `recordPermissionDecision` applies one decision through the catalog's `withDecision` (which owns throttle timestamps) and persists the result.
  4. `resetPermissionPrefs` re-arms guidance from the Permission Center: a `never` becomes ask-again with a fresh throttle, not a permanent mute.
  5. Server rendering (`window` undefined) reads and writes no-op with defaults, so SSR never touches storage.
  6. Because the store is device-local, it joins the same protection class as DISC-355: backup and sync payloads must never include it.
- **Data:** `localStorage['lh-permission-prefs']` holding `{ decisions, lastAskedAt }` per the core catalog types; no schema change; no migration.
- **API and events:** no routes; consumed by the Permission Center components.
- **UI:** Permission Center nudge banner and per-permission ask controls; reset control re-arms guidance.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (`getPermissionPrefs`, `savePermissionPrefs`, `recordPermissionDecision`, `resetPermissionPrefs` near lines 245-270); catalog logic in `packages/core/src/permissions/index.ts`.
- **Dependencies:** PLAT-149, PLAT-926; DISC-355.
- **Acceptance:**
  - [ ] A corrupted `lh-permission-prefs` value reads as defaults without an error.
  - [ ] Decisions never appear in a backup or sync payload.
  - [ ] A storage write failure does not break the Permission Center.
  - [ ] Reset after `never` re-arms with a fresh throttle timestamp.
  - [ ] SSR renders without touching localStorage.
- **Test plan:** unit tests with stubbed localStorage (corrupt value, quota error, undefined window); sync-payload audit asserting the key's absence.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/web/src/platform/permissions.ts`.
- **Arabic and RTL:** nudge copy localizes; no direction-specific behavior.
