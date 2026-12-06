# 13.397 Table column visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PCX-002, PCX-003, PCX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PCX block: which columns a table shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PCX-002 Menu

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** a text menu lists columns.
- **Rules and edge cases:**
  1. Each has a checkbox, tested.
  2. Required columns cannot be hidden, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Menu behavior (unit tests).
  - [ ] Menu display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### PCX-003 Persistence

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** the choice persists per table.
- **Rules and edge cases:**
  1. Per device, tested.
  2. Cleared with one action, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Persistence behavior (unit tests).
  - [ ] Persistence display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PCX-004 Print

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** printing follows the choice.
- **Rules and edge cases:**
  1. Hidden columns do not print, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
