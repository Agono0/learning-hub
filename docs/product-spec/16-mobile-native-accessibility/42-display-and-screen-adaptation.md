# 16.42 Display and screen adaptation

**Status:** reachable - `packages/core/src/display/dynamic-type.ts` exists and the import graph reaches it; `packages/core/tests/dynamic-type.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover safe areas, dynamic type, density, gamut, refresh and e-ink, canvas accessibility and print. Core mobile is 16.2.

### DSP-001 Safe areas and cutouts

- **Parent / sub-features:** DSP-000 display. Children DSP-002 to DSP-008.
- **What it does:** Content respects safe areas, notches, rounded corners and system bars on every device.
- **Rules and edge cases:**
  1. Use environment safe area insets.
  2. Backgrounds extend, content does not.
  3. Landscape cutouts handled.
  4. Foldable hinge per TBF-003.
  5. Full screen reading hides bars with a clear way back.
  6. Screenshots at five devices are checked.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/display/safe-area.ts` (new), tests `packages/core/tests/safe-area.test.ts` (new)
- **Dependencies:** TBF-001
- **Acceptance:**
  - [ ] Insets used.
  - [ ] Landscape handled.
  - [ ] Way back from full screen.
  - [ ] Five devices checked.
- **Test plan:** emulator test.
- **Sources:** our design
- **Baseline:** `[~]` the arithmetic is now owned by `packages/core/src/display/safe-area.ts` (verified by running, 5 cases in `packages/core/tests/safe-area.test.ts`): `contentPadding` pads by the insets and drops the bar padding in full screen while keeping the sides, `BACKGROUND_EXTENDS` records that backgrounds cover the bars, `landscapeCutoutSide` finds the side a cutout is on, `avoidHinge` pushes content clear of a foldable hinge instead of padding one edge, and `showsExitAffordance` is true whenever full screen hides the bars. Still open: no screen uses the environment insets through this, and the five device screenshot check is manual.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-002 Dynamic type and text scaling on native

- **Parent / sub-features:** DSP-001.
- **What it does:** Native text scales with OS settings up to the largest accessibility size without clipping.
- **Rules and edge cases:**
  1. Uses relative units.
  2. Fixed height containers are not used for text.
  3. Largest size tested on ten screens.
  4. Truncation shows full text on focus.
  5. Icons beside text scale.
  6. Layout switches to one column when needed.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/display/dynamic-type.ts` (new), tests `packages/core/tests/dynamic-type.test.ts` (new)
- **Dependencies:** MAG-002
- **Acceptance:**
  - [ ] Relative units.
  - [ ] Largest tested.
  - [ ] No clipping.
  - [ ] One column switch.
- **Test plan:** manual.
- **Sources:** platform text scaling (unverified, not fetched).
- **Baseline:** `[~]` the arithmetic is now owned by `packages/core/src/display/dynamic-type.ts` (verified by running, 5 cases in `packages/core/tests/dynamic-type.test.ts`): `clampTextScale` honours up to `MAX_TEXT_SCALE` (2) and never below one, `scaledPx` and `iconSize` scale to whole pixels so icons grow with the text beside them, `needsSingleColumn` switches the layout at `SINGLE_COLUMN_SCALE` (1.6) or below `SINGLE_COLUMN_WIDTH_PX` (420), and `revealsFullTextOnFocus` is true for a truncated line. Still open: the screens use their own pixel sizes, so nothing scales through this yet, and the ten screen largest size check is manual.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-003 Display zoom and density

- **Parent / sub-features:** DSP-001.
- **What it does:** Layouts adapt to OS display zoom and density settings.
- **Rules and edge cases:**
  1. Breakpoints use CSS pixels.
  2. Images use density variants.
  3. Touch targets meet SWC-004 at all densities.
  4. Tests at 1x, 2x, 3x.
  5. No blur on vector assets.
  6. Zoomed UI keeps the same width class rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/display/density.ts` (new), tests `packages/core/tests/density.test.ts` (new)
- **Dependencies:** SWC-004
- **Acceptance:**
  - [ ] Breakpoints in CSS px.
  - [ ] Targets hold.
  - [ ] Three densities tested.
  - [ ] Vector crisp.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-004 Color gamut and HDR content

- **Parent / sub-features:** DSP-001.
- **What it does:** Colors are defined in a standard space and images are not oversaturated on wide gamut screens.
- **Rules and edge cases:**
  1. Tokens in sRGB.
  2. Wide gamut only for photos by the OS.
  3. No HDR effects.
  4. Ink colors stored as sRGB values.
  5. Print uses sRGB.
  6. Tested on one wide gamut screen (unverified until run).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/display/gamut.ts` (new), tests `packages/core/tests/gamut.test.ts` (new)
- **Dependencies:** CLR-003
- **Acceptance:**
  - [ ] sRGB tokens.
  - [ ] Ink stored sRGB.
  - [ ] Print sRGB.
  - [ ] Test recorded.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-005 Refresh rate and e-ink screens

- **Parent / sub-features:** DSP-001.
- **What it does:** On high refresh screens drawing uses the full rate, and e-ink devices get a low motion mode.
- **Rules and edge cases:**
  1. Ink follows display rate.
  2. E-ink mode removes animation and uses high contrast.
  3. Mode can be forced.
  4. Page turns are instant in e-ink mode.
  5. No frame budget assumptions beyond IRQ-001.
  6. Support list stated, unverified.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a display mode setting.
- **Repo placement:** `packages/core/src/display/refresh.ts` (new), tests `packages/core/tests/refresh.test.ts` (new)
- **Dependencies:** MAG-006, IRQ-001
- **Acceptance:**
  - [ ] High rate ink.
  - [ ] E-ink mode.
  - [ ] Forced option.
  - [ ] List stated.
- **Test plan:** manual.
- **Sources:** e-ink behavior unverified.
- **Baseline:** `[~]` the profile is now owned by `packages/core/src/display/refresh.ts` (verified by running, 4 cases in `packages/core/tests/refresh.test.ts`): `displayProfile` draws at the display's own rate, assumes `DEFAULT_FPS` (60) when the platform will not say, and gives an e-ink panel `EINK_FPS` (1) with no animation, higher contrast and instant page turns; `forcesMode` says when the reader chose the mode rather than it being derived. Still open: no screen draws through the profile, and the support list for e-ink devices is stated in the spec as unverified.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-006 Screen reader focus on custom canvases

- **Parent / sub-features:** DSP-001.
- **What it does:** Canvas based surfaces expose an alternative list so assistive tech can reach content.
- **Rules and edge cases:**
  1. Ink pages expose objects as a list.
  2. Reader view exposes real text.
  3. Canvas has a name and instructions.
  4. Focus does not get stuck.
  5. Keyboard users reach tools.
  6. A test uses an accessibility tree dump.
- **Data:** none.
- **API and events:** none.
- **UI:** an object list.
- **Repo placement:** `packages/core/src/display/canvas-a11y.ts` (new), tests `packages/core/tests/canvas-a11y.test.ts` (new)
- **Dependencies:** LYR-003, VCT-006
- **Acceptance:**
  - [ ] Object list.
  - [ ] Text exposed.
  - [ ] No stuck focus.
  - [ ] Tree test.
- **Test plan:** tree test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-007 Printing and large displays

- **Parent / sub-features:** DSP-001.
- **What it does:** Layouts at 4K and print stylesheets stay readable.
- **Rules and edge cases:**
  1. Print hides chrome.
  2. Page breaks avoid cutting figures.
  3. Links print with URLs optionally.
  4. Wide screens follow TBF-006.
  5. Header and footer options.
  6. Test pages for three documents.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/display/print.ts` (new), tests `packages/core/tests/print.test.ts` (new)
- **Dependencies:** TBF-006, SYS-007
- **Acceptance:**
  - [ ] Print hides chrome.
  - [ ] Figures not cut.
  - [ ] URL option.
  - [ ] Three test pages.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DSP-008 Display test record

- **Parent / sub-features:** DSP-001.
- **What it does:** A record of devices and display settings tested.
- **Rules and edge cases:**
  1. Rows: device, setting, result.
  2. Default untested.
  3. Dated.
  4. Failures linked.
  5. Only real runs.
  6. In `docs/a11y/`.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/display/record.ts` (new), tests `packages/core/tests/record.test.ts` (new)
- **Dependencies:** TBF-008
- **Acceptance:**
  - [ ] Rows.
  - [ ] Default untested.
  - [ ] Dated.
  - [ ] Real runs.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
