# 13.572 Arabic address display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QGY-002, QGY-003, QGY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QGY block: how web addresses with Arabic letters show. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QGY-002 Safety

- **Parent / sub-features:** Settings -> Language -> Arabic address display
- **What it does:** look-alike letters are flagged.
- **Rules and edge cases:**
  1. Mixed scripts show a plain note, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Safety behavior (unit tests).
  - [ ] Safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Address stays left to right [unverified].

### QGY-003 Copy

- **Parent / sub-features:** Settings -> Language -> Arabic address display
- **What it does:** copy follows the copied link format.
- **Rules and edge cases:**
  1. Format is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy behavior (unit tests).
  - [ ] Copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Address stays left to right [unverified].

### QGY-004 Direction

- **Parent / sub-features:** Settings -> Language -> Arabic address display
- **What it does:** the address keeps its own direction.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Address stays left to right [unverified].
