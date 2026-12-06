# 13.388 Tab key in editors (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DKM-002, DKM-003, DKM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DKM block: whether Tab moves focus or inserts an indent. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DKM-002 Keyboard traps

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** focus is never trapped.
- **Rules and edge cases:**
  1. Escape then Tab leaves the editor, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the rule once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard traps behavior (unit tests).
  - [ ] Keyboard traps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DKM-003 Lists

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** indent works inside lists.
- **Rules and edge cases:**
  1. Shift with Tab outdents, tested.
  2. Indent direction follows the reading direction, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Lists behavior (unit tests).
  - [ ] Lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent follows the reading start side.

### DKM-004 Code blocks

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** code blocks may keep tabs.
- **Rules and edge cases:**
  1. Tab inserts a tab there if chosen, tested.
  2. Spaces are an option, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Code blocks behavior (unit tests).
  - [ ] Code blocks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
