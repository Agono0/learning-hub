# 13.539 Auto theme follow system (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: MBV-001+.

This file details the MBV block: whether the theme follows the device. Every entry follows the entry template.

### MBV-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** follow the device, a fixed theme or a schedule.
- **Rules and edge cases:**
  1. Follow the device is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MBV-002 Schedule

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** the reading theme schedule stays separate.
- **Rules and edge cases:**
  1. Rules for conflicts are stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** MBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Schedule behavior (unit tests).
  - [ ] Schedule display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MBV-003 Switching

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** changes apply without losing the page.
- **Rules and edge cases:**
  1. No flash of the wrong theme, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** MBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Switching behavior (unit tests).
  - [ ] Switching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MBV-004 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
- **What it does:** both themes are tested.
- **Rules and edge cases:**
  1. Forced colors win, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** MBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MBV-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Auto theme follow system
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
- **Repo placement:** Settings -> Appearance; themes.
- **Dependencies:** MBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
