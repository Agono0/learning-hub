# 13.307 Radio group layout (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LDP-002, LDP-003, LDP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LDP block: how choice groups are laid out. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LDP-002 Group name

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** each group has a spoken name.
- **Rules and edge cases:**
  1. The name is text, tested.
  2. The name localizes, tested.
  3. Required groups say so, tested.
  4. Tests cover each, tested.
  5. Errors name the group, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Group name behavior (unit tests).
  - [ ] Group name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Name localizes.

### LDP-003 Radio keyboard use

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** groups work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move and select, tested.
  2. Tab enters and leaves the group, tested.
  3. Focus ring is visible, tested.
  4. Selected item is spoken, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Radio keyboard use behavior (unit tests).
  - [ ] Radio keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### LDP-004 Wrapping

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** long labels wrap.
- **Rules and edge cases:**
  1. Labels never truncate, tested.
  2. Rows keep spacing, tested.
  3. Tests cover each, tested.
  4. Zoom keeps groups usable, tested.
  5. Text size is respected, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wrapping behavior (unit tests).
  - [ ] Wrapping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Wrapping follows the language.
