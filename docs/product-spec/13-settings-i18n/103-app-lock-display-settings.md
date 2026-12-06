# 13.103 App lock display settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LCK-001, LCK-002, LCK-003, LCK-004, LCK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LCK-001 Lock screen information policy

- **Parent / sub-features:** SET-001.
- **What it does:** the lock screen shows nothing study-related: no due counts, no streaks, no card content, stated in the setting's copy.
- **Rules and edge cases:**
  1. The policy is fixed, not configurable; the screen explains why (shoulder-surfing).
  2. The lock screen offers unlock only, plus the app version for support.
  3. Notifications on the lock screen follow OS-level notification privacy, linked from settings.
  4. The policy applies identically on all platforms (DEV-005 matrix).
  5. Copy states that lock internals are documented in the security docs lane.
- **Data:** None.
- **API and events:** OS lock APIs.
- **UI:** Lock screen.
- **Repo placement:** Global.
- **Dependencies:** DEV-005, NTF-001, SET-001.
- **Acceptance:**
  - [ ] No study data on lock screen (UI test).
  - [ ] Explanation present (UI test).
- **Test plan:** UI.
- **Sources:** Our design; repo code (permissions verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LCK-002 Auto-lock timing

- **Parent / sub-features:** LCK-001.
- **What it does:** auto-lock offers fixed intervals (immediately, 1, 5, 15 minutes) applied after the app backgrounds.
- **Rules and edge cases:**
  1. The choice lists exact intervals; no custom minutes field exists.
  2. Timing measures from backgrounding, stated in the UI.
  3. Active study sessions and exams never auto-lock mid-activity; lock applies at the next background, stated.
  4. The setting syncs per account.
  5. Immediately remains the recommended default and says why.
- **Data:** Lock timing pref.
- **API and events:** OS lock APIs.
- **UI:** Timing picker.
- **Repo placement:** Settings; privacy-adjacent.
- **Dependencies:** LCK-001.
- **Acceptance:**
  - [ ] Interval honored (integration test where supported).
  - [ ] No mid-exam lock (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LCK-003 Lock failure messaging

- **Parent / sub-features:** LCK-001.
- **What it does:** failed unlock attempts show a neutral counter and the recovery path; nothing shames or threatens.
- **Rules and edge cases:**
  1. The counter shows attempts without lockout timers beyond the OS's own.
  2. Recovery copy names the platform's account-recovery route, not in-app resets the app does not have.
  3. After OS-defined limits, the app defers to OS behavior and says so.
  4. Failure events never log to analytics (ANL-002 exclusion), stated.
  5. The messaging exists in both locales.
- **Data:** None.
- **API and events:** OS lock APIs.
- **UI:** Failure states.
- **Repo placement:** Global.
- **Dependencies:** ANL-002, LCK-001.
- **Acceptance:**
  - [ ] Neutral copy (copy review).
  - [ ] No analytics logging (unit test).
- **Test plan:** Copy review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### LCK-004 Shared-device considerations

- **Parent / sub-features:** LCK-001.
- **What it does:** for learners sharing devices, the settings explain profile separation options honestly per platform.
- **Rules and edge cases:**
  1. The screen states what the app lock does and does not separate (it locks the app, not the OS user).
  2. Where the platform supports multiple OS users, the screen links OS documentation.
  3. Workspace content (ARE-289) visibility under a shared device states plainly.
  4. The screen recommends per-person app data only where the platform truly supports it.
  5. Copy reviewed against overclaiming: no promise of full separation.
- **Data:** None.
- **API and events:** OS user APIs where present.
- **UI:** Explainer screen.
- **Repo placement:** Settings; privacy-adjacent.
- **Dependencies:** ARE-289, DEV-005, LCK-001.
- **Acceptance:**
  - [ ] No overclaim wording (copy review).
  - [ ] Per-platform accuracy (manual pass).
- **Test plan:** Copy review; manual.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### LCK-005 Lock state in diagnostics

- **Parent / sub-features:** LCK-001.
- **What it does:** support diagnostics record lock configuration (enabled, interval) but never lock events or attempt counters.
- **Rules and edge cases:**
  1. The diagnostics bundle lists which lock fields it includes (STG-005 pattern).
  2. No biometric data or templates ever appear in diagnostics.
  3. The lock screen's version line matches diagnostics' app version field.
  4. Changes to lock config note in the local change log (DVO-002) with timestamps only.
  5. The policy text lives beside LGL-002 consent records.
- **Data:** Config fields in diagnostics.
- **API and events:** OS lock APIs; diagnostics.
- **UI:** Diagnostics listing.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-002, LGL-002, LCK-001, STG-005.
- **Acceptance:**
  - [ ] Field list exact (unit test).
  - [ ] No biometric fields (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
