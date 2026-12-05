# 13.569 QR code display size (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: MCV-001+.

This file details the MCV block: how large a QR code shows. Every entry follows the entry template.

### MCV-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** small, standard or full width.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MCV-002 Scanning

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** large codes are easier to scan.
- **Rules and edge cases:**
  1. A quiet border is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** MCV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scanning behavior (unit tests).
  - [ ] Scanning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCV-003 Alternative

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** the address is also shown as text.
- **Rules and edge cases:**
  1. Copy is available, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** MCV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Alternative behavior (unit tests).
  - [ ] Alternative display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCV-004 Brightness

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** the screen is not changed by the app.
- **Rules and edge cases:**
  1. No hidden brightness change, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** MCV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Brightness behavior (unit tests).
  - [ ] Brightness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCV-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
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
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** MCV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
