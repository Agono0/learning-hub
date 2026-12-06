# 13.454 List numbering restart (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QKB-002, QKB-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QKB block: how numbered lists continue after a break. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QKB-002 Numerals

- **Parent / sub-features:** Settings -> Reading -> List numbering
- **What it does:** numbers use the numeral setting.
- **Rules and edge cases:**
  1. Digits follow the locale, tested.
  2. Both sets are read correctly, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Numerals behavior (unit tests).
  - [ ] Numerals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers sit on the start side.

### QKB-003 Nested lists

- **Parent / sub-features:** Settings -> Reading -> List numbering
- **What it does:** nested lists number on their own.
- **Rules and edge cases:**
  1. Style follows the list marker setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Nested lists behavior (unit tests).
  - [ ] Nested lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers sit on the start side.
