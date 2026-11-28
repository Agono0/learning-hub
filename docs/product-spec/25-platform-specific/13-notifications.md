# 25. Platform-specific: notifications

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per notification concern. Sync-related notification content belongs to the sync lanes; these entries cover platform delivery rules.

### PLAT-180 Notification channels and categories

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** How notifications are grouped per platform.
- **Rules and edge cases:**
  1. Android channels: reminders, sync activity, sharing, account; each with its own importance and user-overridable sound (channel set proposal).
  2. iOS categories mirror the same four groups so per-type settings carry across platforms (new rule).
  3. Sync activity notifications are low importance by default: no sound, no heads-up (new rule).
  4. Channel names and descriptions are localized; channel IDs stay stable English strings forever (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Per-channel settings deep links.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-001, PLAT-020.
- **Acceptance:**
  - [ ] Four groups exist on both platforms with matching meaning.
  - [ ] Sync activity is silent by default.
- **Test plan:** Channel audit on both platforms.
- **Sources:** Android channel and iOS category conventions; the four-group set is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Channel names localized; IDs stay English.

### PLAT-181 Notification permission timing

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** When the app asks for notification permission.
- **Rules and edge cases:**
  1. Never at first launch; the ask happens after the user sets their first reminder or enables a feature that notifies, with a primer sheet that names the value (new rule).
  2. A denied ask is not re-asked for proposal 30 days; the in-app settings keep a door open with a deep link (new rule).
  3. Android 13 and later require the runtime permission; older versions skip the ask (research section 3.2; verified basis).
  4. The primer is skippable and skipping never repeats it in the same session.
- **Data:** Last-ask date in settings (`new`).
- **API and events:** None.
- **UI:** Primer sheet.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-180.
- **Acceptance:**
  - [ ] No permission dialog at first launch.
  - [ ] Denied asks respect the re-ask window.
- **Test plan:** Fresh-install walkthrough.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.2 (verified for Android 13 requirement); timing rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Primer localized.

### PLAT-182 Focus modes, quiet hours and battery saver

- **Parent / sub-features:** PLAT-180.
- **What it does:** Respecting the user's interruption settings.
- **Rules and edge cases:**
  1. The app never requests to bypass Do Not Disturb or Focus modes; reminders fire as silent entries in the notification list when a focus mode is active (new rule).
  2. Time-sensitive classification on iOS is used for due reminders only, never for marketing or sync activity (new rule).
  3. Battery saver defers background notification work per PLAT-003 and PLAT-021; nothing urgent is lost because reminders also render in-app (new rule).
  4. Quiet-hours behavior is the OS's; the app builds no parallel quiet-hours system in v1 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None new.
- **Repo placement:** Notification scheduling code (`unknown`: confirm location).
- **Dependencies:** PLAT-003, PLAT-021.
- **Acceptance:**
  - [ ] No DND bypass is requested anywhere.
  - [ ] Reminders appear in-app even when notifications are deferred.
- **Test plan:** Focus-mode walkthrough.
- **Sources:** Platform notification conventions; rules are ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-183 Badge counts

- **Parent / sub-features:** PLAT-180.
- **What it does:** App icon badges per platform.
- **Rules and edge cases:**
  1. Badge count equals the number of due and overdue reminders, nothing else; marketing and sync events never change the badge (new rule).
  2. The badge clears when the last due reminder is handled, not when the app is merely opened (new rule).
  3. Android launchers that do not support badges degrade silently (new rule).
  4. The count never exceeds a displayed cap of 99 with a plus (new rule).
- **Data:** Computed from reminder state.
- **API and events:** None.
- **UI:** Icon badge.
- **Repo placement:** Platform notification code (`unknown`: confirm location).
- **Dependencies:** PLAT-180.
- **Acceptance:**
  - [ ] Badge reflects due and overdue only.
  - [ ] Badge clears on handling, not on open.
- **Test plan:** Badge state tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Numerals follow locale.
