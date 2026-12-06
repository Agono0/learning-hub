# 13.573 Block list display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RHZ-002, RHZ-003, RHZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RHZ block: how the list of blocked people is shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RHZ-002 Control

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** unblock is one action.
- **Rules and edge cases:**
  1. A short confirmation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### RHZ-003 Privacy

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** the list stays on the account.
- **Rules and edge cases:**
  1. No one else sees it, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### RHZ-004 Accessibility

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** the list works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear each row, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.
