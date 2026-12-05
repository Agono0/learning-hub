# 13.605 Middle click behavior (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: SLD-001+.

This file details the SLD block: what the middle button does on links. Every entry follows the entry template.

### SLD-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Middle click behavior
- **What it does:** open in a new tab, paste or do nothing.
- **Rules and edge cases:**
  1. Open in a new tab is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SLD-002 Alternatives

- **Parent / sub-features:** Settings -> Accessibility -> Middle click behavior
- **What it does:** every action has a menu route.
- **Rules and edge cases:**
  1. Keyboard route exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** SLD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SLD-003 Safety

- **Parent / sub-features:** Settings -> Accessibility -> Middle click behavior
- **What it does:** unknown links never open silently.
- **Rules and edge cases:**
  1. Link open in choice applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** SLD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Safety behavior (unit tests).
  - [ ] Safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SLD-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Middle click behavior
- **What it does:** the setting covers links in app content.
- **Rules and edge cases:**
  1. System behavior is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** SLD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SLD-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Middle click behavior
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
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** SLD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
