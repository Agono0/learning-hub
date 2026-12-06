# 13.633 Per section settings reset (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RMF-003, RMF-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RMF block: whether each section can reset on its own. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RMF-003 Confirmation

- **Parent / sub-features:** Settings -> Security -> Per section settings reset
- **What it does:** one confirmation follows.
- **Rules and edge cases:**
  1. Focus starts on the safe action, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Confirmation behavior (unit tests).
  - [ ] Confirmation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### RMF-004 Undo

- **Parent / sub-features:** Settings -> Security -> Per section settings reset
- **What it does:** a short undo window follows.
- **Rules and edge cases:**
  1. Undo follows the undo window length, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.
