# 13.582 Folder sort order (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: JZS-001+.

This file details the JZS block: how folders are ordered. Every entry follows the entry template.

### JZS-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** by name, by recent use or by hand.
- **Rules and edge cases:**
  1. By name is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JZS-002 Arabic names

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** sorting follows the Arabic sort rule.
- **Rules and edge cases:**
  1. The collation setting applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** JZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic names behavior (unit tests).
  - [ ] Arabic names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### JZS-003 By hand

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** manual order has a keyboard route.
- **Rules and edge cases:**
  1. Move up and down actions exist, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** JZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] By hand behavior (unit tests).
  - [ ] By hand display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### JZS-004 Memory

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** order is remembered per device.
- **Rules and edge cases:**
  1. Reset restores the default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** JZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### JZS-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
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
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** JZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
