# 13.330 Notification dot style (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: PDW-001+.

This file details the PDW block: how small unread markers look. Every entry follows the entry template.

### PDW-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** markers show as a dot, a count or a text word.
- **Rules and edge cases:**
  1. Dot is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PDW-002 Spoken form

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** unread state is spoken.
- **Rules and edge cases:**
  1. The marker has a text name, tested.
  2. Counts are spoken, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** PDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PDW-003 Count cap

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** large counts are capped.
- **Rules and edge cases:**
  1. The cap is shown as text, tested.
  2. Tests cover each, tested.
  3. Digits follow the numeral setting, tested.
  4. Exact count is on the list, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** PDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Count cap behavior (unit tests).
  - [ ] Count cap display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PDW-004 Marker position

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** markers sit on the reading end corner.
- **Rules and edge cases:**
  1. Position mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. The target stays touch safe, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** PDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marker position behavior (unit tests).
  - [ ] Marker position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position mirrors.

### PDW-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Indicators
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
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** PDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
