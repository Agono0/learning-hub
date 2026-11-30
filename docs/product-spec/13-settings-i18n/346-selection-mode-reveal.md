# 13.346 Selection mode reveal (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: JMT-001+.

This file details the JMT block: how list rows become selectable. Every entry follows the entry template.

### JMT-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Selection
- **What it does:** checkboxes show always, on hover, or after a long press.
- **Rules and edge cases:**
  1. After a long press is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JMT-002 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Selection
- **What it does:** this works by keyboard.
- **Rules and edge cases:**
  1. Enter or Space acts, tested.
  2. Focus ring is visible, tested.
  3. Screen readers hear the label and state, tested.
  4. Tests cover each key, tested.
  5. Space selects the focused row, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** JMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### JMT-003 Selection count

- **Parent / sub-features:** Settings -> Interface -> Selection
- **What it does:** the count of selected rows is text.
- **Rules and edge cases:**
  1. Count is spoken, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Select all and clear are labeled, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** JMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Selection count behavior (unit tests).
  - [ ] Selection count display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### JMT-004 Range select

- **Parent / sub-features:** Settings -> Interface -> Selection
- **What it does:** range select has a keyboard form.
- **Rules and edge cases:**
  1. Shift with arrows extends, tested.
  2. A touch form exists, tested.
  3. Tests cover each, tested.
  4. Order follows the list, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** JMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Range select behavior (unit tests).
  - [ ] Range select display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows list order.

### JMT-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Selection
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** JMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
