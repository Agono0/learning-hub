# 13.373 Reduced transparency (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: LNV-001+.

This file details the LNV block: whether panels use see-through effects. Every entry follows the entry template.

### LNV-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** effects follow the system, are always solid or are always allowed.
- **Rules and edge cases:**
  1. Follow the system is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LNV-002 Readability

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** text over blurred areas stays readable.
- **Rules and edge cases:**
  1. Solid mode removes blur, tested.
  2. Contrast is checked, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** LNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LNV-003 Performance

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** solid mode also saves battery.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. No claim is made about speed [unverified], tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** LNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Performance behavior (unit tests).
  - [ ] Performance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LNV-004 Surfaces

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** the choice covers every panel.
- **Rules and edge cases:**
  1. Menus, sheets and bars follow it, tested.
  2. Tests list each, tested.
  3. Preview shows each, tested.
  4. No surface is left out, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** LNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Surfaces behavior (unit tests).
  - [ ] Surfaces display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LNV-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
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
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** LNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
