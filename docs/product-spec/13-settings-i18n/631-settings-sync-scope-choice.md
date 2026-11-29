# 13.631 Settings sync scope choice (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: PKC-001+.

This file details the PKC block: which settings travel between devices. Every entry follows the entry template.

### PKC-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** all, appearance only or none.
- **Rules and edge cases:**
  1. All is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PKC-002 Clarity

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** the list says what travels.
- **Rules and edge cases:**
  1. Per device items are named, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** PKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PKC-003 Safety

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** device specific items never overwrite.
- **Rules and edge cases:**
  1. Examples are named in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** PKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Safety behavior (unit tests).
  - [ ] Safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PKC-004 Change

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
- **What it does:** changing scope never deletes data.
- **Rules and edge cases:**
  1. Old copies stay until cleared, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** PKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Change behavior (unit tests).
  - [ ] Change display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PKC-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Settings sync scope choice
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
- **Repo placement:** Settings -> Privacy; sync.
- **Dependencies:** PKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
