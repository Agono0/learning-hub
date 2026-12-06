# 18.63 Pen hints and handwriting aids

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/ui/InkPad.tsx` exists and the import graph reaches it; `packages/core/tests/search.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover pen settings, hover, shape help and handwriting search. Core reading is 18.4.

### HNG-001 Pen pressure and tilt settings

- **Parent / sub-features:** HNG-000 pen hints. Children HNG-002 to HNG-008.
- **What it does:** Pen pressure and tilt can shape strokes, but the current pad draws constant width, so this entry states the real baseline and the steps to add pressure with a test pad.
- **Rules and edge cases:**
  1. Verified: `InkPad` handles pointer events with `setPointerCapture`, draws with fixed widths Fine 2, Medium 4, Thick 8 and round caps and joins; pressure is not used.
  2. Pointer events expose `pressure` from 0 to 1 and `pointerType` of pen, touch or mouse; for mouse the pressure is 0.5 while pressed, so pressure width only applies when `pointerType` is pen.
  3. Width at a point is `base * (0.4 + 1.2 * pressure)` (proposal), so pressure 0 gives 0.4 times and pressure 1 gives 1.6 times the base width.
  4. The curve has three presets (Light, Normal, Firm) that change the exponent, and a Reset to Normal.
  5. A test pad lets the user draw and see the line; it is shown only when a pen has been detected.
  6. Touch and mouse keep the constant width, so no input type loses features.
  7. The preference is stored per device, because pens differ.
- **Data:** `prefs.ink.pressure_curve: 'light'|'normal'|'firm'` per device (proposal).
- **API and events:** Browser Pointer Events `pressure`, `pointerType`. Event `ink.pressure_curve_changed`.
- **UI:** Settings row 'Pen pressure' with three choices, Reset and a test pad; hidden when no pen is detected.
- **Repo placement:** `packages/core/src/penhints/pressure.ts` (new), tests `packages/core/tests/pressure.test.ts` (new)
- **Dependencies:** INK-001
- **Acceptance:**
  - [ ] With a pen at pressure 1 the Medium line is 6.4 wide; at pressure 0 it is 1.6 wide.
  - [ ] With a mouse the line stays 4 wide.
  - [ ] Reset sets the curve to Normal.
  - [ ] The test pad is not shown on a device that never reported `pointerType` pen.
- **Test plan:** Unit on the width function: `pressure_0_gives_0_4x`, `pressure_1_gives_1_6x`, `mouse_ignores_pressure`, `touch_ignores_pressure`, `curve_presets_ordered_light_lt_normal_lt_firm_at_pressure_0_5`. Manual on an iPad with pencil and an Android stylus.
- **Sources:** our design
- **Baseline:** `[~]` pointer input, fixed widths 2, 4 and 8, round caps and capture exist (`apps/web/src/ui/InkPad.tsx`, verified). Pressure, presets and the test pad are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-002 Hover preview

- **Parent / sub-features:** HNG-001.
- **What it does:** Pen hover shows the tool size and color where supported.
- **Rules and edge cases:**
  1. Hover where available.
  2. Off option.
  3. No effect on touch.
  4. Reduced motion.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/hover.ts` (new), tests `packages/core/tests/hover.test.ts` (new)
- **Dependencies:** HNG-001
- **Acceptance:**
  - [ ] Off works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/lib/ink-pen-prefs.ts`, `apps/web/src/ui/VectorInkPad.tsx`, `packages/core/src/penhints/hover.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-003 Shape snapping

- **Parent / sub-features:** HNG-001.
- **What it does:** Hold to snap lines and basic shapes with undo.
- **Rules and edge cases:**
  1. Hold time setting.
  2. Shapes list.
  3. Undo.
  4. Off.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/shapes.ts` (new), tests `packages/core/tests/shapes.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Undo works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/lib/ink-pen-prefs.ts`, `apps/web/src/ui/VectorInkPad.tsx`, `packages/core/src/ink/editor.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-004 Handwriting search

- **Parent / sub-features:** HNG-001.
- **What it does:** Handwritten notes are searchable through OCR where available.
- **Rules and edge cases:**
  1. Local OCR.
  2. Confidence.
  3. Index.
  4. Manual text overlay.
  5. Arabic handwriting unverified.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Search hits OCR text.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/ink/HandwritingSearch.tsx`, `packages/core/src/penhints/search.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-005 Palm rejection and tilt

- **Parent / sub-features:** HNG-001.
- **What it does:** Palm rejection modes with a test.
- **Rules and edge cases:**
  1. Modes.
  2. Test area.
  3. Per device.
  4. Fallback to finger draw off.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/palm.ts` (new), tests `packages/core/tests/palm.test.ts` (new)
- **Dependencies:** HNG-001
- **Acceptance:**
  - [ ] Test area works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-006 Double tap and squeeze actions

- **Parent / sub-features:** HNG-001.
- **What it does:** Pen button actions are mapped with defaults.
- **Rules and edge cases:**
  1. Defaults.
  2. Mapping.
  3. Unsupported hidden.
  4. Reset.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/buttons.ts` (new), tests `packages/core/tests/buttons.test.ts` (new)
- **Dependencies:** SWC-007
- **Acceptance:**
  - [ ] Mapping saved.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-007 Ruler and grid aids

- **Parent / sub-features:** HNG-001.
- **What it does:** Ruler, grid and ruled paper options for ink pages.
- **Rules and edge cases:**
  1. Paper types.
  2. Ruler.
  3. Snap.
  4. Print.
  5. Export.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/ruler.ts` (new), tests `packages/core/tests/ruler.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Paper types selectable.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HNG-008 Pen hint tests

- **Parent / sub-features:** HNG-001.
- **What it does:** Tests for pen settings storage and the width and snap math, with fixed numbers.
- **Rules and edge cases:**
  1. Width function tests run on plain numbers with no canvas.
  2. Pointer event fixtures set `pointerType` and `pressure` explicitly.
  3. Undo and clear tests use a mocked 2D context that records `putImageData` and `getImageData` calls.
  4. The test for the palette asserts the six colors and three widths of `InkPad` so a change is a deliberate edit.
  5. Snap tests: a line drawn within 4 degrees of horizontal snaps to 0 degrees when held for 500 ms (proposal); at 6 degrees it does not snap.
  6. Preference storage tests round trip the three curve values and reject an unknown value.
  7. Accessibility: the toolbar buttons have `title` text 'Undo stroke' and 'Clear canvas' and a keyboard path (checked by a DOM test).
- **Data:** none, tests.
- **API and events:** none.
- **UI:** none, tests.
- **Repo placement:** `packages/core/src/penhints/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HNG-001
- **Acceptance:**
  - [ ] All named cases pass.
  - [ ] A change to the palette or widths fails the palette test.
  - [ ] Snap at 4 degrees passes and at 6 degrees does not snap.
- **Test plan:** Cases in `apps/web/tests/inkpad.test.tsx` (new): `palette_has_6_colors_and_3_widths`, `width_fine_medium_thick_2_4_8`, `pressure_curve_roundtrip_and_reject_unknown`, `snap_4deg_snaps_6deg_does_not`, `toolbar_titles_present`, `undo_calls_putImageData_once`.
- **Sources:** our design
- **Baseline:** `[ ]` there is no `InkPad` test file yet (only `notes-project-linking.test.ts` matched an ink search, verified). The palette and widths to pin exist in `apps/web/src/ui/InkPad.tsx`.
- **Arabic and RTL:** no direction-specific behavior.
