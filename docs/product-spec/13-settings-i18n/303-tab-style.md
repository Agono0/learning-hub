# 13.303 Tab style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FQH-002, FQH-003, FQH-004, FQH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FQH block: how tab bars look and behave. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FQH-002 Overflow

- **Parent / sub-features:** Settings -> Interface -> Tabs
- **What it does:** tab bars handle many tabs.
- **Rules and edge cases:**
  1. Extra tabs go to a menu, tested.
  2. The menu is a text list, tested.
  3. Current tab is always visible, tested.
  4. Tests cover each, tested.
  5. Scroll never hides the current tab, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Overflow behavior (unit tests).
  - [ ] Overflow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Overflow side follows the reading direction.

### FQH-003 Tab keyboard use

- **Parent / sub-features:** Settings -> Interface -> Tabs
- **What it does:** tabs work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move between tabs, tested.
  2. Home and End go to the ends, tested.
  3. Enter or Space opens a tab, tested.
  4. Focus ring is visible, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tab keyboard use behavior (unit tests).
  - [ ] Tab keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### FQH-004 Current tab cue

- **Parent / sub-features:** Settings -> Interface -> Tabs
- **What it does:** the current tab is clear.
- **Rules and edge cases:**
  1. It is marked with a shape or text, not color alone, tested.
  2. It is spoken, tested.
  3. Tests cover each, tested.
  4. The mark meets contrast needs, tested.
  5. It persists after reload, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Current tab cue behavior (unit tests).
  - [ ] Current tab cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FQH-005 Tab style reset

- **Parent / sub-features:** Settings -> Interface -> Tabs
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tab style reset behavior (unit tests).
  - [ ] Tab style reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
