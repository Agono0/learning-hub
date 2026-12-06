# 13.361 Week number display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PKW-002, PKW-003, PKW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PKW block: whether week numbers show on calendars. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PKW-002 Rule names

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** each rule is named in text.
- **Rules and edge cases:**
  1. The rule is stated, tested.
  2. The first week is explained in a sentence, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Rules are proposals [unverified], tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Rule names behavior (unit tests).
  - [ ] Rule names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### PKW-003 Calendar systems

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** week numbers follow the chosen calendar.
- **Rules and edge cases:**
  1. Gregorian and Hijri are separate, tested.
  2. The Hijri view shows none unless chosen, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Calendar systems behavior (unit tests).
  - [ ] Calendar systems display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PKW-004 Spoken form

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** week numbers are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say week and number, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. No duplicate reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
