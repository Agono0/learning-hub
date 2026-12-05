# Platform Spec Entries - Platform B

**Status:** reachable - `apps/web/src/platform/accessibility-watcher.ts` exists and the import graph reaches it; `apps/web/tests/device-owner.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 164, file 2 of 3: the Max Focus bridges (accessibility watcher, device owner, lock task) plus PWA glue and the reminder dispatcher. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1800 Accessibility watcher bridge contract

What it does: Tier 2 accessibility watcher bridge (the file cites M2-12, recorded descriptively) - the webview side of the non-owner Max Focus fallback on Android. PRIVACY LAW (the file's own term, mirrored in MaxFocusDisclosures.tsx and the service config): the service reads window-TRANSITION events only - package names, never screen content (canRetrieveWindowContent="false"). The watch state is session-scoped and always cleared at session end.

Repo placement: `apps/web/src/platform/accessibility-watcher.ts` (58 lines, 'use client').

Rules:

- Window-transition events only; package names, never screen content.
- canRetrieveWindowContent stays false.
- Watch state is session-scoped and cleared at session end.

Acceptance:

- [x] Transition-only watcher bridge
- [x] Recorded privacy law and session scoping

Baseline: Implemented. Accessibility watcher bridge shipped.

Dependencies: lock-task PLAT-1802 (the Tier 1 this falls back from); isTauri from lib/transport.

Notes: The privacy constraints are recorded descriptively from the source header.

### PLAT-1801 Device owner bridge contract

What it does: Device Owner provisioning bridge (the file cites M2-10, recorded descriptively) - the webview side of Max Focus Tier 1 on Android. Provisioning CANNOT happen from the app: `dpm set-device-owner` runs over ADB from a computer, on a device with no accounts. The setup wizard shows the EXACT command (DEVICE_OWNER_ADB_COMMAND) with a copy button, and deviceOwnerStatus reports whether the device is already provisioned via the max-focus-android Kotlin plugin. Tier 1 enables Lock Task Mode (M2-11) and silent install sessions.

Repo placement: `apps/web/src/platform/device-owner.ts` (53 lines, 'use client').

Rules:

- Provisioning is ADB-only, never in-app.
- The wizard surfaces the exact command with a copy button.
- Status reads go through the max-focus-android Kotlin plugin.

Acceptance:

- [x] ADB-command surfacing with copy
- [x] Provisioning status bridge

Baseline: Implemented. Device owner bridge shipped.

Dependencies: accessibility-watcher PLAT-1800 (Tier 2 when unprovisioned); lock-task PLAT-1802 (what Tier 1 enables).

Notes: The honest setup path - show the command, never pretend the app can self-provision.

### PLAT-1802 Lock task bridge contract

What it does: Lock Task Mode bridge (the file cites M2-11, recorded descriptively) - the webview side of Max Focus Tier 1. Lock Task pins the Android foreground to the session's allowlisted packages (the strongest tier, Device Owner only; provisioning is M2-10's ADB flow). Tier 2 devices (not owner) fall back to the AccessibilityService watcher; the native side rejects Tier-1 commands there and the UI shows the fallback path, so this wrapper returns null instead of throwing.

Repo placement: `apps/web/src/platform/lock-task.ts` (57 lines, 'use client').

Rules:

- Tier 1 only: Device Owner required.
- On Tier 2 devices the wrapper returns null instead of throwing.
- The allowlist comes from the session (the user chose it), per the file's consent note.

Acceptance:

- [x] Null-instead-of-throw fallback semantics
- [x] Session-sourced allowlist

Baseline: Implemented. Lock task bridge shipped.

Dependencies: device-owner PLAT-1801; accessibility-watcher PLAT-1800.

Cross-references: PLAT-1072 pins the test file.

Notes: Calm sentinels again: capability absence is data for the UI, not an exception.

### PLAT-1803 PWA platform glue contract

What it does: PWA platform glue: service-worker registration (production only - the dev server's HMR and a caching SW fight each other), web-push subscription, and the focus-presentation helpers (fullscreen plus screen wake lock) for Max Focus on mobile.

Repo placement: `apps/web/src/platform/pwa.ts` (95 lines, 'use client').

Rules:

- registerServiceWorker no-ops off-window and outside production.
- Covers three concerns: SW registration, push subscription, focus presentation.

Acceptance:

- [x] Production-only SW registration
- [x] Push subscription and focus-presentation helpers

Baseline: Implemented. PWA platform glue shipped.

Dependencies: PLAT-1792 Platform permissions adapter contract (push permission).

Notes: The production-only guard exists because HMR and a caching service worker corrupt each other in dev.

### PLAT-1804 Reminder dispatcher contract

What it does: Client-side reminder dispatcher and scheduler. Runs periodically and on app visibility change: checks /api/reminders/plan, delivers notifications via the Tauri native plugin (or Web Notifications API), and logs delivery to /api/reminders/log.

Repo placement: `apps/web/src/platform/reminders.ts` (182 lines).

Rules:

- Trigger points: periodic timer plus app visibility change.
- Delivery path: Tauri native plugin, else Web Notifications.
- Every delivery is logged back to /api/reminders/log.
- Kind-to-channel mapping and default prefs come from core.

Acceptance:

- [x] Plan-check, deliver, log loop
- [x] Dual notification path (Tauri, Web)

Baseline: Implemented. Reminder dispatcher shipped.

Dependencies: DISC-1280 Tasks reminders collection route contract (the plan source family); core reminders (REMINDER_KIND_TO_CHANNEL, defaultNotificationPrefs); transport apiGet/apiSend.

Notes: The log call closes the loop: the server learns what actually reached the user.

---

_Batch 164, file 2 of 3. Entries PLAT-1800 through PLAT-1804. Sources: apps/web/src/platform heads (accessibility-watcher.ts, device-owner.ts, lock-task.ts, pwa.ts, reminders.ts), 2026-11-29._
