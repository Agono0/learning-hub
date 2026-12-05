# 18.32 Pen settings and tools

**Status:** reachable - `apps/web/src/components/reading/PenSettingsSheet.tsx` exists and the import graph reaches it; `packages/core/tests/pen-settings.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover pen settings, presets, smoothing, ruler, highlighter, hover, finger drawing and hardware records. Ink basics are 18.1.

### PEN-001 Pen and stylus settings

- **Parent / sub-features:** PEN-000 stylus. Children PEN-002 to PEN-008.
- **What it does:** A settings page sets pressure curve, tilt use, hand side and button actions for styluses.
- **Rules and edge cases:**
  1. Pressure curve has three presets and a custom slider.
  2. Tilt shading is optional.
  3. Writing hand setting moves lens and menus.
  4. Button actions follow platform support.
  5. A test pad shows the effect.
  6. Settings are per device.
- **Data:** `prefs.pen`.
- **API and events:** none.
- **UI:** a pen settings page.
- **Repo placement:** `packages/core/src/ink/pen-settings.ts` (new), tests `packages/core/tests/pen-settings.test.ts` (new)
- **Dependencies:** IKT-001, MAG-004
- **Acceptance:**
  - [ ] Three presets.
  - [ ] Test pad.
  - [ ] Hand setting.
  - [ ] Per device.
- **Test plan:** manual with stylus.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified) for pressure use.
- **Baseline:** `[~]` rules 1, 2, 3 (stored only) and 6 in `packages/core/src/ink/pen-settings.ts` and the sheet `apps/web/src/components/reading/PenSettingsSheet.tsx` at `/reading/pen`: three presets and a custom slider, optional tilt shading, a test pad that draws with the live settings, one record per device in `reading.pen`. Rule 3 is stored but nothing moves yet, because no lens or menu reads the hand. Rule 4 is not built, because no button event is read from the pen. The settings are in `pen-settings.ts` rather than `prefs.pen`, because the device store is already per device.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-002 Pen presets

- **Parent / sub-features:** PEN-001.
- **What it does:** Users keep up to 8 presets of tool, color and width, with names.
- **Rules and edge cases:**
  1. Presets have names.
  2. Select by tap or number key.
  3. Reorder by keyboard.
  4. Presets sync.
  5. Deleting one asks.
  6. Defaults exist.
- **Data:** `pen_presets`, migration `076` (placeholder).
- **API and events:** none.
- **UI:** a preset bar.
- **Repo placement:** `packages/core/src/ink/presets.ts` (new), tests `packages/core/tests/presets.test.ts` (new)
- **Dependencies:** CLR-003
- **Acceptance:**
  - [ ] Eight presets.
  - [ ] Names.
  - [ ] Sync.
  - [ ] Keyboard reorder.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` not built, because the preset model already lives in `packages/core/src/ink/presets.ts` (INK-002, up to 24 presets, not 8, with pattern and colour slots) and a second model would split it; sync needs a migration (076 in this entry is a placeholder) and none is reserved for it.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-003 Stroke smoothing and stabilizer

- **Parent / sub-features:** PEN-001.
- **What it does:** A smoothing setting trades lag for steadiness, with a live preview.
- **Rules and edge cases:**
  1. Levels 0 to 5 (proposal).
  2. Level 0 means raw input.
  3. Smoothing never changes stored raw data beyond the stored form.
  4. Preview on the test pad.
  5. Per tool.
  6. Latency stays within IRQ-001.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a slider.
- **Repo placement:** `packages/core/src/ink/smoothing.ts` (new), tests `packages/core/tests/smoothing.test.ts` (new)
- **Dependencies:** IRQ-001
- **Acceptance:**
  - [ ] Levels.
  - [ ] Preview.
  - [ ] Per tool.
  - [ ] Latency budget.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` rules 1 to 5 in `pen-settings.ts` (`smoothPoints`, `smoothingEpsilon`): levels 0 to 5 per tool, 0 is raw, the raw points are never edited, and the test pad previews the smoothed stroke. Rule 6 is not checked, because IRQ-001 has no latency budget in code yet.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-004 Straight lines and rulers

- **Parent / sub-features:** PEN-001.
- **What it does:** A ruler tool draws straight lines and measures angles with snap.
- **Rules and edge cases:**
  1. Ruler moves with two fingers.
  2. Snap angles at 15 degree steps optional.
  3. Length is shown in cm or inches by locale.
  4. Ruler is an object that can be hidden.
  5. Works with pencil only drawing.
  6. Keyboard alternative sets angle numerically.
- **Data:** object row.
- **API and events:** none.
- **UI:** a ruler.
- **Repo placement:** `packages/core/src/ink/ruler.ts` (new), tests `packages/core/tests/ruler.test.ts` (new)
- **Dependencies:** LYR-007, SWC-005
- **Acceptance:**
  - [ ] Draws straight.
  - [ ] Angle snap.
  - [ ] Units by locale.
  - [ ] Numeric alternative.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` not built, because the ruler is an object on the ink layer and LYR-007 and SWC-005 are not built.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-005 Highlighter behavior

- **Parent / sub-features:** PEN-001.
- **What it does:** The highlighter draws under text and ink, with multiply look and a fixed opacity.
- **Rules and edge cases:**
  1. Opacity 40 percent (proposal).
  2. It sits below ink in the stack.
  3. Stroke ends are flat.
  4. Straight highlight via hold.
  5. Highlighter over text snaps to lines optionally.
  6. Color names are shown.
- **Data:** stroke kind.
- **API and events:** none.
- **UI:** a highlighter tool.
- **Repo placement:** `packages/core/src/ink/highlighter.ts` (new), tests `packages/core/tests/highlighter.test.ts` (new)
- **Dependencies:** LYR-001
- **Acceptance:**
  - [ ] Below ink.
  - [ ] Opacity fixed.
  - [ ] Hold straight.
  - [ ] Names shown.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` not built, because the highlighter must sit below ink in the stack and LYR-001 is not built; the stored opacity is 0.35 (`HIGHLIGHTER_OPACITY`), not the 40 percent proposed here.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-006 Pen hover and cursor

- **Parent / sub-features:** PEN-001.
- **What it does:** Where the hardware reports hover the app shows a cursor and tool preview.
- **Rules and edge cases:**
  1. Preview shows width and color.
  2. Hover does not draw.
  3. No dependence on hover for any function.
  4. Hidden when not supported.
  5. Respects reduced motion.
  6. Cursor stays under the tip with small offset only for lens.
- **Data:** none.
- **API and events:** none.
- **UI:** a hover cursor.
- **Repo placement:** `packages/core/src/ink/hover.ts` (new), tests `packages/core/tests/hover.test.ts` (new)
- **Dependencies:** PEN-001
- **Acceptance:**
  - [ ] Preview shows.
  - [ ] No dependence.
  - [ ] Hidden when unsupported.
  - [ ] Reduced motion.
- **Test plan:** manual.
- **Sources:** platform hover data (unverified).
- **Baseline:** `[~]` rules 1 to 5 in `packages/core/src/penhints/hover.ts` (HNG-002) and `pen-settings.ts`: the test pad shows a size ring for a hovering pen, never draws on hover, hides it for touch and mouse, honours reduced motion and has an off switch. The ring is on the test pad only; the real ink pad does not show it yet.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-007 Finger and mouse drawing

- **Parent / sub-features:** PEN-001.
- **What it does:** Finger and mouse draw with pressure faked from speed as an option.
- **Rules and edge cases:**
  1. Default is constant width.
  2. Speed width is an option.
  3. Mouse needs no special setup.
  4. Touch with palm rejection per UND-005.
  5. Mode shows in the toolbar.
  6. Stored as standard strokes.
- **Data:** stroke fields.
- **API and events:** none.
- **UI:** an input mode.
- **Repo placement:** `packages/core/src/ink/finger-mouse.ts` (new), tests `packages/core/tests/finger-mouse.test.ts` (new)
- **Dependencies:** UND-005
- **Acceptance:**
  - [ ] Constant default.
  - [ ] Speed option.
  - [ ] Standard strokes.
  - [ ] Mode shown.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` rules 1, 2, 3 and 6 in `pen-settings.ts` (`fingerWidth`): constant width by default, speed width as an option, a mouse needs no setup. Rule 4 is not built, because palm rejection (UND-005) is not built. Rule 5 is shown in the sheet, not in a toolbar.
- **Arabic and RTL:** no direction-specific behavior.

### PEN-008 Pen hardware test record

- **Parent / sub-features:** PEN-001.
- **What it does:** A table of tested devices and styluses with results.
- **Rules and edge cases:**
  1. Rows: device, stylus, platform.
  2. Results: pass, fail, not tested.
  3. Default not tested.
  4. Date and version.
  5. Failures linked to issues.
  6. Only real tests recorded.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/pen-record.ts` (new), tests `packages/core/tests/pen-record.test.ts` (new)
- **Dependencies:** PEN-001
- **Acceptance:**
  - [ ] Rows complete.
  - [ ] Default untested.
  - [ ] Dated.
  - [ ] Real tests.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` not built, because it is a record of real device tests and no stylus has been tested; an empty table would claim nothing.
- **Arabic and RTL:** no direction-specific behavior.
