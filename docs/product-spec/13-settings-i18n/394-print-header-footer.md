# 13.394 Print header and footer (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: LRV-001+.

This file details the LRV block: what small lines print at the top and bottom. Every entry follows the entry template.

### LRV-001 Style choices

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** headers show the title and date, page numbers only or nothing.
- **Rules and edge cases:**
  1. Title and date is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LRV-002 Page numbers

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** page numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Format is page and total, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** LRV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Page numbers behavior (unit tests).
  - [ ] Page numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### LRV-003 Position

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** positions follow the reading direction.
- **Rules and edge cases:**
  1. Start and end sides mirror, tested.
  2. Center stays center, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** LRV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Positions mirror.

### LRV-004 Privacy

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** headers hold no private data by default.
- **Rules and edge cases:**
  1. The learner's name is opt-in, tested.
  2. Wording is plain, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** LRV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LRV-005 Reset

- **Parent / sub-features:** Settings -> Data -> Print headers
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
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** LRV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
