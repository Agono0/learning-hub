# 13.294 Sort and filter memory (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DLW-001, DLW-002, DLW-003, DLW-004, DLW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DLW block: whether lists remember their sort and filter. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DLW-001 Memory modes

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** lists remember sort and filter per list, for the session or never.
- **Rules and edge cases:**
  1. Per list is the default, tested.
  2. Never resets on every visit, tested.
  3. The choice persists per device, tested.
  4. A note shows the active filter, tested.
  5. Clear filters is always one action, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Memory modes behavior (unit tests).
  - [ ] Memory modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLW-002 Active filter display

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** active filters are always visible.
- **Rules and edge cases:**
  1. A chip row lists active filters, tested.
  2. Chips have text names, tested.
  3. Count of shown items is text, tested.
  4. Tests cover each, tested.
  5. Screen readers hear changes politely, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Chips.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** DLW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Active filter display behavior (unit tests).
  - [ ] Active filter display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chip order follows the reading direction.

### DLW-003 Memory scope

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** memory is local to the device.
- **Rules and edge cases:**
  1. No server holds sort or filter, tested.
  2. Clearing data clears memory, tested.
  3. Shared lists remember the learner's own choices, tested.
  4. Tests assert no network use, tested.
  5. A cap evicts the oldest, tested.
- **Data:** Local values with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** DLW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory scope behavior (unit tests).
  - [ ] Memory scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLW-004 Memory and exports

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** exports follow the visible list only if the user chooses.
- **Rules and edge cases:**
  1. The export screen states the scope, tested.
  2. Default scope is all items, tested.
  3. Tests cover each, tested.
  4. No hidden filter silently trims an export, tested.
  5. Counts are shown before export, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** DLW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory and exports behavior (unit tests).
  - [ ] Memory and exports display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLW-005 Memory reset

- **Parent / sub-features:** Settings -> Interface -> Lists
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** DLW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory reset behavior (unit tests).
  - [ ] Memory reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
