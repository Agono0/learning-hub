# 13.237 Table scroll behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HNQ-001, HNQ-002, HNQ-003, HNQ-004, HNQ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HNQ block: how wide tables behave on narrow screens. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HNQ-001 Wide table mode

- **Parent / sub-features:** Settings -> Reading -> Tables
- **What it does:** wide tables scroll sideways, stack, or shrink.
- **Rules and edge cases:**
  1. Scroll is the default, tested.
  2. Stack turns rows into cards, tested.
  3. Shrink never goes below a readable size, tested.
  4. The choice persists per device, tested.
  5. A preview table shows each, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Wide table mode behavior (unit tests).
  - [ ] Wide table mode display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scroll starts at the reading-start edge.

### HNQ-002 Sticky header row

- **Parent / sub-features:** Settings -> Reading -> Tables
- **What it does:** the header row can stay visible while scrolling.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On keeps the header above rows, tested.
  3. Long headers wrap, tested.
  4. The header never covers content, tested.
  5. Tests cover tall tables, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HNQ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Sticky header row behavior (unit tests).
  - [ ] Sticky header row display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HNQ-003 Sticky first column

- **Parent / sub-features:** Settings -> Reading -> Tables
- **What it does:** the first column can stay visible while scrolling sideways.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On keeps the first column at the reading-start edge, tested.
  3. Width caps at a third of the screen, tested.
  4. It never hides cells, tested.
  5. Tests cover wide tables, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HNQ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Sticky first column behavior (unit tests).
  - [ ] Sticky first column display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The column sits on the right in RTL.

### HNQ-004 Table keyboard use

- **Parent / sub-features:** Settings -> Reading -> Tables
- **What it does:** tables are operable by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move between cells in a focus mode, tested.
  2. Escape leaves the mode, tested.
  3. Screen readers announce row and column names, tested.
  4. Focus never traps, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Focus ring.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HNQ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Table keyboard use behavior (unit tests).
  - [ ] Table keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### HNQ-005 Table settings reset

- **Parent / sub-features:** Settings -> Reading -> Tables
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HNQ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Table settings reset behavior (unit tests).
  - [ ] Table settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
