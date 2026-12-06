# 13.534 Attachment size display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GVP-002, GVP-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GVP block: whether attachments show their size. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GVP-002 Units

- **Parent / sub-features:** Settings -> Reading -> Attachment size display
- **What it does:** units follow the file size units setting.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Units behavior (unit tests).
  - [ ] Units display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GVP-003 Meaning

- **Parent / sub-features:** Settings -> Reading -> Attachment size display
- **What it does:** sizes are approximate.
- **Rules and edge cases:**
  1. Rounding is stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
