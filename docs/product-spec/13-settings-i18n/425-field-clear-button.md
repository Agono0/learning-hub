# 13.425 Field clear button (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BKY-002, BKY-003, BKY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BKY block: whether fields show a clear button. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BKY-002 Name

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** the button has a text name.
- **Rules and edge cases:**
  1. Name says clear and the field name, tested.
  2. Name localizes, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Name behavior (unit tests).
  - [ ] Name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BKY-003 Position

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** the button sits on the reading end side.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Touch targets keep the minimum, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### BKY-004 Undo

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** clearing can be undone.
- **Rules and edge cases:**
  1. Undo is one action, tested.
  2. Focus returns to the field, tested.
  3. Tests cover each, tested.
  4. No data is lost silently, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
