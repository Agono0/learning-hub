# 13.315 Progress bar style (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: VQD-001+.

This file details the VQD block: how bars that show progress look. Every entry follows the entry template.

### VQD-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** bars show as a line, a thick bar or a ring.
- **Rules and edge cases:**
  1. Line is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### VQD-002 Percent text

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** the percent shows as text.
- **Rules and edge cases:**
  1. Text sits beside the bar, tested.
  2. Digits follow the numeral setting, tested.
  3. Screen readers hear the value, tested.
  4. Tests cover each, tested.
  5. Unknown progress says so, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** VQD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Percent text behavior (unit tests).
  - [ ] Percent text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### VQD-003 Fill direction

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** the bar fills in the reading direction.
- **Rules and edge cases:**
  1. Fill starts on the reading start side, tested.
  2. Rings fill clockwise in every locale, tested.
  3. Tests cover each, tested.
  4. Direction is previewed, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** VQD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Fill direction behavior (unit tests).
  - [ ] Fill direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fill mirrors.

### VQD-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** fill follows the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes animation, tested.
  2. Value updates stay, tested.
  3. Tests cover each, tested.
  4. No flashing, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** VQD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### VQD-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Progress bars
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
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** VQD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
