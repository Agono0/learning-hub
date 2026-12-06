# 13.190 Quiet hours display and scheduling (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QVT-001, QVT-002, QVT-003, QVT-004, QVT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QVT block: the quiet-hours settings surface, its schedule display, allowed-category choices and how quiet state shows across the app. Notification delivery rules live in the NTF block; this file covers the quiet-hours surface itself. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QVT-001 Quiet hours schedule editor

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Quiet hours.
- **What it does:** the learner sets a daily quiet window or per-day windows; the editor shows the schedule visually with exact times.
- **Rules and edge cases:**
  1. Choices: one daily window, or per-day windows for learners whose week differs by day, documented.
  2. The editor renders the window on a 24-hour strip with the quiet span shaded; overnight spans render correctly, tested.
  3. Times edit in the locale's time format (FMT rules) with minute precision.
  4. The default state is quiet hours off, stated.
  5. The schedule persists per device and syncs if the learner enables settings sync (SYN rules), documented.
- **Data:** Quiet schedule rows.
- **API and events:** Local persistence; sync.
- **UI:** Schedule editor.
- **Repo placement:** Settings -> Notifications -> Quiet hours.
- **Dependencies:** FMT-001, NTF-001, SYN-001.
- **Acceptance:**
  - [ ] Overnight rendering (UI test).
  - [ ] Persistence (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Time strip labels localize; RTL strip direction correct.

### QVT-002 Allowed categories during quiet hours

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Quiet hours.
- **What it does:** the learner picks which notification categories may break through quiet hours; everything else holds silently until the window ends.
- **Rules and edge cases:**
  1. Categories list with per-category allow toggles; default all held, documented.
  2. Allowed categories deliver normally; held categories queue and deliver at window end as a summary, tested (NTF rules).
  3. The category list names categories in plain language with one-line examples, localized.
  4. Changes apply to future notifications only; already-held notifications deliver at window end regardless, stated.
  5. The editor links the full notification category settings for detail (NTF rules).
- **Data:** Allowed-category rows.
- **API and events:** Local persistence.
- **UI:** Category toggles.
- **Repo placement:** Settings -> Notifications -> Quiet hours.
- **Dependencies:** NTF-001, QVT-001.
- **Acceptance:**
  - [ ] Hold and release (unit tests).
  - [ ] Category rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Category names and examples localize.

### QVT-003 Quiet state indicator

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Quiet hours.
- **What it does:** while quiet hours are active, a small indicator shows in the app's status area; the indicator is informational and never blocks use.
- **Rules and edge cases:**
  1. The indicator appears in the settings header and on the notification center surface, not as a persistent banner, documented.
  2. Tapping the indicator opens the quiet-hours settings, tested.
  3. The indicator shows the window's end time in the learner's locale format.
  4. The app itself stays fully usable during quiet hours; only notifications hold, stated.
  5. The indicator respects reduced-motion and contrast rules (ACC).
- **Data:** None.
- **API and events:** None.
- **UI:** Status indicator.
- **Repo placement:** Settings header; notification center.
- **Dependencies:** ACC-001, QVT-001.
- **Acceptance:**
  - [ ] Indicator rendering (UI test).
  - [ ] No use blocking (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indicator text localizes.

### QVT-004 Window-end summary

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Quiet hours.
- **What it does:** held notifications deliver at window end as one summary instead of a burst; the summary groups by category with counts.
- **Rules and edge cases:**
  1. At window end, one summary notification posts with per-category counts (NTF rules), tested.
  2. Opening the summary lands on the notification center filtered to the held items, tested.
  3. Time-sensitive categories the learner allowed during quiet hours never appear in the summary since they delivered, documented.
  4. If nothing was held, no summary posts, enforced.
  5. The summary respects the device's notification grouping rules per platform, documented.
- **Data:** None (computed at window end).
- **API and events:** Local persistence.
- **UI:** Summary notification.
- **Repo placement:** System notifications; notification center.
- **Dependencies:** NTF-001, QVT-002.
- **Acceptance:**
  - [ ] Summary grouping (manual device pass).
  - [ ] Empty case (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Platform notification knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Summary text localizes with plural rules.

### QVT-005 Quiet hours across timezones

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Quiet hours.
- **What it does:** the quiet window follows the device's current timezone with a stated rule, so travel shifts the window with local time.
- **Rules and edge cases:**
  1. The window interprets in the device's current timezone; traveling shifts quiet hours to the same local times, documented.
  2. The settings surface shows the timezone the schedule currently follows, tested.
  3. A learner who wants a fixed-home-timezone window sets it through the explicit timezone override (TWF rules), documented.
  4. Held notifications release by the local window end wherever the device is, stated.
  5. Help documents the travel behavior with one example per locale.
- **Data:** Schedule rows; timezone setting.
- **API and events:** Local persistence.
- **UI:** Schedule editor.
- **Repo placement:** Settings -> Notifications -> Quiet hours.
- **Dependencies:** QVT-001, TWF-001.
- **Acceptance:**
  - [ ] Timezone label (UI test).
  - [ ] Travel behavior (unit test with tz fixtures).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Example and labels localize.
