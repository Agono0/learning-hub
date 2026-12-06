# 13.411 Selected row style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HQV-002, HQV-003, HQV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HQV block: how a selected row looks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HQV-002 Not color alone

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** selection is not shown by color alone.
- **Rules and edge cases:**
  1. A mark or outline is always present, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HQV-003 Edge

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** the mark sits on the reading start side.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Touch targets keep the minimum, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Edge behavior (unit tests).
  - [ ] Edge display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### HQV-004 Multiple selection

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** many selected rows stay readable.
- **Rules and edge cases:**
  1. Count is text, tested.
  2. Focus ring differs from selection, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Multiple selection behavior (unit tests).
  - [ ] Multiple selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
