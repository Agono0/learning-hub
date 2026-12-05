# 13.310 Breadcrumb style (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: PHV-001+.

This file details the PHV block: how the path to the current page is shown. Every entry follows the entry template.

### PHV-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** the path shows in full, shortened or as a back link.
- **Rules and edge cases:**
  1. Shortened is the default, tested.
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

### PHV-002 Separators

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** separators mirror with the direction.
- **Rules and edge cases:**
  1. Separators are not read aloud, tested.
  2. Order follows the reading direction, tested.
  3. Tests cover each, tested.
  4. The current page is not a link, tested.
  5. Long names truncate with a full-name tip, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** PHV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Separators behavior (unit tests).
  - [ ] Separators display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Separators mirror.

### PHV-003 Breadcrumb keyboard use

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** links work by keyboard.
- **Rules and edge cases:**
  1. Tab moves along the path, tested.
  2. Enter opens, tested.
  3. Focus ring is visible, tested.
  4. The landmark has a name, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** PHV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Breadcrumb keyboard use behavior (unit tests).
  - [ ] Breadcrumb keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### PHV-004 Shortened form

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** the shortened path keeps the key steps.
- **Rules and edge cases:**
  1. First and last items stay, tested.
  2. Middle items go to a menu, tested.
  3. The menu is a text list, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** PHV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Shortened form behavior (unit tests).
  - [ ] Shortened form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Menu side follows the reading direction.

### PHV-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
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
- **Dependencies:** PHV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
