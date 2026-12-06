# 13.510 Sign out confirmation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QXY-002, QXY-003, QXY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QXY block: whether signing out asks first. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QXY-002 Unsaved work

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** a prompt appears when work is unsaved.
- **Rules and edge cases:**
  1. Drafts are kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Unsaved work behavior (unit tests).
  - [ ] Unsaved work display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### QXY-003 Wording

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** the prompt says what happens next.
- **Rules and edge cases:**
  1. Wording is plain, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### QXY-004 Keyboard

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** both actions work by keyboard.
- **Rules and edge cases:**
  1. Focus starts on the safe action, tested.
  2. Screen readers hear the prompt, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.
