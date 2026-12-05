# 13.520 Favorite marker placement (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: HQR-001+.

This file details the HQR block: where the favorite mark sits on an item. Every entry follows the entry template.

### HQR-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Favorite marker placement
- **What it does:** the mark sits at the start, the end or only on hover.
- **Rules and edge cases:**
  1. End is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HQR-002 Not hover only

- **Parent / sub-features:** Settings -> Appearance -> Favorite marker placement
- **What it does:** touch users see the mark.
- **Rules and edge cases:**
  1. Hover only is never the default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** HQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not hover only behavior (unit tests).
  - [ ] Not hover only display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Start and end follow the reading direction.

### HQR-003 State

- **Parent / sub-features:** Settings -> Appearance -> Favorite marker placement
- **What it does:** the state is also written in text for readers.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** HQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] State behavior (unit tests).
  - [ ] State display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Start and end follow the reading direction.

### HQR-004 Targets

- **Parent / sub-features:** Settings -> Appearance -> Favorite marker placement
- **What it does:** the mark is a full-size target.
- **Rules and edge cases:**
  1. The minimum target size holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** HQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Targets behavior (unit tests).
  - [ ] Targets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Start and end follow the reading direction.

### HQR-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Favorite marker placement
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
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** HQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
