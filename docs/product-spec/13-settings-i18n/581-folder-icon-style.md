# 13.581 Folder icon style (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: HYR-001+.

This file details the HYR block: how folders are drawn. Every entry follows the entry template.

### HYR-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** outline, filled or plain text.
- **Rules and edge cases:**
  1. Outline is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HYR-002 Labels

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** the name is always visible.
- **Rules and edge cases:**
  1. Icons never replace names, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** HYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Labels behavior (unit tests).
  - [ ] Labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### HYR-003 Mirroring

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** icons follow the mirroring rule.
- **Rules and edge cases:**
  1. Directional parts mirror, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** HYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### HYR-004 Consistency

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
- **What it does:** one style covers all folders.
- **Rules and edge cases:**
  1. Custom icons keep the same weight, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** HYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### HYR-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Folder icon style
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
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** HYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
