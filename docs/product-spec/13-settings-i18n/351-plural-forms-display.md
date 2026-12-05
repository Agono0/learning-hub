# 13.351 Plural forms display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZNB-002, ZNB-003, ZNB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZNB block: how counts and nouns are worded. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZNB-002 Arabic plural classes

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** Arabic has several plural classes.
- **Rules and edge cases:**
  1. Forms follow the platform rules [unverified], tested.
  2. Each class has a test, tested.
  3. Digits follow the numeral setting, tested.
  4. Fallback is the neutral label, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic plural classes behavior (unit tests).
  - [ ] Arabic plural classes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the language rules.

### ZNB-003 Spoken counts

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** counts are spoken as words.
- **Rules and edge cases:**
  1. Screen readers say the full phrase, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Zero has its own wording, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken counts behavior (unit tests).
  - [ ] Spoken counts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZNB-004 Neutral label

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** the neutral label is always available.
- **Rules and edge cases:**
  1. The form reads Items: 3, tested.
  2. It localizes, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. It never breaks a sentence, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Neutral label behavior (unit tests).
  - [ ] Neutral label display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
