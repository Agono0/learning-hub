# 13.269 List sort order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VFK-001, VFK-002, VFK-003, VFK-004, VFK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VFK block: how text is sorted in lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VFK-001 Sort rule choice

- **Parent / sub-features:** Settings -> Language and region -> Sorting
- **What it does:** sorting follows the locale or a simple code order.
- **Rules and edge cases:**
  1. Follow the locale is the default, tested.
  2. Code order is a plain option, tested.
  3. The choice persists per device, tested.
  4. A preview shows a sample list, tested.
  5. Stored data is never reordered, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; lists.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Sort rule choice behavior (unit tests).
  - [ ] Sort rule choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic sorting follows the platform rules [unverified].

### VFK-002 Digits in sort

- **Parent / sub-features:** Settings -> Language and region -> Sorting
- **What it does:** numbers inside text sort by value where chosen.
- **Rules and edge cases:**
  1. Natural order is the default, tested.
  2. Plain order is an option, tested.
  3. Digits in either set sort the same way, tested.
  4. Tests cover each, tested.
  5. Help text shows an example, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Language and region; lists.
- **Dependencies:** VFK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Digits in sort behavior (unit tests).
  - [ ] Digits in sort display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both digit sets sort alike.

### VFK-003 Diacritics in sort

- **Parent / sub-features:** Settings -> Language and region -> Sorting
- **What it does:** diacritics are ignored at first level by default.
- **Rules and edge cases:**
  1. The rule is stated in help, tested.
  2. A stricter option exists, tested.
  3. Tests cover Arabic and Latin samples, tested.
  4. The choice persists per device, tested.
  5. Stored text is unchanged, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Language and region; lists.
- **Dependencies:** VFK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Diacritics in sort behavior (unit tests).
  - [ ] Diacritics in sort display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic marks are ignored at first level, a proposal [unverified].

### VFK-004 Sort stability

- **Parent / sub-features:** Settings -> Language and region -> Sorting
- **What it does:** equal items keep their earlier order.
- **Rules and edge cases:**
  1. Sorting is stable, tested.
  2. Ties break by date added, tested.
  3. The rule is in help, tested.
  4. Tests cover ties, tested.
  5. No random order, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Language and region; lists.
- **Dependencies:** VFK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Sort stability behavior (unit tests).
  - [ ] Sort stability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### VFK-005 Sort settings reset

- **Parent / sub-features:** Settings -> Language and region -> Sorting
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
- **Repo placement:** Settings -> Language and region; lists.
- **Dependencies:** VFK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Sort settings reset behavior (unit tests).
  - [ ] Sort settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
