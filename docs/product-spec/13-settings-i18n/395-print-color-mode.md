# 13.395 Print color mode (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MSW-002, MSW-003, MSW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MSW block: how colors print. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MSW-002 Meaning

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** meaning survives without color.
- **Rules and edge cases:**
  1. Shapes and words carry status, tested.
  2. Tests print in black and white, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MSW-003 Ink

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** a plain mode saves ink.
- **Rules and edge cases:**
  1. Backgrounds are dropped, tested.
  2. Text stays dark, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Ink behavior (unit tests).
  - [ ] Ink display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MSW-004 Images

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** images follow the mode.
- **Rules and edge cases:**
  1. Alt text prints where images cannot, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Charts keep patterns, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Images behavior (unit tests).
  - [ ] Images display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
