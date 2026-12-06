# 13.691 Page turn animation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MOH-002, MOH-003, MOH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MOH block: how pages change in the reader. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MOH-002 Motion

- **Parent / sub-features:** Settings -> Reading -> Page turn animation
- **What it does:** reduced motion removes effects.
- **Rules and edge cases:**
  1. A plain switch is used, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reader.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Turns run along the reading direction.

### MOH-003 Position

- **Parent / sub-features:** Settings -> Reading -> Page turn animation
- **What it does:** the reading position is kept.
- **Rules and edge cases:**
  1. Position is saved, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reader.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Turns run along the reading direction.

### MOH-004 Mirroring

- **Parent / sub-features:** Settings -> Reading -> Page turn animation
- **What it does:** turns follow the reading direction.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reader.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Turns run along the reading direction.
