# 13.22 Themes and appearance settings (detailed entries)

**Status:** reachable - `packages/core/src/design-tokens.ts` exists and the import graph reaches it; `packages/core/tests/design-tokens-harness.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: THM-001, THM-002, THM-003, THM-004, THM-005, THM-006, THM-007. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### THM-001 Theme picker with contrast guarantee

- **Parent / sub-features:** ACC-022.
- **What it does:** the theme picker lists light and dark themes; every shipped theme passes the contrast check at the user's chosen level (ACC-022).
- **Rules and edge cases:**
  1. Theme validation runs through `contrastRatio` and `assertAA` (verified) in CI for every shipped theme.
  2. A theme that fails the user's chosen level (AAA) is marked, per ACC-022 rule 3.
  3. The picker shows a live preview using real UI elements, not an image.
  4. Theme choice syncs per account; per-device override is available.
- **Data:** Theme tokens (existing module); setting value.
- **API and events:** Settings sync.
- **UI:** Theme picker with previews.
- **Repo placement:** `design-tokens.ts` (existing); theme layer.
- **Dependencies:** ACC-022, SET-007.
- **Acceptance:**
  - [ ] CI fails when a theme drops below AA at normal text (pipeline test via `assertAA`).
- **Test plan:** CI; unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] color math exists; [ ] picker wiring.
- **Arabic and RTL:** Previews include an Arabic text sample (ARB-002).

### THM-002 Dark mode schedule

- **Parent / sub-features:** THM-001.
- **What it does:** dark mode follows system (default), or a user schedule with explicit start and end times in the user's zone.
- **Rules and edge cases:**
  1. Schedule times interpret in the user's zone (CAL-024) and shift with travel automatically.
  2. A manual override holds until the next schedule boundary, then the schedule resumes.
  3. Switching themes never loses unsaved state; the swap applies without a reload.
  4. The schedule setting shows the next switch time.
- **Data:** Schedule setting values.
- **API and events:** Settings sync.
- **UI:** Mode picker; schedule times.
- **Repo placement:** Theme layer; settings.
- **Dependencies:** CAL-024, THM-001.
- **Acceptance:**
  - [ ] The next-switch line computes correctly across zone changes (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Time display per FMT-002.

### THM-003 Accent color choice

- **Parent / sub-features:** THM-001.
- **What it does:** the user picks an accent color from a validated set; custom values are checked live against the background.
- **Rules and edge cases:**
  1. Preset accents all pass `assertAA` (verified) on both light and dark themes.
  2. A custom accent validates live through `contrastRatio` (verified); failing values cannot save and show the failing ratio.
  3. Accent applies to interactive highlights only; it never changes text colors.
  4. The choice syncs per account.
- **Data:** Accent value; validation results (computed).
- **API and events:** Settings sync.
- **UI:** Accent picker with live check.
- **Repo placement:** Theme layer; `design-tokens.ts` (existing).
- **Dependencies:** THM-001.
- **Acceptance:**
  - [ ] A failing custom accent refuses with the ratio shown (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified functions).
- **Baseline:** [x] validation math exists; [ ] picker.
- **Arabic and RTL:** No Arabic-specific behavior.

### THM-004 Arabic font choice

- **Parent / sub-features:** ARB-002.
- **What it does:** the user picks the Arabic UI font from a bundled set (no downloads), with a preview of real Arabic text including diacritics.
- **Rules and edge cases:**
  1. The preview shows diacritized text so shaping and mark placement are visible (ARB-002 requirements).
  2. Font choice is per device (rendering differs) and never affects Latin UI font choice.
  3. Line height scales with the font's metrics so diacritics never clip; the setting re-validates on font change.
  4. A reset action returns to the platform default.
- **Data:** Per-device font value.
- **API and events:** Local store.
- **UI:** Font picker with preview.
- **Repo placement:** Theme layer; typography tokens.
- **Dependencies:** ACC-027, ARB-002.
- **Acceptance:**
  - [ ] Diacritized preview renders without clipping at 150 percent text size (visual check).
- **Test plan:** Visual; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Core Arabic feature; preview text must include harakat, shadda and tanween.

### THM-005 Card face styling in review

- **Parent / sub-features:** THM-001.
- **What it does:** review cards get their own appearance settings: font scale on card faces, answer highlight strength, and divider visibility.
- **Rules and edge cases:**
  1. Card font scale stacks with the global text scale (ACC-027) and never exceeds ACC-023 touch minimums for buttons.
  2. Answer highlight strength choices: subtle, standard, strong; strong passes ACC-022 contrast.
  3. Divider visibility helps dense layouts; it is cosmetic only.
  4. Settings are per device.
- **Data:** Per-device values.
- **API and events:** Local store.
- **UI:** Card appearance section.
- **Repo placement:** Review flow; theme layer.
- **Dependencies:** ACC-022, ACC-023, ACC-027, THM-001.
- **Acceptance:**
  - [ ] Strong highlight passes the chosen contrast level (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card faces follow ARB-002 shaping in all styles.

### THM-006 Print and export theme

- **Parent / sub-features:** ARE-155.
- **What it does:** exports and prints always render in a fixed light print theme regardless of the app theme, so dark-mode users get readable paper.
- **Rules and edge cases:**
  1. The print theme is fixed and passes AAA contrast (verified thresholds).
  2. Accent colors map to grayscale-safe equivalents in print.
  3. RTL documents mirror the print layout (ARE-155 rule).
  4. The setting is not user-changeable; it is stated in the export UI.
- **Data:** Print token set (fixed).
- **API and events:** None.
- **UI:** Export note.
- **Repo placement:** Export and print paths; `design-tokens.ts`.
- **Dependencies:** ARE-149, ARE-155, THM-001.
- **Acceptance:**
  - [ ] A dark-mode export renders the light print theme (visual check).
- **Test plan:** Visual; unit.
- **Sources:** Repo code (verified thresholds).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic print uses the Arabic font metrics (THM-004).

### THM-007 Reduced-data theme assets

- **Parent / sub-features:** THM-001.
- **What it does:** on metered connections (SYN-004), theme assets that are not yet cached defer: the app renders with system fonts and base colors until wifi.
- **Rules and edge cases:**
  1. Deferred assets list on the theme screen with their sizes and a download-now action.
  2. Functionality never blocks on a deferred asset; fallbacks are complete.
  3. Once downloaded, assets cache permanently until the theme changes.
  4. The state shows per asset: cached, deferred, downloading.
- **Data:** Asset state per device.
- **API and events:** Local store; asset pipeline.
- **UI:** Asset states; download action.
- **Repo placement:** Theme layer; sync policy.
- **Dependencies:** SYN-004, THM-001.
- **Acceptance:**
  - [ ] Metered mode renders without theme assets and lists them deferred (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic font asset is part of the deferred set with its fallback named.
