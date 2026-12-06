# 13.543 Dictation punctuation commands (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RGZ-002, RGZ-003, RGZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RGZ block: whether spoken punctuation words insert marks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RGZ-002 Languages

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** command words follow the dictation language.
- **Rules and edge cases:**
  1. Arabic command words are proposals [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Arabic punctuation style.

### RGZ-003 Risk

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** accidental marks are avoided.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. Undo removes a mark in one step, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Risk behavior (unit tests).
  - [ ] Risk display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Arabic punctuation style.

### RGZ-004 Marks

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** Arabic punctuation marks are used.
- **Rules and edge cases:**
  1. Mark choice follows the punctuation style, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Arabic punctuation style.
