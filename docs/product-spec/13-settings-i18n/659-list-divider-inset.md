# 13.659 List divider inset (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Entry ids: MHB-001+.

This file details the MHB block: where list dividers start. Every entry follows the entry template.

### MHB-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> List divider inset
- **What it does:** full width or inset past the icon.
- **Rules and edge cases:**
  1. Inset past the icon is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MHB-002 Contrast

- **Parent / sub-features:** Settings -> Appearance -> List divider inset
- **What it does:** dividers keep contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** MHB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Inset starts on the reading start side.

### MHB-003 Style

- **Parent / sub-features:** Settings -> Appearance -> List divider inset
- **What it does:** style stays under the divider style setting.
- **Rules and edge cases:**
  1. Style is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** MHB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Style behavior (unit tests).
  - [ ] Style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Inset starts on the reading start side.

### MHB-004 Mirroring

- **Parent / sub-features:** Settings -> Appearance -> List divider inset
- **What it does:** the inset follows the reading direction.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** MHB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Inset starts on the reading start side.

### MHB-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> List divider inset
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
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** MHB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
