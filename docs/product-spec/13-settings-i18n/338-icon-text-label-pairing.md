# 13.338 Icon and text label pairing (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YCH-002, YCH-003, YCH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YCH block: when icons carry a text label. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YCH-002 Icon-only names

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** icon-only buttons have text names.
- **Rules and edge cases:**
  1. Names are spoken, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Tooltip shows the name, tested.
  5. No icon is unnamed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Icon-only names behavior (unit tests).
  - [ ] Icon-only names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YCH-003 Label placement

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** labels sit beside or under the icon.
- **Rules and edge cases:**
  1. Beside follows the reading direction, tested.
  2. Under is available, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Space stays touch safe, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Label placement behavior (unit tests).
  - [ ] Label placement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placement mirrors.

### YCH-004 Icon meaning

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** icons that mirror do so by rule.
- **Rules and edge cases:**
  1. Arrows mirror, tested.
  2. Clocks and logos do not mirror, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Rules are listed in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Icon meaning behavior (unit tests).
  - [ ] Icon meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring follows the rule list.
