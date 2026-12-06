# 13.281 True black dark theme (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LMC-001, LMC-002, LMC-003, LMC-004, LMC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LMC block: a dark theme with a pure black background. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LMC-001 True black option

- **Parent / sub-features:** Settings -> Interface -> Theme
- **What it does:** dark theme can use dark gray or true black.
- **Rules and edge cases:**
  1. Dark gray is the default, tested.
  2. True black is an option under the dark theme, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Text contrast meets the minimum in both, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; themes.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] True black option behavior (unit tests).
  - [ ] True black option display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LMC-002 Surface layering

- **Parent / sub-features:** Settings -> Interface -> Theme
- **What it does:** cards and panels stay distinguishable on black.
- **Rules and edge cases:**
  1. Borders or tints separate layers, tested.
  2. Contrast between layers is tested, tested.
  3. Shadows are not the only cue, tested.
  4. Tests cover each surface, tested.
  5. Focus rings stay visible, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; themes.
- **Dependencies:** LMC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Surface layering behavior (unit tests).
  - [ ] Surface layering display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LMC-003 Images on black

- **Parent / sub-features:** Settings -> Interface -> Theme
- **What it does:** images keep readable edges.
- **Rules and edge cases:**
  1. No filter changes image colors, tested.
  2. Transparent images get a neutral backing, tested.
  3. Tests cover samples, tested.
  4. Charts keep their own backgrounds, tested.
  5. Print ignores the theme, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; themes.
- **Dependencies:** LMC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Images on black behavior (unit tests).
  - [ ] Images on black display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LMC-004 Theme switching

- **Parent / sub-features:** Settings -> Interface -> Theme
- **What it does:** switching themes never flashes content.
- **Rules and edge cases:**
  1. No white flash on load, tested.
  2. The theme is applied before first paint, tested.
  3. Follow system is an option, tested.
  4. Tests cover switching, tested.
  5. Reduced motion removes fades, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Interface; themes.
- **Dependencies:** LMC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Theme switching behavior (unit tests).
  - [ ] Theme switching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LMC-005 True black reset

- **Parent / sub-features:** Settings -> Interface -> Theme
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
- **Repo placement:** Settings -> Interface; themes.
- **Dependencies:** LMC-001, the Settings interface options.
- **Acceptance:**
  - [ ] True black reset behavior (unit tests).
  - [ ] True black reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
