# 13.492 Undo toast duration (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SYZ-002, SYZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SYZ block: how long the undo message stays. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SYZ-002 Time

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
- **What it does:** longer times help slower readers.
- **Rules and edge cases:**
  1. The message never vanishes while focused, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the toast position setting.

### SYZ-004 Persistence

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
- **What it does:** undo outlasts the message.
- **Rules and edge cases:**
  1. Undo stays in the menu for a stated time, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Persistence behavior (unit tests).
  - [ ] Persistence display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the toast position setting.
