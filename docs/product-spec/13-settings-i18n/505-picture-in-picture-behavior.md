# 13.505 Picture in picture behavior (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: JQR-001+.

This file details the JQR block: whether video floats when you leave the page. Every entry follows the entry template.

### JQR-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** video floats, pauses or stops when you leave.
- **Rules and edge cases:**
  1. Pauses is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JQR-002 Control

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** the user chooses, not the app.
- **Rules and edge cases:**
  1. No auto float by default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** JQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window sits at the end corner [unverified].

### JQR-003 Controls

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** floating video has labelled controls.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear each control, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** JQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Controls behavior (unit tests).
  - [ ] Controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window sits at the end corner [unverified].

### JQR-004 Support

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** support depends on the device.
- **Rules and edge cases:**
  1. Unsupported devices pause, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** JQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window sits at the end corner [unverified].

### JQR-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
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
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** JQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
