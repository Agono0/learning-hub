# 13.631 Settings sync scope choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PKC-002, PKC-003, PKC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PKC block: which settings travel between devices. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PKC-002 Clarity

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** the list says what travels.
- **Rules and edge cases:**
  1. Per device items are named, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PKC-003 Safety

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** device specific items never overwrite.
- **Rules and edge cases:**
  1. Examples are named in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Safety behavior (unit tests).
  - [ ] Safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PKC-004 Change

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** changing scope never deletes data.
- **Rules and edge cases:**
  1. Old copies stay until cleared, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Change behavior (unit tests).
  - [ ] Change display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
