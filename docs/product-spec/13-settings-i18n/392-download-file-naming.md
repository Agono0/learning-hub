# 13.392 Download file naming (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: JPS-001+.

This file details the JPS block: how downloaded files are named. Every entry follows the entry template.

### JPS-001 Style choices

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** names use the title, the title and date, or a plain number.
- **Rules and edge cases:**
  1. Title and date is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JPS-002 Characters

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** names stay safe on every system.
- **Rules and edge cases:**
  1. Arabic letters are kept, tested.
  2. Unsafe characters are replaced and listed in text, tested.
  3. Tests cover each, tested.
  4. Length is limited and shown, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** JPS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Characters behavior (unit tests).
  - [ ] Characters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JPS-003 Dates

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** dates follow the chosen formats.
- **Rules and edge cases:**
  1. Digits follow the numeral setting in names only if chosen, tested.
  2. A plain form is the default, tested.
  3. Tests cover each, tested.
  4. Preview shows a sample, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** JPS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dates behavior (unit tests).
  - [ ] Dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits default to Western in file names [unverified].

### JPS-004 Duplicates

- **Parent / sub-features:** Settings -> Data -> File names
- **What it does:** same names never overwrite silently.
- **Rules and edge cases:**
  1. A counter is added, tested.
  2. The counter is shown in text, tested.
  3. Tests cover each, tested.
  4. No file is lost, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** JPS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Duplicates behavior (unit tests).
  - [ ] Duplicates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JPS-005 Reset

- **Parent / sub-features:** Settings -> Data -> File names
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
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** JPS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
