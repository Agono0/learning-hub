# 13.526 Roaming data caution (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: PXY-001+.

This file details the PXY block: how the app acts when roaming. Every entry follows the entry template.

### PXY-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Roaming data caution
- **What it does:** no change, caution on large items or hold large items.
- **Rules and edge cases:**
  1. Caution on large items is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PXY-002 Detection

- **Parent / sub-features:** Settings -> Performance -> Roaming data caution
- **What it does:** detection depends on the device.
- **Rules and edge cases:**
  1. No guess when unsure [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** PXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Detection behavior (unit tests).
  - [ ] Detection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PXY-003 Control

- **Parent / sub-features:** Settings -> Performance -> Roaming data caution
- **What it does:** the user can always continue.
- **Rules and edge cases:**
  1. One action overrides the hold, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** PXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PXY-004 Privacy

- **Parent / sub-features:** Settings -> Performance -> Roaming data caution
- **What it does:** no location is read for this.
- **Rules and edge cases:**
  1. Only the device network state is used, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** PXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PXY-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Roaming data caution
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
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** PXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
