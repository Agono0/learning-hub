# 13.591 Shortcut hint display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BTM-002, BTM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BTM block: whether menus show their key shortcuts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BTM-002 Keyboard

- **Parent / sub-features:** Settings -> Help -> Shortcut hint display
- **What it does:** hints help keyboard users.
- **Rules and edge cases:**
  1. Keys use the platform names, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hints sit on the end side.

### BTM-004 Conflicts

- **Parent / sub-features:** Settings -> Help -> Shortcut hint display
- **What it does:** conflicts with assistive tools are avoided.
- **Rules and edge cases:**
  1. Screen reader keys win, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Conflicts behavior (unit tests).
  - [ ] Conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hints sit on the end side.
