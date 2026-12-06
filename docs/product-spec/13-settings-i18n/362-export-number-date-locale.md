# 13.362 Export number and date locale (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QLX-002, QLX-003, QLX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QLX block: which number and date forms exported files use. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QLX-002 Machine form

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** the neutral form is always included.
- **Rules and edge cases:**
  1. Dates use a standard form, tested.
  2. Numbers use a plain digit form, tested.
  3. Tests cover each, tested.
  4. Headers state the form, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Machine form behavior (unit tests).
  - [ ] Machine form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QLX-003 Readable form

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** the readable form follows the settings.
- **Rules and edge cases:**
  1. Digit set follows the numeral setting, tested.
  2. Dates follow the date format, tested.
  3. Tests cover each, tested.
  4. Preview shows a sample, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Readable form behavior (unit tests).
  - [ ] Readable form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QLX-004 Encoding

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** files open correctly in common tools.
- **Rules and edge cases:**
  1. Text uses a standard encoding, tested.
  2. Arabic text keeps its order, tested.
  3. Tests cover each, tested.
  4. The file says what it holds, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Encoding behavior (unit tests).
  - [ ] Encoding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order is kept.
