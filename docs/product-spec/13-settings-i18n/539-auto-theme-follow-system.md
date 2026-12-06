# 13.539 Auto theme follow system (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MBV-002, MBV-003, MBV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MBV block: whether the theme follows the device. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MBV-002 Schedule

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** the reading theme schedule stays separate.
- **Rules and edge cases:**
  1. Rules for conflicts are stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Schedule behavior (unit tests).
  - [ ] Schedule display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MBV-003 Switching

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** changes apply without losing the page.
- **Rules and edge cases:**
  1. No flash of the wrong theme, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Switching behavior (unit tests).
  - [ ] Switching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MBV-004 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** both themes are tested.
- **Rules and edge cases:**
  1. Forced colors win, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
