# 13.742 Trackpad tap to click (detailed entries)

Header: repo checked at commit 23bbae5. Template: `../00-entry-template.md`. Entry ids: DFC-001+.

This file details the DFC block: whether a light tap counts as a click. Every entry follows the entry template.

### DFC-001 Style choices

- **Parent / sub-features:** Settings -> Input -> Trackpad tap to click
- **What it does:** off, on or system.
- **Rules and edge cases:**
  1. System is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DFC-002 Errors

- **Parent / sub-features:** Settings -> Input -> Trackpad tap to click
- **What it does:** a firm click always works.
- **Rules and edge cases:**
  1. Accidental taps can be avoided by turning it off, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** DFC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Errors behavior (unit tests).
  - [ ] Errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DFC-003 Motor access

- **Parent / sub-features:** Settings -> Input -> Trackpad tap to click
- **What it does:** values stay inside a usable range.
- **Rules and edge cases:**
  1. The range is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** DFC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motor access behavior (unit tests).
  - [ ] Motor access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DFC-004 Scope

- **Parent / sub-features:** Settings -> Input -> Trackpad tap to click
- **What it does:** the setting is separate from the system setting.
- **Rules and edge cases:**
  1. The system rule wins when stricter, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** DFC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DFC-005 Reset

- **Parent / sub-features:** Settings -> Input -> Trackpad tap to click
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
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** DFC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
