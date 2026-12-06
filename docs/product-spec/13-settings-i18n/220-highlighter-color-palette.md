# 13.220 Highlighter color palette (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HXR-001, HXR-002, HXR-003, HXR-004, HXR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HXR block: the colors learners can use for highlights and how they stay readable. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HXR-001 Palette choices

- **Parent / sub-features:** Settings -> Reading -> Highlights
- **What it does:** five highlight colors come from a fixed palette.
- **Rules and edge cases:**
  1. The palette has five colors; values are proposals [unverified], tested.
  2. Each color keeps text contrast above the accessibility minimum, tested.
  3. A default color is chosen at first use, tested.
  4. Colors have text names, not color alone, tested.
  5. The palette is the same on all devices, tested.
- **Data:** Palette constants.
- **API and events:** Local persistence; no network calls.
- **UI:** Palette picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Palette choices behavior (unit tests).
  - [ ] Palette choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### HXR-002 Default highlight color

- **Parent / sub-features:** Settings -> Reading -> Highlights
- **What it does:** the learner sets the color a new highlight uses.
- **Rules and edge cases:**
  1. The default is the first palette color, tested.
  2. The choice persists per device, tested.
  3. Changing it never recolors existing highlights, tested.
  4. A quick switcher appears in the toolbar, tested.
  5. Reset restores the default, tested.
- **Data:** Per-device default.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HXR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Default highlight color behavior (unit tests).
  - [ ] Default highlight color display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker mirrors in RTL.

### HXR-003 Pattern marks for color-blind use

- **Parent / sub-features:** Settings -> Reading -> Highlights
- **What it does:** each color also has a pattern mark, so color is not the only cue.
- **Rules and edge cases:**
  1. Patterns are underline styles or edge marks, tested.
  2. The option is off by default and on in the high-contrast mode, tested.
  3. Patterns appear in the highlight list, tested.
  4. Screen readers read the color name, tested.
  5. Printing keeps the patterns, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle with sample.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HXR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Pattern marks for color-blind use behavior (unit tests).
  - [ ] Pattern marks for color-blind use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge marks sit on the reading-start side.

### HXR-004 Highlight color in dark themes

- **Parent / sub-features:** Settings -> Reading -> Highlights
- **What it does:** colors adapt so text stays readable in dark themes.
- **Rules and edge cases:**
  1. Each palette color has a dark-theme variant, tested.
  2. Contrast is tested on both, tested.
  3. The variant is chosen by the active theme, tested.
  4. No color changes the stored highlight, tested.
  5. Previews show both themes, tested.
- **Data:** Variants table.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HXR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Highlight color in dark themes behavior (unit tests).
  - [ ] Highlight color in dark themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXR-005 Highlight color filter

- **Parent / sub-features:** Settings -> Reading -> Highlights
- **What it does:** the highlight list can filter by color.
- **Rules and edge cases:**
  1. Filter chips list the colors in use only, tested.
  2. Filtering never hides the highlights in the document, tested.
  3. Clearing the filter shows all, tested.
  4. The filter does not persist across documents, tested.
  5. Counts show per color, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Filter chips.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** HXR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Highlight color filter behavior (unit tests).
  - [ ] Highlight color filter display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chip order follows the reading direction.
