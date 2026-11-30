# 13.390 Back button behavior (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: GMP-001+.

This file details the GMP block: what the back button closes first. Every entry follows the entry template.

### GMP-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** back closes the top layer, goes to the previous page or asks first.
- **Rules and edge cases:**
  1. Closes the top layer is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GMP-002 Layers

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** menus and dialogs close before pages change.
- **Rules and edge cases:**
  1. Order is stated in text, tested.
  2. Tests cover each, tested.
  3. Focus returns to the opener, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** GMP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Layers behavior (unit tests).
  - [ ] Layers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GMP-003 Exams

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** exams keep their own back rules.
- **Rules and edge cases:**
  1. Back never leaves an exam silently, tested.
  2. Navigation follows ARE-025, tested.
  3. Tests cover each, tested.
  4. Autosave applies (ARE-023), tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** GMP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exams behavior (unit tests).
  - [ ] Exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GMP-004 Gestures

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** edge gestures follow the same choice.
- **Rules and edge cases:**
  1. Gesture side follows the reading direction, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. System gestures win, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** GMP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Gestures behavior (unit tests).
  - [ ] Gestures display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Gesture side mirrors.

### GMP-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Back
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
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** GMP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
