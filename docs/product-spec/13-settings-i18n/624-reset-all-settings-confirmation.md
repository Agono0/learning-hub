# 13.624 Reset all settings confirmation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FZS-003, FZS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FZS block: how resetting every setting asks first. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FZS-003 Undo

- **Parent / sub-features:** Settings -> Security -> Reset all settings confirmation
- **What it does:** a short undo window follows.
- **Rules and edge cases:**
  1. The window follows the undo window length, tested.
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

### FZS-004 Keyboard

- **Parent / sub-features:** Settings -> Security -> Reset all settings confirmation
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
- **Repo placement:** Settings -> Security; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.
