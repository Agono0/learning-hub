# 13.461 Button shape choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YVQ-002, YVQ-003, YVQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YVQ block: how buttons are shaped. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YVQ-002 Clarity

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** shape never hides the label.
- **Rules and edge cases:**
  1. Labels fit in every shape, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon placement follows the reading direction.

### YVQ-003 Focus

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** the focus ring follows the shape.
- **Rules and edge cases:**
  1. The ring is never cut off, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Focus behavior (unit tests).
  - [ ] Focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon placement follows the reading direction.

### YVQ-004 Consistency

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** all primary buttons share one shape.
- **Rules and edge cases:**
  1. Icon buttons follow the same rule, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon placement follows the reading direction.
