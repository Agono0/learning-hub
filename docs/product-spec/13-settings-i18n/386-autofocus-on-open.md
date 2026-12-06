# 13.386 Autofocus on open (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BHK-003, BHK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BHK block: where focus goes when a page or dialog opens. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BHK-003 Touch keyboards

- **Parent / sub-features:** Settings -> Interface -> Focus on open
- **What it does:** a keyboard does not pop up uninvited.
- **Rules and edge cases:**
  1. Focus on a field opens the keyboard only on tap, tested.
  2. The choice is stated in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch keyboards behavior (unit tests).
  - [ ] Touch keyboards display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BHK-004 Return

- **Parent / sub-features:** Settings -> Interface -> Focus on open
- **What it does:** closing returns focus to the opener.
- **Rules and edge cases:**
  1. The opener is kept, tested.
  2. Tests cover each, tested.
  3. Scroll position is kept, tested.
  4. No lost focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Return behavior (unit tests).
  - [ ] Return display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
