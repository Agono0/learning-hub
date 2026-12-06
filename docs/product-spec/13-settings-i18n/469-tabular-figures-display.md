# 13.469 Tabular figures display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JLZ-002, JLZ-003, JLZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JLZ block: whether digits share one width in tables. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JLZ-002 Columns

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** tabular digits keep columns aligned.
- **Rules and edge cases:**
  1. Tests cover long columns, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Columns behavior (unit tests).
  - [ ] Columns display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their own direction.

### JLZ-003 Numerals

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** both digit sets are covered.
- **Rules and edge cases:**
  1. Fallback faces are tested [unverified], tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Numerals behavior (unit tests).
  - [ ] Numerals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their own direction.

### JLZ-004 Copy

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** copy gives plain digits.
- **Rules and edge cases:**
  1. Search is unchanged, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy behavior (unit tests).
  - [ ] Copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their own direction.
