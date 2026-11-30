# 13.399 Chart data labels (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: RFB-001+.

This file details the RFB block: whether values are written on charts. Every entry follows the entry template.

### RFB-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Chart labels
- **What it does:** labels show always, on focus or never.
- **Rules and edge cases:**
  1. On focus is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RFB-002 Values

- **Parent / sub-features:** Settings -> Interface -> Chart labels
- **What it does:** values are plain text.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Units are named, tested.
  3. Tests cover each, tested.
  4. Rounding is stated, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** RFB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Values behavior (unit tests).
  - [ ] Values display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### RFB-003 Overlap

- **Parent / sub-features:** Settings -> Interface -> Chart labels
- **What it does:** labels never overlap.
- **Rules and edge cases:**
  1. Crowded labels move to a list, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Zoom keeps them usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** RFB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Overlap behavior (unit tests).
  - [ ] Overlap display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RFB-004 Screen readers

- **Parent / sub-features:** Settings -> Interface -> Chart labels
- **What it does:** values are spoken on request.
- **Rules and edge cases:**
  1. Focus reads the value, tested.
  2. The table form has all values, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** RFB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RFB-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Chart labels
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
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** RFB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
