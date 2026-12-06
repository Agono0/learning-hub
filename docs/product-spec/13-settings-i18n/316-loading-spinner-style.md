# 13.316 Loading spinner style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WRH-002, WRH-003, WRH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WRH block: how waiting states look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WRH-002 Waiting text

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** a text line says what is loading.
- **Rules and edge cases:**
  1. Text is short, tested.
  2. Text localizes, tested.
  3. Long waits show more detail, tested.
  4. Tests cover each, tested.
  5. Screen readers hear it once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Waiting text behavior (unit tests).
  - [ ] Waiting text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WRH-003 Motion

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** spinners follow the motion setting.
- **Rules and edge cases:**
  1. Reduced motion shows static text, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Skeletons stop pulsing, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WRH-004 Timeouts

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** long waits offer a retry.
- **Rules and edge cases:**
  1. Retry is a labeled button, tested.
  2. The wait limit is shown as text, tested.
  3. Tests cover each, tested.
  4. Errors are plain, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Timeouts behavior (unit tests).
  - [ ] Timeouts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
