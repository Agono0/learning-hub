# 16.64 Color vision and visual modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover color vision needs, patterns and extra visual modes. Core accessibility is 16.1.

### CLB-001 Never color only

- **Parent / sub-features:** CLB-000 color vision. Children CLB-002 to CLB-008.
- **What it does:** Every color coded item also has a pattern, icon or text.
- **Rules and edge cases:**
  1. Audit of all color uses.
  2. Course colors paired with a short code.
  3. Status colors paired with text.
  4. Chart series get patterns.
  5. Lint where possible.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/rule.ts` (new), tests `packages/core/tests/rule.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Audit shows no color only.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-002 Course color palette

- **Parent / sub-features:** CLB-001.
- **What it does:** A palette that stays distinct under common color vision types.
- **Rules and edge cases:**
  1. Twelve colors.
  2. Checked with simulators.
  3. Pattern per color.
  4. User can pick own with a contrast check.
  5. Table in spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/palette.ts` (new), tests `packages/core/tests/palette.test.ts` (new)
- **Dependencies:** CLB-001
- **Acceptance:**
  - [ ] Twelve colors distinct in simulation.
- **Test plan:** Visual test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-003 Highlight colors in the reader

- **Parent / sub-features:** CLB-001.
- **What it does:** Highlight colors have names and patterns so they can be told apart.
- **Rules and edge cases:**
  1. Names spoken.
  2. Underline styles.
  3. Contrast on all themes.
  4. Legend.
  5. Filter by color.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/highlights.ts` (new), tests `packages/core/tests/highlights.test.ts` (new)
- **Dependencies:** CLB-001
- **Acceptance:**
  - [ ] Names exposed.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-004 Dark, sepia and high contrast themes

- **Parent / sub-features:** CLB-001.
- **What it does:** Themes tested for contrast per element.
- **Rules and edge cases:**
  1. Table of pairs.
  2. 3:1 and 4.5:1 rules.
  3. Ink colors adapt.
  4. Print theme.
  5. Visual snapshots.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/themes.ts` (new), tests `packages/core/tests/themes.test.ts` (new)
- **Dependencies:** CLR-008
- **Acceptance:**
  - [ ] Pairs meet ratios.
- **Test plan:** Automated.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-005 Forced colors and system overrides

- **Parent / sub-features:** CLB-001.
- **What it does:** The app works in OS forced color modes.
- **Rules and edge cases:**
  1. Uses system colors.
  2. Borders visible.
  3. Icons visible.
  4. Test on Windows high contrast.
  5. Mobile invert colors.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/forced.ts` (new), tests `packages/core/tests/forced.test.ts` (new)
- **Dependencies:** CLB-004
- **Acceptance:**
  - [ ] Visible in forced colors.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-006 Light sensitivity options

- **Parent / sub-features:** CLB-001.
- **What it does:** Options reduce brightness and flashing and avoid pure white.
- **Rules and edge cases:**
  1. Warm filter option.
  2. Dim below system min.
  3. No flashing.
  4. Per theme.
  5. Setting search.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/light.ts` (new), tests `packages/core/tests/light.test.ts` (new)
- **Dependencies:** CLB-004
- **Acceptance:**
  - [ ] No flash content.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-007 Dyslexia friendly options

- **Parent / sub-features:** CLB-001.
- **What it does:** Spacing, font and line focus options in the reader.
- **Rules and edge cases:**
  1. Spacing steps.
  2. Fonts open license.
  3. Line focus guide.
  4. Preview.
  5. No claims of clinical effect.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/dyslexia.ts` (new), tests `packages/core/tests/dyslexia.test.ts` (new)
- **Dependencies:** PTN-005
- **Acceptance:**
  - [ ] Options saved.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLB-008 Contrast checker for user colors

- **Parent / sub-features:** CLB-001.
- **What it does:** Custom colors show a live contrast result with a fix suggestion.
- **Rules and edge cases:**
  1. Ratio shown.
  2. Fail message.
  3. Suggest nearest pass.
  4. Works for ink pens.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/colorvision/checker.ts` (new), tests `packages/core/tests/checker.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Fail message shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
