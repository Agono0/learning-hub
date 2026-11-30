# 13.460 Input field height (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: XTP-001+.

This file details the XTP block: how tall text fields are. Every entry follows the entry template.

### XTP-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** fields are compact, standard or tall.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### XTP-002 Touch targets

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** tall fields meet the minimum target.
- **Rules and edge cases:**
  1. Compact never goes below the minimum, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** XTP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch targets behavior (unit tests).
  - [ ] Touch targets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XTP-003 Text size

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** large text grows the field.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** XTP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Text size behavior (unit tests).
  - [ ] Text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XTP-004 Forms

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** forms keep alignment.
- **Rules and edge cases:**
  1. Labels stay aligned, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** XTP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Forms behavior (unit tests).
  - [ ] Forms display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XTP-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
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
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** XTP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
