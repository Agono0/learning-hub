# 13.359 Gender neutral wording choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MGH-002, MGH-003, MGH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MGH block: how the app words sentences that address the person. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MGH-002 Neutral forms

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** neutral forms are always available.
- **Rules and edge cases:**
  1. Forms avoid gendered verbs where possible, tested.
  2. Where not possible, plural or a label is used, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Neutral forms behavior (unit tests).
  - [ ] Neutral forms display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the language rules.

### MGH-003 Own choice

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** only the learner's own choice is used.
- **Rules and edge cases:**
  1. No guessing from names, tested.
  2. The choice is private, tested.
  3. Tests cover each, tested.
  4. It can be changed any time, tested.
  5. It is never shared, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Own choice behavior (unit tests).
  - [ ] Own choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MGH-004 Other people

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** wording about other people stays neutral.
- **Rules and edge cases:**
  1. Teacher and classmate wording is neutral, tested.
  2. Names are shown as entered, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. No inferred gender, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Other people behavior (unit tests).
  - [ ] Other people display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
