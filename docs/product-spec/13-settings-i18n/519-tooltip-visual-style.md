# 13.519 Tooltip visual style (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: GPQ-001+.

This file details the GPQ block: how tooltips look. Every entry follows the entry template.

### GPQ-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Tooltip visual style
- **What it does:** tooltips are light, dark or follow the theme.
- **Rules and edge cases:**
  1. Follow the theme is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; tooltips.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GPQ-002 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Tooltip visual style
- **What it does:** tooltips keep contrast in both themes.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; tooltips.
- **Dependencies:** GPQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### GPQ-003 Delay

- **Parent / sub-features:** Settings -> Appearance -> Tooltip visual style
- **What it does:** delay stays a separate setting.
- **Rules and edge cases:**
  1. Delay is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; tooltips.
- **Dependencies:** GPQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Delay behavior (unit tests).
  - [ ] Delay display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### GPQ-004 Content

- **Parent / sub-features:** Settings -> Appearance -> Tooltip visual style
- **What it does:** tooltips hold short plain text.
- **Rules and edge cases:**
  1. No actions inside tooltips, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; tooltips.
- **Dependencies:** GPQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### GPQ-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Tooltip visual style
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
- **Repo placement:** Settings -> Appearance; tooltips.
- **Dependencies:** GPQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
