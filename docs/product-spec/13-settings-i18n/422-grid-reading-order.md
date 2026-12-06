# 13.422 Grid reading order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WFL-002, WFL-003, WFL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WFL block: the order cards and tiles are read and tabbed. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WFL-002 Match

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** tab order matches the visual order.
- **Rules and edge cases:**
  1. Right-to-left grids start on the right, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No jumps, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Match behavior (unit tests).
  - [ ] Match display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grids mirror.

### WFL-003 Size changes

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** reflow keeps the order.
- **Rules and edge cases:**
  1. Zoom keeps the order, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Size changes behavior (unit tests).
  - [ ] Size changes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WFL-004 Names

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** each tile has a spoken name.
- **Rules and edge cases:**
  1. Names are text, tested.
  2. Position is available on request, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
