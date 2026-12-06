# 13.336 Pull to refresh behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WKD-002, WKD-003, WKD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WKD block: how lists reload on a pull gesture. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WKD-002 Refresh button

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** a refresh button always exists.
- **Rules and edge cases:**
  1. Button has a text name, tested.
  2. Result is announced once, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Failure is plain text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Refresh button behavior (unit tests).
  - [ ] Refresh button display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WKD-003 Pull distance

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** the pull distance is a choice.
- **Rules and edge cases:**
  1. Short, standard or long [unverified], tested.
  2. Accidental pulls are avoided, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Pull distance behavior (unit tests).
  - [ ] Pull distance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WKD-004 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** this works by keyboard.
- **Rules and edge cases:**
  1. Enter or Space acts, tested.
  2. Focus ring is visible, tested.
  3. Screen readers hear the label and state, tested.
  4. Tests cover each key, tested.
  5. A shortcut is shown in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.
