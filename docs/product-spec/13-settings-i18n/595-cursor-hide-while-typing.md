# 13.595 Cursor hide while typing (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: GYR-001+.

This file details the GYR block: whether the mouse pointer hides while typing. Every entry follows the entry template.

### GYR-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
- **What it does:** hide, keep or hide after a pause.
- **Rules and edge cases:**
  1. Hide after a pause is the default, tested.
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

### GYR-002 Return

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
- **What it does:** moving the mouse brings it back at once.
- **Rules and edge cases:**
  1. No lag, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** GYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Return behavior (unit tests).
  - [ ] Return display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GYR-003 Low vision

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
- **What it does:** users who need the pointer can keep it.
- **Rules and edge cases:**
  1. Keep is one choice, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** GYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Low vision behavior (unit tests).
  - [ ] Low vision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GYR-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
- **What it does:** the setting covers app text fields.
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
- **Dependencies:** GYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GYR-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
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
- **Dependencies:** GYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
