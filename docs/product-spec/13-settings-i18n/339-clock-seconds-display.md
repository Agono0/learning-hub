# 13.339 Clock seconds display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZDJ-002, ZDJ-003, ZDJ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZDJ block: whether clocks show seconds. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZDJ-002 Spoken time

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** clocks are read in plain words.
- **Rules and edge cases:**
  1. Screen readers do not read every second, tested.
  2. Updates are announced at set steps, tested.
  3. Tests cover each, tested.
  4. Format follows the time format setting, tested.
  5. Words localize, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken time behavior (unit tests).
  - [ ] Spoken time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZDJ-003 Digits

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Separators follow the locale, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### ZDJ-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** per-second updates follow the motion setting.
- **Rules and edge cases:**
  1. Reduced motion updates less often, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Exam timers keep their own rule, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
