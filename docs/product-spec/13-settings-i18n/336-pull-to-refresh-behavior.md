# 13.336 Pull to refresh behavior (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: WKD-001+.

This file details the WKD block: how lists reload on a pull gesture. Every entry follows the entry template.

### WKD-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** pull to refresh is on, off or a button only.
- **Rules and edge cases:**
  1. Button and pull is the default, tested.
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

### WKD-002 Refresh button

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** a refresh button always exists.
- **Rules and edge cases:**
  1. Button has a text name, tested.
  2. Result is announced once, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Failure is plain text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** WKD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Refresh button behavior (unit tests).
  - [ ] Refresh button display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WKD-003 Pull distance

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** the pull distance is a choice.
- **Rules and edge cases:**
  1. Short, standard or long [unverified], tested.
  2. Accidental pulls are avoided, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** WKD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pull distance behavior (unit tests).
  - [ ] Pull distance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WKD-004 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Refresh
- **What it does:** this works by keyboard.
- **Rules and edge cases:**
  1. Enter or Space acts, tested.
  2. Focus ring is visible, tested.
  3. Screen readers hear the label and state, tested.
  4. Tests cover each key, tested.
  5. A shortcut is shown in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** WKD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### WKD-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Refresh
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
- **Dependencies:** WKD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
