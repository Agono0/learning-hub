# 16.31 Theme, color and typography

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover tokens, accents, ink palette, dark documents, tint, icons, type scale and visual tests. Core accessibility is 16.1.

### CLR-001 Theme system and tokens

- **Parent / sub-features:** CLR-000 theming. Children CLR-002 to CLR-008.
- **What it does:** Themes (light, dark, high contrast) come from one token set with checked contrast.
- **Rules and edge cases:**
  1. Tokens are named by role, not by color.
  2. Every pair of text and background has a checked ratio.
  3. Dark theme is not pure black by default for large surfaces (proposal).
  4. The theme follows the OS until chosen.
  5. Changing theme is live.
  6. Tokens live in one file.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a theme selector.
- **Repo placement:** `packages/core/src/theme/tokens.ts` (new), tests `packages/core/tests/tokens.test.ts` (new)
- **Dependencies:** MAG-005
- **Acceptance:**
  - [ ] Role tokens.
  - [ ] Ratios checked.
  - [ ] Follows OS.
  - [ ] Live change.
- **Test plan:** token test.
- **Sources:** `apps/web/src/ui` styles (to read before build; unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLR-002 Accent colors and course colors

- **Parent / sub-features:** CLR-001.
- **What it does:** Courses and decks can have an accent from a fixed set, each with a name and a checked contrast.
- **Rules and edge cases:**
  1. Set of 10 accents (proposal).
  2. Each accent has a text name.
  3. Accent never carries meaning alone.
  4. Contrast is checked in both themes.
  5. Custom hex is not offered.
  6. Accent syncs.
- **Data:** `course.accent`.
- **API and events:** none.
- **UI:** an accent picker.
- **Repo placement:** `packages/core/src/theme/accents.ts` (new), tests `packages/core/tests/accents.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Ten named accents.
  - [ ] Contrast checked.
  - [ ] Not alone.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLR-003 Ink color palette

- **Parent / sub-features:** CLR-001.
- **What it does:** The ink palette has named colors that stay readable on light and dark pages.
- **Rules and edge cases:**
  1. Eight named colors (proposal).
  2. On dark pages the display lightens colors while stored values stay the same.
  3. Names are shown on focus.
  4. Custom colors via picker are allowed and saved as recents.
  5. Export uses stored values.
  6. High contrast mode maps for display only.
- **Data:** ink color values.
- **API and events:** none.
- **UI:** a palette.
- **Repo placement:** `packages/core/src/theme/ink-palette.ts` (new), tests `packages/core/tests/ink-palette.test.ts` (new)
- **Dependencies:** CLR-001, INK-001
- **Acceptance:**
  - [ ] Eight named colors.
  - [ ] Stored values unchanged.
  - [ ] Recents saved.
  - [ ] Export stored values.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLR-004 Dark mode for documents

- **Parent / sub-features:** CLR-001.
- **What it does:** Documents can show in a dark reading mode that inverts safely without breaking images.
- **Rules and edge cases:**
  1. Text pages invert background and text.
  2. Images are not inverted by default.
  3. A per document override exists.
  4. Annotation colors adapt for display.
  5. Page thumbnails follow the mode.
  6. Printing and export ignore it.
- **Data:** per document pref.
- **API and events:** none.
- **UI:** a mode toggle.
- **Repo placement:** `packages/core/src/theme/doc-dark.ts` (new), tests `packages/core/tests/doc-dark.test.ts` (new)
- **Dependencies:** CLR-001, RDG-001
- **Acceptance:**
  - [ ] Images unchanged.
  - [ ] Override works.
  - [ ] Export ignores it.
  - [ ] Thumbnails follow.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLR-005 Night and warm tint

- **Parent / sub-features:** CLR-001.
- **What it does:** A warm tint option reduces blue light in the app and can follow a schedule.
- **Rules and edge cases:**
  1. Strength 0 to 100 percent.
  2. Schedule from sunset or fixed times.
  3. It never changes stored colors.
  4. It is off by default.
  5. It does not stack with the OS filter by double tinting (the setting says so).
  6. Ink color names stay accurate.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a tint slider.
- **Repo placement:** `packages/core/src/theme/tint.ts` (new), tests `packages/core/tests/tint.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Schedule works.
  - [ ] Stored colors unchanged.
  - [ ] Slider range.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLR-006 Icon set and labels

- **Parent / sub-features:** CLR-001.
- **What it does:** One icon set with a name for each, and text labels for icons that mean actions.
- **Rules and edge cases:**
  1. All icons are vector.
  2. Each has an accessible name.
  3. Action icons have visible labels at medium and large width.
  4. No icon is reused with two meanings.
  5. The icon list is in a table.
  6. A license check lists the set's license (unverified).
- **Data:** assets.
- **API and events:** none.
- **UI:** icons.
- **Repo placement:** `packages/core/src/theme/icons.ts` (new), tests `packages/core/tests/icons.test.ts` (new)
- **Dependencies:** VCT-001
- **Acceptance:**
  - [ ] Vector icons.
  - [ ] Names present.
  - [ ] No double meanings.
  - [ ] Table exists.
- **Test plan:** lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLR-007 Typography scale

- **Parent / sub-features:** CLR-001.
- **What it does:** A fixed type scale and line height rules apply to every surface.
- **Rules and edge cases:**
  1. Scale steps: 12, 14, 16, 18, 22, 28 (proposal).
  2. Body line height 1.5.
  3. Arabic gets its own line height rule.
  4. Fonts: system first.
  5. Headings use real heading elements.
  6. Scale lives in tokens.
- **Data:** tokens.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/theme/type.ts` (new), tests `packages/core/tests/type.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Scale set.
  - [ ] Arabic line height.
  - [ ] System fonts.
  - [ ] Tokens.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic line height is larger than Latin by a stated factor (proposal 1.7).

### CLR-008 Visual regression checks for themes

- **Parent / sub-features:** CLR-001.
- **What it does:** Screenshot checks compare ten screens in three themes and two languages.
- **Rules and edge cases:**
  1. Ten screens times three themes times two languages.
  2. Diffs above a threshold fail.
  3. Baselines are updated by a person.
  4. Storage is under 20 MB per run (proposal).
  5. Runs on web only at first.
  6. Results are real runs.
- **Data:** images.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/theme/visual-tests.ts` (new), tests `packages/core/tests/visual-tests.test.ts` (new)
- **Dependencies:** CLR-001, TBF-008
- **Acceptance:**
  - [ ] Matrix covered.
  - [ ] Threshold fails.
  - [ ] Baselines by a person.
  - [ ] Web only stated.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
