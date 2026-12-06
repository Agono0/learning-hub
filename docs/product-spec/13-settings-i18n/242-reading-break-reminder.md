# 13.242 Reading break reminder (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NHT-001, NHT-002, NHT-003, NHT-004, NHT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NHT block: an optional gentle reminder to rest after long reading. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NHT-001 Reminder on or off

- **Parent / sub-features:** Settings -> Reading -> Breaks
- **What it does:** the reminder is off by default.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. The learner turns it on per device, tested.
  3. The reminder never blocks reading, tested.
  4. It persists per device, tested.
  5. It runs only while reading surfaces are open, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Reminder on or off behavior (unit tests).
  - [ ] Reminder on or off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NHT-002 Reminder interval

- **Parent / sub-features:** Settings -> Reading -> Breaks
- **What it does:** the interval is twenty, thirty or forty-five minutes.
- **Rules and edge cases:**
  1. Values are proposals [unverified], tested.
  2. Thirty is the default when on, tested.
  3. The timer resets on a long pause, tested.
  4. It never counts time in other screens, tested.
  5. Tests cover the timer, tested.
- **Data:** Per-device interval.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** NHT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Reminder interval behavior (unit tests).
  - [ ] Reminder interval display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NHT-003 Reminder style

- **Parent / sub-features:** Settings -> Reading -> Breaks
- **What it does:** the reminder is a small banner or a quiet tone.
- **Rules and edge cases:**
  1. Banner is the default, tested.
  2. Tone is off unless chosen, tested.
  3. Neither takes focus, tested.
  4. Banners dismiss with Escape, tested.
  5. Reduced motion removes animation, tested.
- **Data:** Per-device style.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** NHT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Reminder style behavior (unit tests).
  - [ ] Reminder style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner text localizes.

### NHT-004 Reminder snooze

- **Parent / sub-features:** Settings -> Reading -> Breaks
- **What it does:** the learner can snooze or stop for the session.
- **Rules and edge cases:**
  1. Snooze is five minutes, tested.
  2. Stop lasts until the app closes, tested.
  3. Neither changes the saved setting, tested.
  4. No count of snoozes is kept, tested.
  5. Tests cover each action, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Banner buttons.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** NHT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Reminder snooze behavior (unit tests).
  - [ ] Reminder snooze display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons mirror in RTL.

### NHT-005 Reminder privacy

- **Parent / sub-features:** Settings -> Reading -> Breaks
- **What it does:** the reminder keeps no log.
- **Rules and edge cases:**
  1. No reading time is stored, tested.
  2. No data leaves the device, tested.
  3. Analytics hold no reminder events, tested.
  4. Clearing data has nothing to clear, tested.
  5. Tests assert no persistence, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** NHT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Reminder privacy behavior (unit tests).
  - [ ] Reminder privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.
