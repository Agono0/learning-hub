# 13.437 Link color choice (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: RHM-001+.

This file details the RHM block: which color links use. Every entry follows the entry template.

### RHM-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** links use the theme color, a high contrast color or the text color with an underline.
- **Rules and edge cases:**
  1. Theme color is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RHM-002 Not color alone

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** links are not shown by color alone.
- **Rules and edge cases:**
  1. An underline or mark is always present, tested.
  2. Contrast is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** RHM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHM-003 Themes

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** every theme passes contrast checks.
- **Rules and edge cases:**
  1. Checks are listed in text, tested.
  2. Pairs keep contrast, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** RHM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Themes behavior (unit tests).
  - [ ] Themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHM-004 Visited

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** visited links follow the visited link setting.
- **Rules and edge cases:**
  1. The two settings agree, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Reset restores each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** RHM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Visited behavior (unit tests).
  - [ ] Visited display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHM-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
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
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** RHM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
