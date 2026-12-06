# 13.419 Duplicate item naming (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SBH-002, SBH-003, SBH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SBH block: how a copy of an item is named. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SBH-002 Wording

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** the added word localizes.
- **Rules and edge cases:**
  1. Order follows the reading direction, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Spoken in words, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Added word sits by the reading rules.

### SBH-003 Digits

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Search finds both, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### SBH-004 Length

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** long names are shortened safely.
- **Rules and edge cases:**
  1. Cuts never split a letter join, tested.
  2. The full name stays reachable, tested.
  3. Tests cover each, tested.
  4. Limits are shown, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Length behavior (unit tests).
  - [ ] Length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts respect Arabic joins [unverified].
