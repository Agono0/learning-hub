# 06.04 Page designer: accessibility, direction and localization

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `packages/core/tests/a11y-focus-order.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/a11y/wcag.ts` (contrast helpers), `apps/web/src/lib/useReducedMotion.ts`, `apps/web/src/components/dashboard/widgets.tsx` (motion via transform and opacity, reduced-motion aware). Entries below are our design unless a Sources line says otherwise.

## Keyboard and assistive technology

### DSG-300 Keyboard reachability across a designed surface

- **Parent / sub-features:** child of DSG-002, children DSG-300.1 (tab order), DSG-300.2 (skip links), DSG-300.3 (focus containment)
- **What it does:** Every interactive element inside a widget or a designed header is reachable in reading order with the keyboard, with no traps and no invisible stops, in both edit and view mode.
- **Rules and edge cases:**
  - 1. Tab order follows the visual reading order of placements (y then x, mirrored in RTL), even when DOM order differs.
  - 2. A widget with more than five interactive children gets one tab stop and inner arrow-key navigation, so a dashboard of widgets does not become a hundred tab stops.
  - 3. A skip link before the surface jumps to the first widget and another at the end jumps back to the app navigation.
  - 4. Focus never lands on hidden or off-screen widgets that are lazy mounted; the mount happens on approach instead.
  - 5. Focus is trapped only inside modal dialogs, never inside a widget.
  - 6. A widget that throws and renders its error card still exposes a retry button as a tab stop.
  - 7. After a layout change the focused widget keeps focus, and if it was removed focus moves to the nearest surviving widget with an announcement.
- **Data:** none.
- **API and events:** client event `designer.focus.moved` for tests only.
- **UI:** a visible focus ring that meets 3:1 against every theme background; a "Skip to widgets" link that appears on first Tab.
- **Repo placement:** `apps/web/src/components/designer/FocusManager.tsx` (new), `packages/core/src/a11y/focus-order.ts` (new), tests `apps/web/tests/designer-focus.test.tsx` (new).
- **Dependencies:** DSG-002, DSG-102, DSG-005.
- **Acceptance:**
  - [ ] Tab order equals visual reading order in LTR and RTL.
  - [ ] No widget becomes more than one tab stop.
  - [ ] No focus trap outside dialogs.
  - [ ] Removing the focused widget moves focus safely.
- **Test plan:** UI (keyboard walk of a 12 widget dashboard), accessibility audit, manual script with a screen reader on two platforms.
- **Sources:** our design.
- **Baseline:** `[~]` the dashboard is a list of sections with native focus order; there is no focus manager.
- **Arabic and RTL:** Reading order is computed from the mirrored positions, so Tab moves right to left and the skip link text sits on the right.

### DSG-301 Semantics for widget groups

- **Parent / sub-features:** child of DSG-005, children DSG-301.1 (landmarks), DSG-301.2 (labels), DSG-301.3 (live data)
- **What it does:** Each widget is exposed as a labelled region with a heading, its data is readable as text, and changing values are announced only when the user asks for live updates.
- **Rules and edge cases:**
  - 1. A widget renders as a `section` with `aria-labelledby` pointing at its title, and the title is a real heading at level 2 under the page heading.
  - 2. Charts and gauges provide a text summary and a data table alternative behind a "View as table" control.
  - 3. Progress values expose `role="progressbar"` with min, max and current value; a timer exposes the remaining time as text updated at most once per second.
  - 4. Live regions are polite and off by default; a user can turn on announcements per widget in the widget settings.
  - 5. Decorative elements (sparklines, icons beside text, background shapes) are hidden from assistive technology.
  - 6. A widget with no data exposes an empty state sentence, not an empty region.
  - 7. Numbers are read with their unit ("12 cards due", not "12").
- **Data:** widget registration gains `a11y: { labelKey, tableFallback?: boolean, liveDefault?: boolean }`.
- **API and events:** none.
- **UI:** "View as table" appears in the widget menu for chart widgets; the table is a real table with a caption.
- **Repo placement:** `apps/web/src/components/designer/WidgetShell.tsx` (new), `packages/core/src/designer/a11y.ts` (new), tests `apps/web/tests/designer-widget-a11y.test.tsx` (new).
- **Dependencies:** DSG-005, DSG-300.
- **Acceptance:**
  - [ ] Every widget has an accessible name from its title.
  - [ ] Charts have a table alternative.
  - [ ] Live announcements are opt-in.
  - [ ] Empty widgets read as empty, not as blank.
- **Test plan:** unit (label resolution), UI (screen reader walk of five widget types), accessibility audit per widget type.
- **Sources:** our design.
- **Baseline:** `[ ]` widgets render as plain sections without labels or table alternatives.
- **Arabic and RTL:** Labels come from the translated widget titles; numbers and units are formatted with the locale number system, so `ar-EG` reads Arabic-Indic digits.

### DSG-302 Contrast for text over covers and scenes

- **Parent / sub-features:** child of DSG-002, children DSG-302.1 (scrim), DSG-302.2 (text shadow fallback), DSG-302.3 (verification)
- **What it does:** Text placed over a cover image, a gradient or a scene background keeps a 4.5:1 contrast ratio through an automatic scrim whose strength is computed from the background, not guessed.
- **Rules and edge cases:**
  - 1. The scrim is a solid or gradient overlay under the text with an alpha between 0 and 0.75, chosen as the smallest alpha that reaches 4.5:1 against the sampled background.
  - 2. The background sample is the average luminance of the region behind the text block, computed from the rendered image at 8 by 8 samples.
  - 3. If no alpha up to 0.75 reaches the ratio, the text switches to the theme's high contrast pair (light text on dark scrim or the reverse).
  - 4. The check runs on cover change, on theme change, on text size change and on window resize with a 150 ms debounce.
  - 5. A user can turn the scrim off for a specific page; the page then shows a warning in the page menu, not a block.
  - 6. Large text (24 px and above) uses the 3:1 threshold, matching WCAG large text.
  - 7. The computed alpha is stored so first paint matches the settled state.
- **Data:** `pages.cover.scrim?: number` plus a computed cache keyed by cover hash, theme and text size.
- **API and events:** none.
- **UI:** a "Text readability" toggle in the cover settings with a live ratio readout.
- **Repo placement:** `packages/core/src/designer/contrast.ts` (new, uses `packages/core/src/design-tokens`), `apps/web/src/components/pages/CoverTextGuard.tsx` (new), test `packages/core/tests/designer-contrast.test.ts` (new).
- **Dependencies:** DSG-203, DSG-050, MKT-002.
- **Acceptance:**
  - [ ] The chosen alpha is the smallest that passes.
  - [ ] Fallback pair is used when no alpha passes.
  - [ ] Recomputation is debounced and cached.
  - [ ] The stored alpha matches first paint.
- **Test plan:** unit (alpha search over synthetic images), visual (10 covers in light and dark), UI (toggle and warning).
- **Sources:** our design.
- **Baseline:** `[ ]` no scrim logic; covers do not exist yet.
- **Arabic and RTL:** The scrim covers the text block regardless of direction; the ratio readout and warning text are translated.

### DSG-303 Reduced motion inside designed surfaces

- **Parent / sub-features:** child of DSG-050, children DSG-303.1 (motion tokens), DSG-303.2 (per widget), DSG-303.3 (reduced motion path)
- **What it does:** Motion in a designed surface comes from a fixed set of motion tokens, and when the user prefers reduced motion every entrance, hover lift and parallax is replaced by a static state that still communicates the change.
- **Rules and edge cases:**
  - 1. Motion tokens are duration and easing pairs named calm, quick, none; a layout may pick a token but cannot author arbitrary durations above 400 ms.
  - 2. Under reduced motion every token resolves to zero duration and the final state is rendered on first paint.
  - 3. Parallax and scroll-linked reveals are disabled entirely, not shortened.
  - 4. Hover lift becomes a border or background change so the affordance survives.
  - 5. Counting numbers render their final value immediately.
  - 6. A widget that depends on motion to show a state change must also set an attribute the static path can read; a test asserts each animated widget has one.
- **Data:** `layouts.motion text` allowlisted to calm, quick, none.
- **API and events:** none.
- **UI:** a motion selector in layout settings with a "Preview without motion" switch.
- **Repo placement:** `packages/core/src/designer/motion.ts` (new), `apps/web/src/components/designer/MotionProvider.tsx` (new), tests `apps/web/tests/designer-motion.test.tsx` (new).
- **Dependencies:** DSG-050, DSG-005.
- **Acceptance:**
  - [ ] Reduced motion zeroes every token.
  - [ ] Parallax is fully disabled.
  - [ ] Every animated widget has a static state path.
  - [ ] Authored durations cannot exceed 400 ms.
- **Test plan:** unit (token resolution), UI (motion preference emulation), visual (first paint comparison).
- **Sources:** our design; existing reduced-motion helpers in `apps/web/src/lib/useReducedMotion.ts`.
- **Baseline:** `[~]` dashboard motion already respects reduced motion through `useReducedMotion`; there is no motion token system.
- **Arabic and RTL:** Motion direction mirrors for slide-in transitions, so a panel enters from the reading side in both directions.

## Direction and localization

### DSG-304 Surface direction and mirroring rules

- **Parent / sub-features:** child of DSG-020, children DSG-304.1 (direction source), DSG-304.2 (mirrored geometry), DSG-304.3 (non-mirrored items)
- **What it does:** A surface has a direction (LTR or RTL) set by the page, the workspace default or auto detection from content, and the grid, chrome and icons mirror with it except for items that must not.
- **Rules and edge cases:**
  - 1. Direction resolution order: page override, workspace default, content detection, then LTR.
  - 2. Content detection samples the first 200 characters of the page body and switches only when at least 60 percent of letters are Arabic script.
  - 3. Grid x coordinates are stored in logical units counted from the inline start edge, so a layout built in LTR renders mirrored in RTL without rewriting positions.
  - 4. Directional icons (back arrows, indentation, list markers, progress direction) mirror; non-directional ones (clock, check, media controls, brand marks) do not.
  - 5. Charts keep their axes: a time axis always runs left to right, and the y axis stays on the left unless the user asks otherwise.
  - 6. Code blocks, URLs, file paths, formulas and phone numbers stay LTR inside an RTL surface.
  - 7. Mixed direction text uses bidi isolation per block so a Latin word does not reorder the sentence around it.
  - 8. Changing direction never changes stored content or block order.
- **Data:** `pages.style.direction: 'auto'|'ltr'|'rtl'`; `workspaces.settings.defaultDirection`.
- **API and events:** style route; event `page.direction.changed`.
- **UI:** a direction control in the page menu with Auto, LTR and RTL, and a preview thumbnail of the current page mirrored.
- **Repo placement:** core `packages/core/src/pages/direction.ts` (new), `apps/web/src/components/pages/DirectionControl.tsx` (new), test `packages/core/tests/pages-direction.test.ts` (new).
- **Dependencies:** DSG-200, DSG-206.
- **Acceptance:**
  - [ ] Detection threshold is 60 percent Arabic letters.
  - [ ] Logical coordinates render mirrored without data change.
  - [ ] Non-mirrored icons are listed and tested.
  - [ ] Mixed direction text stays ordered.
- **Test plan:** unit (detection and logical to physical mapping), visual (same layout in both directions), UI (direction switch mid edit).
- **Sources:** our design; `../research/cldr-arabic-numbers-dates-bidi-04.md` (bidi isolation guidance, verified against CLDR).
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` hardcodes `lang="en"`; no direction model exists.
- **Arabic and RTL:** This entry is the direction model itself; it also fixes that Arabic-Indic digits are a locale choice, not a direction consequence.

### DSG-305 Arabic typography in widgets

- **Parent / sub-features:** child of DSG-301, children DSG-305.1 (numerals), DSG-305.2 (units and dates), DSG-305.3 (font fallback)
- **What it does:** Numbers, units, dates, times and counts inside widgets follow the locale: Arabic-Indic digits in `ar-EG`, Latin digits where the user chooses, Arabic month names, and a font fallback chain that never shows empty boxes.
- **Rules and edge cases:**
  - 1. The digit system is a setting (Arabic-Indic, Latin, or follow locale) and applies to every numeric widget.
  - 2. Percentages, ratios and scores use the locale decimal separator and keep a maximum of two decimals.
  - 3. Durations render as localized words above 60 seconds ("12 دقيقة") and as `mm:ss` below, with the separator kept LTR.
  - 4. Dates use the locale calendar preference; the Gregorian calendar stays the default for exam dates because they are tied to official schedules.
  - 5. Time formats respect the 12 or 24 hour preference, and the AM and PM equivalents are localized.
  - 6. Font fallback order is the chosen Arabic family, then the system Arabic face, then the bundled naskh face; a missing glyph test runs on every widget string table.
  - 7. Plural forms use the locale plural rules (zero, one, two, few, many, other) for counts of cards, days and minutes.
- **Data:** `user_prefs.digits: 'arabic'|'latin'|'locale'`, `user_prefs.calendar`, `user_prefs.hour12`.
- **API and events:** none at render time; preferences come from the settings store.
- **UI:** a live preview row in Settings showing a count, a percentage, a duration and a date in the chosen formats.
- **Repo placement:** core `packages/core/src/i18n/format.ts` (new, shared with 13), tests `packages/core/tests/i18n-format.test.ts` (new).
- **Dependencies:** DSG-201, 13 settings and i18n area.
- **Acceptance:**
  - [ ] Digit choice applies to all numeric widgets.
  - [ ] Plural forms follow the locale rules for at least zero, one, two, few, many.
  - [ ] No missing glyphs in the bundled Arabic strings.
  - [ ] Durations switch format at 60 seconds.
- **Test plan:** unit (format matrix over five locales), visual (Arabic dashboard screenshot), UI (preference switch).
- **Sources:** our design; `../research/cldr-arabic-numbers-dates-bidi-04.md` (plural rules and number formats).
- **Baseline:** `[ ]` no i18n formatting layer.
- **Arabic and RTL:** This entry defines the Arabic behavior; Latin digits remain available for users who prefer them, without changing direction.

### DSG-306 Accessibility check panel in the designer

- **Parent / sub-features:** child of DSG-003, children DSG-306.1 (checks), DSG-306.2 (severity), DSG-306.3 (jump to issue)
- **What it does:** A panel lists accessibility problems in the current layout with severity, a plain explanation and a jump to the offending widget, and it blocks publishing a layout to the marketplace while a blocking issue remains.
- **Rules and edge cases:**
  - 1. Checks: text contrast below threshold, missing widget title, chart without table alternative, motion without a static path, focus order mismatch, touch target under 44 px, cover without scrim while text sits on it.
  - 2. Severity is blocking (contrast, missing title, focus order) or advisory (touch target, advisory wording).
  - 3. Each row names the widget, the rule and the fix, and clicking it selects the widget and opens its settings.
  - 4. The panel re-runs on change with a 300 ms debounce and shows a count badge in the edit bar.
  - 5. Blocking issues stop the marketplace publish step (MKT-021) but never stop local saving.
  - 6. The check result is stored with the layout revision so the marketplace can trust it within that revision.
  - 7. A layout with zero issues shows a short confirmation, not an empty panel.
- **Data:** `layouts.a11y_report json` with `{ revision, issues: [{ rule, widgetId, severity }] }`.
- **API and events:** computed client side; sent with publish; event `layout.a11y.checked`.
- **UI:** a side panel with grouped rows, a filter for blocking only, and a "Fix" link per row where an automatic fix exists.
- **Repo placement:** core `packages/core/src/designer/a11y-checks.ts` (new), `apps/web/src/components/designer/A11yPanel.tsx` (new), tests `packages/core/tests/designer-a11y-checks.test.ts` (new).
- **Dependencies:** DSG-300 to DSG-305, MKT-021.
- **Acceptance:**
  - [ ] Every listed check has a test with a failing and a passing fixture.
  - [ ] Blocking issues stop marketplace publish only.
  - [ ] Each issue jumps to its widget.
  - [ ] Report is tied to a revision.
- **Test plan:** unit (check rules), UI (panel and jump), manual script (publish attempt with one blocking issue).
- **Sources:** our design.
- **Baseline:** `[ ]` no accessibility checks in the app.
- **Arabic and RTL:** Issue messages are translated, widget names keep their own direction, and the panel sits on the reading side in RTL.
