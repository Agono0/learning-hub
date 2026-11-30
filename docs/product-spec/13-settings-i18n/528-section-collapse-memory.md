# 13.528 Section collapse memory (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: RZB-001+.

This file details the RZB block: whether folded sections stay folded. Every entry follows the entry template.

### RZB-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Section collapse memory
- **What it does:** state is remembered per page, for the session or not at all.
- **Rules and edge cases:**
  1. Per page is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RZB-002 Scope

- **Parent / sub-features:** Settings -> Appearance -> Section collapse memory
- **What it does:** memory is per device.
- **Rules and edge cases:**
  1. Clearing data resets it, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** RZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chevron points by the reading direction.

### RZB-003 Default

- **Parent / sub-features:** Settings -> Appearance -> Section collapse memory
- **What it does:** new sections start open.
- **Rules and edge cases:**
  1. The default is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** RZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Default behavior (unit tests).
  - [ ] Default display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chevron points by the reading direction.

### RZB-004 Keyboard

- **Parent / sub-features:** Settings -> Appearance -> Section collapse memory
- **What it does:** the fold state is announced.
- **Rules and edge cases:**
  1. Expanded or collapsed is read, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** RZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chevron points by the reading direction.

### RZB-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Section collapse memory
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
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** RZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
