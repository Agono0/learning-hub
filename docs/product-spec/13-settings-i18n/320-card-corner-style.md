# 13.320 Card corner style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BCW-002, BCW-003, BCW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BCW block: how card corners and edges look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BCW-002 Edge cue

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** card edges show by line or shadow.
- **Rules and edge cases:**
  1. Edge is visible without shadow, tested.
  2. Contrast meets the minimum, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Edge cue behavior (unit tests).
  - [ ] Edge cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BCW-003 Card click area

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** the whole card can be the target.
- **Rules and edge cases:**
  1. One main target per card, tested.
  2. Nested actions stay separate, tested.
  3. Tests cover each, tested.
  4. Focus ring follows the shape, tested.
  5. Screen readers hear one name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Card click area behavior (unit tests).
  - [ ] Card click area display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BCW-004 Card order

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** cards follow the reading direction.
- **Rules and edge cases:**
  1. Grids fill from the reading start side, tested.
  2. Order matches focus order, tested.
  3. Tests cover each, tested.
  4. Reflow keeps order, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Card order behavior (unit tests).
  - [ ] Card order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grids mirror.
