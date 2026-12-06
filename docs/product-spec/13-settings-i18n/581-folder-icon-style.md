# 13.581 Folder icon style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HYR-002, HYR-003, HYR-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HYR block: how folders are drawn. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HYR-002 Labels

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** the name is always visible.
- **Rules and edge cases:**
  1. Icons never replace names, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Labels behavior (unit tests).
  - [ ] Labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### HYR-003 Mirroring

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** icons follow the mirroring rule.
- **Rules and edge cases:**
  1. Directional parts mirror, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### HYR-004 Consistency

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** one style covers all folders.
- **Rules and edge cases:**
  1. Custom icons keep the same weight, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.
