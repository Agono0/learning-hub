# 13.516 Redo shortcut behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CLM-002, CLM-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CLM block: which keys redo an undone change. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CLM-002 Conflicts

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
- **What it does:** keys never clash with assistive tools.
- **Rules and edge cases:**
  1. Screen reader keys win, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Conflicts behavior (unit tests).
  - [ ] Conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CLM-003 Help

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
- **What it does:** the shortcut list shows the keys.
- **Rules and edge cases:**
  1. The list follows the cheat sheet, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Help behavior (unit tests).
  - [ ] Help display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
