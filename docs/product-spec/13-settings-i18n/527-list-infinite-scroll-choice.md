# 13.527 List infinite scroll choice (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: QYZ-001+.

This file details the QYZ block: whether long lists load more as you scroll. Every entry follows the entry template.

### QYZ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> List infinite scroll choice
- **What it does:** lists load as you scroll, show a load more button or use pages.
- **Rules and edge cases:**
  1. Load more button is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QYZ-002 Keyboard

- **Parent / sub-features:** Settings -> Reading -> List infinite scroll choice
- **What it does:** a button is easy to reach.
- **Rules and edge cases:**
  1. Focus stays put after loading, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QYZ-003 Screen readers

- **Parent / sub-features:** Settings -> Reading -> List infinite scroll choice
- **What it does:** new items are announced once.
- **Rules and edge cases:**
  1. Counts are correct, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QYZ-004 Footer

- **Parent / sub-features:** Settings -> Reading -> List infinite scroll choice
- **What it does:** the page end stays reachable.
- **Rules and edge cases:**
  1. Infinite lists never trap focus, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Footer behavior (unit tests).
  - [ ] Footer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QYZ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> List infinite scroll choice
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
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
