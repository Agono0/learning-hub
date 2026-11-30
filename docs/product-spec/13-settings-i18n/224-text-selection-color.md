# 13.224 Text selection color (detailed entries)

Header: repo checked at commit e533e4e. Template: `../00-entry-template.md`. Entry ids: YFP-001+.

This file details the YFP block: the color used when the learner selects text. Every entry follows the entry template.

### YFP-001 Selection color choices

- **Parent / sub-features:** Settings -> Reading -> Selection
- **What it does:** the selection color comes from a short fixed list.
- **Rules and edge cases:**
  1. The list holds four colors; values are proposals [unverified], tested.
  2. Each keeps text contrast above the accessibility minimum, tested.
  3. The default follows the platform, tested.
  4. Names are text, not color alone, tested.
  5. The choice persists per device, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Selection color choices behavior (unit tests).
  - [ ] Selection color choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### YFP-002 Selection in high contrast

- **Parent / sub-features:** Settings -> Reading -> Selection
- **What it does:** high-contrast mode uses system colors.
- **Rules and edge cases:**
  1. System colors override the choice, tested.
  2. The setting shows it is overridden, tested.
  3. The stored choice is kept, tested.
  4. Leaving high contrast restores it, tested.
  5. Tests cover the switch, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YFP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Selection in high contrast behavior (unit tests).
  - [ ] Selection in high contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### YFP-003 Selection in dark themes

- **Parent / sub-features:** Settings -> Reading -> Selection
- **What it does:** each color has a dark-theme variant.
- **Rules and edge cases:**
  1. Variants keep the contrast minimum, tested.
  2. The active theme picks the variant, tested.
  3. The stored choice is one value, tested.
  4. Previews show both themes, tested.
  5. Tests cover contrast, tested.
- **Data:** Variants table.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YFP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Selection in dark themes behavior (unit tests).
  - [ ] Selection in dark themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YFP-004 Selection and highlights

- **Parent / sub-features:** Settings -> Reading -> Selection
- **What it does:** selection color differs from highlight colors.
- **Rules and edge cases:**
  1. The list excludes the highlight palette colors, tested.
  2. A selection over a highlight stays visible, tested.
  3. Tests cover overlap, tested.
  4. The help text explains the difference, tested.
  5. Printing ignores selection, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YFP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Selection and highlights behavior (unit tests).
  - [ ] Selection and highlights display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### YFP-005 Selection reset

- **Parent / sub-features:** Settings -> Reading -> Selection
- **What it does:** one action restores the default.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YFP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Selection reset behavior (unit tests).
  - [ ] Selection reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
