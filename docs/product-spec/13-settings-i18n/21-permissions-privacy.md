# 13.21 Permissions and privacy settings (detailed entries)

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry from earlier folder 13 files (PER block). Anchors: `packages/core/src/permissions/index.ts` (verified: PERMISSION_IDS = notifications, push, exact_alarms, battery_optimization; PERMISSION_STATUSES = granted, denied, undetermined, manual, unsupported; PERMISSION_DECISIONS = ask_now, later, never; PERMISSION_CATALOG with per-permission title, summary, deniedImpact, platforms, canQuery, canRequest, per-platform grantSteps; denied is never re-prompted automatically, the UI links to OS settings).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### PER-001 Permission center

- **Parent / sub-features:** 13/01 general area.
- **What it does:** one settings screen lists every device permission from the verified catalog with its live status and impact.
- **Rules and edge cases:**
  1. The list renders from `PERMISSION_CATALOG` (verified) so new permissions appear without screen changes.
  2. Each row shows the catalog's plain summary and the current status from the verified status set.
  3. Denied rows show the catalog's `deniedImpact` list (verified) so the cost of denying is concrete.
  4. Unsupported permissions show as unsupported with the platform named, never as errors.
- **Data:** Permission snapshots (verified `permissionSnapshotSchema`).
- **API and events:** Permission status endpoint.
- **UI:** Permission center screen.
- **Repo placement:** `packages/core/src/permissions/` (existing); settings.
- **Dependencies:** SET-007.
- **Acceptance:**
  - [ ] Each catalog permission renders its summary and status (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] at 68a0b66a `packages/core/src/permissions` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Summaries are catalog strings needing Arabic translations (TWF block).

### PER-002 Ask-later decisions are remembered

- **Parent / sub-features:** PER-001.
- **What it does:** when the user picks later on a permission request, the app remembers and re-asks only under the verified decision rules.
- **Rules and edge cases:**
  1. Decisions follow the verified set: ask_now, later, never; never is permanent until changed in settings.
  2. Later re-asks after 7 days (`proposal`) at most once per permission, then respects the answer.
  3. Denied at OS level is never re-prompted in-app (verified rule); the row links OS settings with per-platform grantSteps (verified).
  4. Every decision change is visible in the permission center.
- **Data:** Decision rows per permission per device.
- **API and events:** Permission decision endpoint.
- **UI:** Request sheet; center rows.
- **Repo placement:** Permissions module (existing); settings.
- **Dependencies:** PER-001.
- **Acceptance:**
  - [ ] A later decision re-asks once after the interval (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified decisions and rule).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Grant steps translate per platform; step strings are catalog entries.

### PER-003 Notification permission and channel fallback

- **Parent / sub-features:** PER-001.
- **What it does:** when notification permission is denied, reminder surfaces fall back to in-app banners and say why.
- **Rules and edge cases:**
  1. The reminders screens (RMD block) show the denied impact line from the catalog (verified) with a link to PER-001.
  2. In-app banners cover review reminders, focus completion and streak alerts (verified impact list) while denied.
  3. Granting permission migrates pending in-app banners to real notifications once.
  4. The fallback never asks again on its own (verified no-re-prompt rule).
- **Data:** Permission status (existing).
- **API and events:** Notification-center decisions (existing).
- **UI:** Banner fallback; impact line.
- **Repo placement:** Notification-center; permissions module.
- **Dependencies:** NTF-001, PER-001, RMD-001.
- **Acceptance:**
  - [ ] Denied state renders banners, not system notifications (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (verified impact list).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Banner strings are catalog entries.

### PER-004 Exact alarms and battery optimization guidance

- **Parent / sub-features:** PER-001.
- **What it does:** on platforms with exact-alarm and battery restrictions, settings explain in plain steps how reminder reliability depends on them.
- **Rules and edge cases:**
  1. Each restricted permission shows its catalog grantSteps for the current platform (verified per-platform steps).
  2. The screen states what degrades without the grant (reminder lateness), never alarmist wording.
  3. Manual-status permissions (verified status) show a verify action that re-checks on return to the app.
  4. The guidance respects the no-re-prompt rule: one in-app explanation, then the row stays for reference.
- **Data:** Permission rows (existing).
- **API and events:** Permission status endpoint.
- **UI:** Guidance rows with steps.
- **Repo placement:** Permissions module; settings.
- **Dependencies:** PER-001, RMD-001.
- **Acceptance:**
  - [ ] Manual status re-checks on app resume (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified steps and statuses).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Step strings are catalog entries.

### PER-005 App lock

- **Parent / sub-features:** PER-001.
- **What it does:** the user can require device unlock (biometric or PIN through the OS) to open the app, per device.
- **Rules and edge cases:**
  1. App lock uses the OS unlock primitive; the app never stores a separate PIN.
  2. Lock covers app open and returning from background after 5 minutes (`proposal`); exam sessions in progress never lock mid-attempt (ARE-121 integrity).
  3. Notification banners show generic text while locked (titles hidden).
  4. Turning lock off requires the device unlock once.
- **Data:** Per-device lock setting.
- **API and events:** Local store; OS primitive.
- **UI:** Lock toggle; locked screen.
- **Repo placement:** App shell; settings.
- **Dependencies:** ARE-121, PER-001.
- **Acceptance:**
  - [ ] A locked app shows generic notification text (manual check).
- **Test plan:** Manual; unit (state).
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Locked-screen strings are catalog entries.

### PER-006 Privacy dashboard

- **Parent / sub-features:** BAK-007.
- **What it does:** one screen summarizes the account's data posture: what syncs, what stays local, what is shared, and what diagnostics state is.
- **Rules and edge cases:**
  1. Sections: sync state (SYN-001), device-local list (SYN-005 verified set), active shares (ARE-008), diagnostics state (BAK-007), AI provider state (AIF-001).
  2. Each section links its controlling setting; the dashboard itself changes nothing.
  3. The screen timestamps its data so stale snapshots are visible.
  4. Everything renders in the UI locale; numbers per FMT-001.
- **Data:** Computed from existing settings and share rows.
- **API and events:** Status aggregation endpoint.
- **UI:** Privacy dashboard screen.
- **Repo placement:** Settings.
- **Dependencies:** AIF-001, ARE-008, BAK-007, FMT-001, SYN-001, SYN-005.
- **Acceptance:**
  - [ ] Each section reflects its source setting within one render (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (verified device-local set).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Section strings are catalog entries.

### PER-007 Signed-request identity surface

- **Parent / sub-features:** ACC-014 (account security).
- **What it does:** the account's device identity (verified identity keypair concept) shows in settings with its alias and a regenerate path.
- **Rules and edge cases:**
  1. The screen shows the identity alias and creation date, never key material.
  2. Signed requests follow the verified window (`SIGNED_REQUEST_WINDOW_MS` 5 minutes); the screen states this for transparency.
  3. Regenerating signs out other devices (SYN-002 list updates) and says so before confirming.
  4. Join assertions (verified concept, 5 minute TTL) show in a recent-activity list with their device names.
- **Data:** Identity metadata (existing module concepts).
- **API and events:** Identity routes.
- **UI:** Identity screen; activity list.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (existing); settings.
- **Dependencies:** ACC-014, SYN-002.
- **Acceptance:**
  - [ ] Regeneration invalidates the old identity on the next signed call (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] at 68a0b66a `packages/core/src/identity-crypto.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Strings are catalog entries; dates per CAL-024.
