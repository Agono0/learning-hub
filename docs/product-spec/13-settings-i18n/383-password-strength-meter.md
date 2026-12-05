# 13.383 Password strength meter (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: XYD-001+.

This file details the XYD block: how password strength is shown. Every entry follows the entry template.

### XYD-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** strength shows as text, a bar with text or nothing.
- **Rules and edge cases:**
  1. Bar with text is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### XYD-002 Not color alone

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** strength is a word, not only a color.
- **Rules and edge cases:**
  1. Words are weak, fair and strong, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** XYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XYD-003 Advice

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** advice is short and useful.
- **Rules and edge cases:**
  1. Tips are plain, tested.
  2. No forced character rules are shown as facts, tested.
  3. Tests cover each, tested.
  4. Tips can be hidden, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** XYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Advice behavior (unit tests).
  - [ ] Advice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XYD-004 Privacy

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** the check runs on the device.
- **Rules and edge cases:**
  1. The password is never sent for the meter, tested.
  2. The statement shows in text, tested.
  3. Tests cover each, tested.
  4. No password is stored by the meter, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** XYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XYD-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Password hints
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
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** XYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
