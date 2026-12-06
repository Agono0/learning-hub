# 13.332 Undo window length (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RHX-002, RHX-003, RHX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RHX block: how long an undo offer stays. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RHX-002 Pause on focus

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** the offer waits while it has focus.
- **Rules and edge cases:**
  1. Hover and focus pause the timer, tested.
  2. Tests cover each, tested.
  3. Screen readers hear the offer, tested.
  4. The offer never traps focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Pause on focus behavior (unit tests).
  - [ ] Pause on focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHX-003 Undo wording

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** the offer says what it undoes.
- **Rules and edge cases:**
  1. Text names the action, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. The button is labeled, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Undo wording behavior (unit tests).
  - [ ] Undo wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RHX-004 Undo keyboard use

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** undo works by keyboard.
- **Rules and edge cases:**
  1. A shortcut is shown in text, tested.
  2. The button is reachable by Tab, tested.
  3. Tests cover each key, tested.
  4. Focus is kept, tested.
  5. The shortcut follows the platform [unverified], tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Undo keyboard use behavior (unit tests).
  - [ ] Undo keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shortcut text localizes.
