# 13.350 Offline indicator style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NRZ-002, NRZ-003, NRZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NRZ block: how the app shows it is offline. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NRZ-002 Indicator text

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** state is text.
- **Rules and edge cases:**
  1. Text says offline or online, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Screen readers hear changes once, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Indicator text behavior (unit tests).
  - [ ] Indicator text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NRZ-003 What still works

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** the indicator says what works offline.
- **Rules and edge cases:**
  1. A short list is available, tested.
  2. Pending changes show as a count, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] What still works behavior (unit tests).
  - [ ] What still works display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NRZ-004 Return online

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** coming back online is calm.
- **Rules and edge cases:**
  1. Sync status shows as text, tested.
  2. Conflicts ask first, tested.
  3. Tests cover each, tested.
  4. No data is lost, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Return online behavior (unit tests).
  - [ ] Return online display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
