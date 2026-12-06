# 13.529 Table row striping (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SBC-002, SBC-003, SBC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SBC block: whether table rows alternate in tint. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SBC-002 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Table row striping
- **What it does:** stripes keep text contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Not color alone, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SBC-003 Print

- **Parent / sub-features:** Settings -> Appearance -> Table row striping
- **What it does:** print uses its own color mode.
- **Rules and edge cases:**
  1. Print color mode stays separate, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SBC-004 Selection

- **Parent / sub-features:** Settings -> Appearance -> Table row striping
- **What it does:** selected rows stay clear.
- **Rules and edge cases:**
  1. The selected row style wins, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Selection behavior (unit tests).
  - [ ] Selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
