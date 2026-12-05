# 13.325 Date range selection (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: JRD-001+.

This file details the JRD block: how a start and end date are chosen. Every entry follows the entry template.

### JRD-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** ranges are chosen on one calendar, on two calendars or by two typed fields.
- **Rules and edge cases:**
  1. One calendar is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JRD-002 Range text

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** the chosen range is text.
- **Rules and edge cases:**
  1. Start and end are spoken, tested.
  2. Formats follow the date format setting, tested.
  3. Tests cover each, tested.
  4. Invalid order shows a plain message, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JRD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Range text behavior (unit tests).
  - [ ] Range text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates follow the chosen calendar.

### JRD-003 Range keyboard use

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** ranges work by keyboard.
- **Rules and edge cases:**
  1. Enter sets the start then the end, tested.
  2. Escape cancels, tested.
  3. Focus ring is visible, tested.
  4. Tests cover each key, tested.
  5. Arrow keys follow the reading direction, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JRD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Range keyboard use behavior (unit tests).
  - [ ] Range keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### JRD-004 Presets

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** common ranges are one action.
- **Rules and edge cases:**
  1. Presets are text buttons, tested.
  2. Presets localize, tested.
  3. Tests cover each, tested.
  4. Week start follows the setting, tested.
  5. Presets can be hidden, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JRD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Presets behavior (unit tests).
  - [ ] Presets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Week start follows the setting.

### JRD-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Date ranges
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JRD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
