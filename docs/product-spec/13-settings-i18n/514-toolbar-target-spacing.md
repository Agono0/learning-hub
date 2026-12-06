# 13.514 Toolbar target spacing (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VCD-002, VCD-003, VCD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VCD block: the space between toolbar buttons. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VCD-002 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** spacing keeps targets apart.
- **Rules and edge cases:**
  1. The minimum target gap holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### VCD-003 Overflow

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** wide spacing triggers overflow sooner.
- **Rules and edge cases:**
  1. Overflow follows its own setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Overflow behavior (unit tests).
  - [ ] Overflow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### VCD-004 Labels

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** labels never overlap.
- **Rules and edge cases:**
  1. Text labels wrap or truncate cleanly, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Labels behavior (unit tests).
  - [ ] Labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.
