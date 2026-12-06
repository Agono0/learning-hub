# 13.227 Reading progress indicator (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PVY-001, PVY-002, PVY-003, PVY-004, PVY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PVY block: how the app shows how far the learner is in a document. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PVY-001 Indicator style

- **Parent / sub-features:** Settings -> Reading -> Progress
- **What it does:** progress shows as a bar, a percent, a page count or nothing.
- **Rules and edge cases:**
  1. Bar is the default, tested.
  2. Nothing is always available, tested.
  3. The style applies to document surfaces only, tested.
  4. It persists per device, tested.
  5. A preview shows each style, tested.
- **Data:** Per-device style.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Indicator style behavior (unit tests).
  - [ ] Indicator style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills from the reading-start side.

### PVY-002 Indicator placement

- **Parent / sub-features:** Settings -> Reading -> Progress
- **What it does:** the indicator sits at the top or bottom edge.
- **Rules and edge cases:**
  1. Top is the default, tested.
  2. It never overlaps the toolbar, tested.
  3. Placement persists per device, tested.
  4. Tests cover phone and desktop, tested.
  5. It hides in focus mode, tested.
- **Data:** Per-device placement.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** PVY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Indicator placement behavior (unit tests).
  - [ ] Indicator placement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PVY-003 Progress accuracy

- **Parent / sub-features:** Settings -> Reading -> Progress
- **What it does:** progress reflects the scrolled share of content.
- **Rules and edge cases:**
  1. Images and tables count by their height, tested.
  2. Collapsed sections count as visible, tested.
  3. Values round to whole percents, tested.
  4. Progress never leaves the device, tested.
  5. Tests cover long documents, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** PVY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Progress accuracy behavior (unit tests).
  - [ ] Progress accuracy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Percent signs follow the numeral setting.

### PVY-004 Time left estimate

- **Parent / sub-features:** Settings -> Reading -> Progress
- **What it does:** an optional estimate shows minutes left to read.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. The pace is a fixed average, a proposal [unverified], tested.
  3. The estimate shows as a range, tested.
  4. It hides below one minute, tested.
  5. It never ranks or compares learners, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** PVY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Time left estimate behavior (unit tests).
  - [ ] Time left estimate display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PVY-005 Indicator reset

- **Parent / sub-features:** Settings -> Reading -> Progress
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
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** PVY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Indicator reset behavior (unit tests).
  - [ ] Indicator reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
