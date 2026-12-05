# 13.630 Settings change summary (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NJB-002, NJB-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NJB block: whether a short summary follows changes. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NJB-002 Honesty

- **Parent / sub-features:** Settings -> Help -> Settings change summary
- **What it does:** the summary lists only real changes.
- **Rules and edge cases:**
  1. No guessed effects, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NJB-003 Undo

- **Parent / sub-features:** Settings -> Help -> Settings change summary
- **What it does:** a link offers undo.
- **Rules and edge cases:**
  1. Undo follows the undo window length, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
