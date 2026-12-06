# 13.427 Word spacing setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FVZ-002, FVZ-003, FVZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FVZ block: how much space sits between words. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FVZ-002 Readability

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** wider spacing helps some readers.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Lines still wrap cleanly, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FVZ-003 Justified text

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** spacing and alignment work together.
- **Rules and edge cases:**
  1. Justified text keeps even gaps, tested.
  2. Alignment follows the alignment setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Justified text behavior (unit tests).
  - [ ] Justified text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the reading direction.

### FVZ-004 Letter spacing

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** word and letter spacing are separate.
- **Rules and edge cases:**
  1. Letter spacing never breaks Arabic joins, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Reset restores each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Letter spacing behavior (unit tests).
  - [ ] Letter spacing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Joins stay intact.
