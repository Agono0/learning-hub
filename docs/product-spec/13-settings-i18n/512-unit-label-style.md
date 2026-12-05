# 13.512 Unit label style (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: SZB-001+.

This file details the SZB block: how units are written next to numbers. Every entry follows the entry template.

### SZB-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Unit label style
- **What it does:** units show as symbols or as words.
- **Rules and edge cases:**
  1. Symbols is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; units.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SZB-002 Screen readers

- **Parent / sub-features:** Settings -> Language -> Unit label style
- **What it does:** units are read as words.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; units.
- **Dependencies:** SZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Units keep their own direction.

### SZB-003 Arabic text

- **Parent / sub-features:** Settings -> Language -> Unit label style
- **What it does:** Arabic unit names are proposals.
- **Rules and edge cases:**
  1. Names are marked [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; units.
- **Dependencies:** SZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Units keep their own direction.

### SZB-004 Spacing

- **Parent / sub-features:** Settings -> Language -> Unit label style
- **What it does:** numbers and units keep a stated space.
- **Rules and edge cases:**
  1. Wrapping never splits them, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; units.
- **Dependencies:** SZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spacing behavior (unit tests).
  - [ ] Spacing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Units keep their own direction.

### SZB-005 Reset

- **Parent / sub-features:** Settings -> Language -> Unit label style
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
- **Repo placement:** Settings -> Language; units.
- **Dependencies:** SZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
