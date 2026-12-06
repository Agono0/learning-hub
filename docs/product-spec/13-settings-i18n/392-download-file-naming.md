# 13.392 Download file naming (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JPS-002, JPS-003, JPS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JPS block: how downloaded files are named. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JPS-002 Characters

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** names stay safe on every system.
- **Rules and edge cases:**
  1. Arabic letters are kept, tested.
  2. Unsafe characters are replaced and listed in text, tested.
  3. Tests cover each, tested.
  4. Length is limited and shown, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Characters behavior (unit tests).
  - [ ] Characters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JPS-003 Dates

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** dates follow the chosen formats.
- **Rules and edge cases:**
  1. Digits follow the numeral setting in names only if chosen, tested.
  2. A plain form is the default, tested.
  3. Tests cover each, tested.
  4. Preview shows a sample, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Dates behavior (unit tests).
  - [ ] Dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits default to Western in file names [unverified].

### JPS-004 Duplicates

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** same names never overwrite silently.
- **Rules and edge cases:**
  1. A counter is added, tested.
  2. The counter is shown in text, tested.
  3. Tests cover each, tested.
  4. No file is lost, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Duplicates behavior (unit tests).
  - [ ] Duplicates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
