# 13.477 Time zone label display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XYK-002, XYK-003, XYK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XYK block: whether times show their time zone. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XYK-002 Clarity

- **Parent / sub-features:** Settings -> Language -> Time zone label display
- **What it does:** times that cross zones show a label.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offsets keep their own direction.

### XYK-003 Names

- **Parent / sub-features:** Settings -> Language -> Time zone label display
- **What it does:** zone names follow the app language.
- **Rules and edge cases:**
  1. Names come from the system data, tested.
  2. Fallback is the offset [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offsets keep their own direction.

### XYK-004 Daylight changes

- **Parent / sub-features:** Settings -> Language -> Time zone label display
- **What it does:** changes are handled.
- **Rules and edge cases:**
  1. No time is shown twice, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Daylight changes behavior (unit tests).
  - [ ] Daylight changes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offsets keep their own direction.
