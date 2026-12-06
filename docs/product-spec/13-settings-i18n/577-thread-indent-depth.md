# 13.577 Thread indent depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CTM-002, CTM-003, CTM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CTM block: how far replies are indented. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CTM-002 Narrow screens

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** deep levels flatten on small screens.
- **Rules and edge cases:**
  1. The limit is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the end side.

### CTM-003 Meaning

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** depth is also written in text for readers.
- **Rules and edge cases:**
  1. Screen readers hear the level, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the end side.

### CTM-004 Collapse

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** a thread can fold.
- **Rules and edge cases:**
  1. Fold state follows the section memory, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Collapse behavior (unit tests).
  - [ ] Collapse display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the end side.
