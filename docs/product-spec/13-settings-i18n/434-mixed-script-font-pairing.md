# 13.434 Mixed script font pairing (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: NDJ-001+.

This file details the NDJ block: how Arabic and Latin fonts are matched in one line. Every entry follows the entry template.

### NDJ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** pairs follow the app default, match heights or use the system fonts.
- **Rules and edge cases:**
  1. App default is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NDJ-002 Height match

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** Latin letters match the Arabic size.
- **Rules and edge cases:**
  1. Scale adjustment is tested, tested.
  2. Lines keep one height, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** NDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Height match behavior (unit tests).
  - [ ] Height match display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes are balanced.

### NDJ-003 Digits

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** digits keep the chosen set and style.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** NDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NDJ-004 Missing glyphs

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** missing glyphs fall back safely.
- **Rules and edge cases:**
  1. No empty boxes in tests, tested.
  2. Fallback order is listed, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** NDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Missing glyphs behavior (unit tests).
  - [ ] Missing glyphs display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NDJ-005 Reset

- **Parent / sub-features:** Settings -> Language -> Font pairing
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
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** NDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
