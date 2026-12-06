# 13.377 Screen reader verbosity (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QSB-002, QSB-003, QSB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QSB block: how much detail screen readers hear. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QSB-002 Short form

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** short form keeps names and states.
- **Rules and edge cases:**
  1. Hints and positions are trimmed, tested.
  2. Names never go, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Short form behavior (unit tests).
  - [ ] Short form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### QSB-003 Detailed form

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** detailed form adds hints and position.
- **Rules and edge cases:**
  1. Count and position are spoken, tested.
  2. Hints are plain, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Detailed form behavior (unit tests).
  - [ ] Detailed form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### QSB-004 Language

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** speech uses the right language tags.
- **Rules and edge cases:**
  1. Arabic and English parts are tagged, tested.
  2. Digits are read as numbers, tested.
  3. Tests cover each, tested.
  4. Fallback is the interface language, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tags follow the text language.
