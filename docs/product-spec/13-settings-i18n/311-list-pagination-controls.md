# 13.311 List pagination controls (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: QJL-001+.

This file details the QJL block: how long lists split into pages. Every entry follows the entry template.

### QJL-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** lists use page links, next and previous only, or load more.
- **Rules and edge cases:**
  1. Next and previous is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QJL-002 Page size

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** the learner picks how many rows per page.
- **Rules and edge cases:**
  1. Choices are ten, twenty-five or fifty [unverified], tested.
  2. The choice persists per device, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Changing size keeps the position, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** QJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Page size behavior (unit tests).
  - [ ] Page size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QJL-003 Pagination keyboard use

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** controls work by keyboard.
- **Rules and edge cases:**
  1. Tab reaches each control, tested.
  2. Enter opens a page, tested.
  3. Current page is spoken, tested.
  4. Focus ring is visible, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** QJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pagination keyboard use behavior (unit tests).
  - [ ] Pagination keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow icons mirror.

### QJL-004 Load more

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** load more keeps focus.
- **Rules and edge cases:**
  1. New rows are announced as a count, tested.
  2. Focus moves to the first new row, tested.
  3. Tests cover each, tested.
  4. Errors are plain text, tested.
  5. Position survives reload, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** QJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Load more behavior (unit tests).
  - [ ] Load more display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QJL-005 Reset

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
- **Dependencies:** QJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
