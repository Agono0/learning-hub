# 13.338 Icon and text label pairing (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: YCH-001+.

This file details the YCH block: when icons carry a text label. Every entry follows the entry template.

### YCH-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** icons show with text, with text on focus only, or alone with a name.
- **Rules and edge cases:**
  1. With text is the default, tested.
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

### YCH-002 Icon-only names

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** icon-only buttons have text names.
- **Rules and edge cases:**
  1. Names are spoken, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Tooltip shows the name, tested.
  5. No icon is unnamed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** YCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Icon-only names behavior (unit tests).
  - [ ] Icon-only names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YCH-003 Label placement

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** labels sit beside or under the icon.
- **Rules and edge cases:**
  1. Beside follows the reading direction, tested.
  2. Under is available, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Space stays touch safe, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** YCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Label placement behavior (unit tests).
  - [ ] Label placement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placement mirrors.

### YCH-004 Icon meaning

- **Parent / sub-features:** Settings -> Interface -> Icon labels
- **What it does:** icons that mirror do so by rule.
- **Rules and edge cases:**
  1. Arrows mirror, tested.
  2. Clocks and logos do not mirror, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Rules are listed in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** YCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Icon meaning behavior (unit tests).
  - [ ] Icon meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring follows the rule list.

### YCH-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Icon labels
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
- **Dependencies:** YCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
