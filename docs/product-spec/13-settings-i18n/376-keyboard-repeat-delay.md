# 13.376 Keyboard repeat delay (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: PRZ-001+.

This file details the PRZ block: how fast held keys repeat in the app. Every entry follows the entry template.

### PRZ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
- **What it does:** repeat follows the system, is slower or is off.
- **Rules and edge cases:**
  1. Follows the system is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PRZ-002 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
- **What it does:** the setting covers app shortcuts and fields.
- **Rules and edge cases:**
  1. System typing is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** PRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PRZ-003 Sticky keys

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
- **What it does:** sticky key use is respected.
- **Rules and edge cases:**
  1. Shortcuts work with sticky keys, tested.
  2. Help text points to the system, tested.
  3. Tests cover each, tested.
  4. No conflict with the system, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** PRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Sticky keys behavior (unit tests).
  - [ ] Sticky keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PRZ-004 Test field

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
- **What it does:** a test field shows the effect.
- **Rules and edge cases:**
  1. Typing in it changes nothing, tested.
  2. Digits in either set are read, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** PRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Test field behavior (unit tests).
  - [ ] Test field display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### PRZ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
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
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** PRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
