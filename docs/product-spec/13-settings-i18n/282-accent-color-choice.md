# 13.282 Accent color choice (detailed entries)

Header: repo checked at commit cb770ae. Template: `../00-entry-template.md`. Entry ids: NPD-001+.

This file details the NPD block: the color used for buttons and highlights. Every entry follows the entry template.

### NPD-001 Accent palette

- **Parent / sub-features:** Settings -> Interface -> Accent
- **What it does:** the accent comes from a short fixed list.
- **Rules and edge cases:**
  1. Five colors; values are proposals [unverified], tested.
  2. Each keeps contrast above the minimum on buttons, tested.
  3. Names are text, tested.
  4. The choice persists per device, tested.
  5. A preview shows each, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Accent palette behavior (unit tests).
  - [ ] Accent palette display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### NPD-002 Accent in themes

- **Parent / sub-features:** Settings -> Interface -> Accent
- **What it does:** each accent has light and dark variants.
- **Rules and edge cases:**
  1. Variants meet the contrast minimum, tested.
  2. The active theme picks the variant, tested.
  3. The stored choice is one value, tested.
  4. Previews show both, tested.
  5. Tests cover each pair, tested.
- **Data:** Variants table.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** NPD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accent in themes behavior (unit tests).
  - [ ] Accent in themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NPD-003 Accent and status colors

- **Parent / sub-features:** Settings -> Interface -> Accent
- **What it does:** status colors never use the accent.
- **Rules and edge cases:**
  1. Errors and success keep their own colors, tested.
  2. Status always has text or an icon, tested.
  3. The accent never carries meaning alone, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** NPD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accent and status colors behavior (unit tests).
  - [ ] Accent and status colors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### NPD-004 Accent and high contrast

- **Parent / sub-features:** Settings -> Interface -> Accent
- **What it does:** system high contrast overrides the accent.
- **Rules and edge cases:**
  1. System colors win, tested.
  2. The setting shows it is overridden, tested.
  3. The stored choice is kept, tested.
  4. Leaving high contrast restores it, tested.
  5. Tests cover the switch, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** NPD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accent and high contrast behavior (unit tests).
  - [ ] Accent and high contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### NPD-005 Accent reset

- **Parent / sub-features:** Settings -> Interface -> Accent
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
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** NPD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accent reset behavior (unit tests).
  - [ ] Accent reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
