# 13.415 Search scope default (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: MVB-001+.

This file details the MVB block: where a search looks first. Every entry follows the entry template.

### MVB-001 Style choices

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** search starts in the current area, everywhere or where it was last.
- **Rules and edge cases:**
  1. Current area is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MVB-002 Scope label

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** the scope is text near the field.
- **Rules and edge cases:**
  1. It can be changed in one action, tested.
  2. Tests cover each, tested.
  3. Spoken once, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** MVB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope label behavior (unit tests).
  - [ ] Scope label display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MVB-003 Memory

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** the last scope is remembered per device.
- **Rules and edge cases:**
  1. Reset is one action, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No scope data is shared, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** MVB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVB-004 Empty results

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** an empty result offers a wider scope.
- **Rules and edge cases:**
  1. The offer is a labeled button, tested.
  2. Tests cover each, tested.
  3. Focus is kept, tested.
  4. Wording is plain, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** MVB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Empty results behavior (unit tests).
  - [ ] Empty results display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MVB-005 Reset

- **Parent / sub-features:** Settings -> Search -> Scope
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
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** MVB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
