# 13.370 Status marker shapes (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HKP-002, HKP-003, HKP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HKP block: how success, warning and error are told apart. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HKP-002 Not color alone

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** every status has a shape and a word.
- **Rules and edge cases:**
  1. Shapes differ in outline, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HKP-003 Color vision

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** palettes are checked for common color vision types.
- **Rules and edge cases:**
  1. Checks are listed in text, tested.
  2. Pairs keep distinct lightness, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Color vision behavior (unit tests).
  - [ ] Color vision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HKP-004 Spoken form

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** status is spoken as a word.
- **Rules and edge cases:**
  1. Screen readers say the word first, tested.
  2. No shape names are read, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
