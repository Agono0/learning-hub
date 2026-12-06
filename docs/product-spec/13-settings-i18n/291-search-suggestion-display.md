# 13.291 Search suggestion display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YBN-001, YBN-002, YBN-003, YBN-004, YBN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YBN block: what shows while the learner types in a search box. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YBN-001 Suggestion modes

- **Parent / sub-features:** Settings -> Interface -> Search
- **What it does:** suggestions show recent searches, matches or nothing.
- **Rules and edge cases:**
  1. Recent searches and matches is the default, tested.
  2. Nothing is always available, tested.
  3. The choice persists per device, tested.
  4. A preview box shows each, tested.
  5. Suggestions never open without typing, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Suggestion modes behavior (unit tests).
  - [ ] Suggestion modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The list aligns with the field direction.

### YBN-002 Recent searches

- **Parent / sub-features:** Settings -> Interface -> Search
- **What it does:** recent searches stay on the device.
- **Rules and edge cases:**
  1. A cap of ten evicts the oldest, tested.
  2. Clear is one action, tested.
  3. Private content is never stored in recent searches by default, tested.
  4. Tests cover the cap, tested.
  5. No data leaves the device, tested.
- **Data:** Local list with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** List.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** YBN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Recent searches behavior (unit tests).
  - [ ] Recent searches display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Entries keep their own direction.

### YBN-003 Suggestion keyboard use

- **Parent / sub-features:** Settings -> Interface -> Search
- **What it does:** suggestions work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move through the list, tested.
  2. Enter picks the item, tested.
  3. Escape closes the list, tested.
  4. The input keeps focus, tested.
  5. Screen readers hear the count, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** YBN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Suggestion keyboard use behavior (unit tests).
  - [ ] Suggestion keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow list order, not direction.

### YBN-004 Suggestion privacy

- **Parent / sub-features:** Settings -> Interface -> Search
- **What it does:** suggestions never expose hidden content.
- **Rules and edge cases:**
  1. Role limits apply, tested.
  2. Hidden items never appear, tested.
  3. Learner data follows role limits, tested.
  4. Tests cover roles, tested.
  5. No cross-workspace suggestions (ARE-585), tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** YBN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Suggestion privacy behavior (unit tests).
  - [ ] Suggestion privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YBN-005 Search display reset

- **Parent / sub-features:** Settings -> Interface -> Search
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
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** YBN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Search display reset behavior (unit tests).
  - [ ] Search display reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
