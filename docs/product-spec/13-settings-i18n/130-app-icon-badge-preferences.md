# 13.130 App icon and badge preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ICN-001, ICN-002, ICN-003, ICN-004, ICN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ICN-001 App icon variants

- **Parent / sub-features:** THM-001.
- **What it does:** where the platform supports alternate icons, the learner picks from the shipped set; the set lists with previews.
- **Rules and edge cases:**
  1. The set ships bundled; no downloads exist.
  2. The current icon marks in the picker.
  3. Platform support (DEV-005) states per platform with fallback notes.
  4. Icon choice never affects in-app theming, stated.
  5. The picker exists in both locales.
- **Data:** Icon choice on device.
- **API and events:** OS icon APIs.
- **UI:** Icon picker.
- **Repo placement:** Settings; appearance.
- **Dependencies:** DEV-005, THM-001.
- **Acceptance:**
  - [ ] Change applies (integration test where supported).
  - [ ] Bundled set complete (CI test).
- **Test plan:** Integration; CI.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ICN-002 Badge count policy

- **Parent / sub-features:** BDG-001.
- **What it does:** the app icon badge shows one learner-chosen count (due cards, pending sync, none) with the exact meaning documented.
- **Rules and edge cases:**
  1. The choice lists what each count includes with examples.
  2. Badge updates follow OS background limits; the copy states the count may lag (SLP-001).
  3. None is a first-class option; the policy never nags to enable badges.
  4. Exam-related counts never badge, stated (quiet rules ARE-545 pattern).
  5. The choice syncs per account where the platform reports it; else per device, stated.
- **Data:** Badge pref.
- **API and events:** OS badge APIs.
- **UI:** Badge settings.
- **Repo placement:** Settings; notifications.
- **Dependencies:** BDG-001, NTF-001, SLP-001.
- **Acceptance:**
  - [ ] Meaning documented (copy check).
  - [ ] No exam counts (unit test).
- **Test plan:** Copy check; unit.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ICN-003 In-app badge consistency

- **Parent / sub-features:** BDG-001.
- **What it does:** in-app badges (tabs, settings rows) follow one counting model; the model documents per badge.
- **Rules and edge cases:**
  1. Each badge's source query names in the registry; drift fails CI.
  2. Badges clear on viewing the relevant list, not on app open, stated.
  3. Badge counts render localized numerals (RTL-003).
  4. A settings screen lists all active badges with their meanings.
  5. Badges never combine into pressure framing; wording reviewed.
- **Data:** Badge registry.
- **API and events:** Local.
- **UI:** In-app badges.
- **Repo placement:** Global.
- **Dependencies:** BDG-001, ICN-002, RTL-003.
- **Acceptance:**
  - [ ] Registry drift check (CI test).
  - [ ] Clear-on-view (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals localize.

### ICN-004 Notification channel badges

- **Parent / sub-features:** ICN-002.
- **What it does:** per-channel notification badges (where the OS supports them) map to the app's notification channels with the mapping documented.
- **Rules and edge cases:**
  1. The mapping table lists app channel to OS channel per platform.
  2. Disabling a channel's badge never disables its notifications, stated distinctly.
  3. The mapping respects quiet hours (NTF block) for badge updates where the OS allows.
  4. The table versions with channel changes; drift fails CI.
  5. The settings link the OS notification settings per platform.
- **Data:** Channel mapping registry.
- **API and events:** OS notification APIs.
- **UI:** Channel badge settings.
- **Repo placement:** Settings; notifications.
- **Dependencies:** ICN-002, NCH-001, NTF-001.
- **Acceptance:**
  - [ ] Mapping drift check (CI test).
  - [ ] Badge-notification independence (unit test).
- **Test plan:** CI; unit.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ICN-005 Icon and badge diagnostics

- **Parent / sub-features:** ICN-002.
- **What it does:** support diagnostics record badge configuration and last-known badge state, never badge event history.
- **Rules and edge cases:**
  1. The diagnostics bundle lists which fields it includes (STG-005 pattern).
  2. No badge event log exists anywhere, stated.
  3. OS-reported badge state includes only where the OS exposes it, marked per platform.
  4. The fields match the settings screens' state.
  5. The policy text lives beside ICN-002 documentation.
- **Data:** Diagnostic fields.
- **API and events:** OS badge APIs; diagnostics.
- **UI:** Diagnostics listing.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-002, ICN-002, STG-005.
- **Acceptance:**
  - [ ] Field list exact (unit test).
  - [ ] No event log (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
