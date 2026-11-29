# 18.63 Pen hints and handwriting aids

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover pen settings, hover, shape help and handwriting search. Core reading is 18.4.

### HNG-001 Pen pressure and tilt settings
- **Parent / sub-features:** HNG-000 pen hints. Children HNG-002 to HNG-008.
- **What it does:** Pressure and tilt curves adjust to the user with a test pad.
- **Rules and edge cases:**
  1. Test pad.
  2. Curve presets.
  3. Reset.
  4. Unsupported devices hidden.
  5. Per pen.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/pressure.ts` (new), tests `packages/core/tests/pressure.test.ts` (new)
- **Dependencies:** INK-001
- **Acceptance:**
  - [ ] Reset works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **What it does:** Tests for settings storage and snapping math.
- **Rules and edge cases:**
  1. Settings.
  2. Snap math.
  3. Undo.
  4. Device matrix.
  5. CI where practical.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/penhints/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HNG-001
- **Acceptance:**
  - [ ] Snap math tested.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
