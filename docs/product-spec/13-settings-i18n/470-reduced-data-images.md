# 13.470 Reduced data images (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: KMA-001+.

This file details the KMA block: whether images load smaller on slow or metered data. Every entry follows the entry template.

### KMA-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
- **What it does:** images load in full, in reduced quality or on tap.
- **Rules and edge cases:**
  1. Full is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KMA-002 Choice

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
- **What it does:** the user chooses, not the app.
- **Rules and edge cases:**
  1. No silent downgrade, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** KMA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KMA-003 Tap to load

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
- **What it does:** a placeholder says what will load.
- **Rules and edge cases:**
  1. Size is shown in plain units, tested.
  2. Alt text stays visible, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** KMA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tap to load behavior (unit tests).
  - [ ] Tap to load display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KMA-004 Scope

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
- **What it does:** the setting covers display, not stored files.
- **Rules and edge cases:**
  1. Offline copies are untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** KMA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KMA-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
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
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** KMA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
