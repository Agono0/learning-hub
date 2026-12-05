# 13.573 Block list display (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: RHZ-001+.

This file details the RHZ block: how the list of blocked people is shown. Every entry follows the entry template.

### RHZ-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** names, names with dates or count only.
- **Rules and edge cases:**
  1. Names is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RHZ-002 Control

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** unblock is one action.
- **Rules and edge cases:**
  1. A short confirmation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** RHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### RHZ-003 Privacy

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** the list stays on the account.
- **Rules and edge cases:**
  1. No one else sees it, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** RHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### RHZ-004 Accessibility

- **Parent / sub-features:** Settings -> Privacy -> Block list display
- **What it does:** the list works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear each row, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** RHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### RHZ-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Block list display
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
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** RHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
