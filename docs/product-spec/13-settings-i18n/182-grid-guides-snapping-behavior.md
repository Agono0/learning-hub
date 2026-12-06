# 13.182 Grid guides and snapping behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GGE-001, GGE-002, GGE-003, GGE-004, GGE-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GGE block: grid overlays, guides, snapping and measurement readouts on canvas-style surfaces, and their accessibility alternatives. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GGE-001 Grid overlay display choices

- **Parent / sub-features:** Parent surface: Settings -> Canvas -> Grid and guides.
- **What it does:** canvas surfaces offer a grid overlay with display choices: off, dots or lines, with density control, per surface.
- **Rules and edge cases:**
  1. Choices: off, dots, lines; default off.
  2. Density offers three steps (coarse, medium, fine); the actual spacing in units shows beside each step.
  3. The choice persists per surface, not globally, stated.
  4. The grid is a visual aid only and never affects content coordinates, documented.
  5. Grid rendering respects reduced-motion and high-contrast settings (ACC rules).
- **Data:** Per-surface grid prefs.
- **API and events:** Local persistence.
- **UI:** Grid settings.
- **Repo placement:** Settings -> Canvas; canvas surfaces.
- **Dependencies:** ACC-001, STG-001.
- **Acceptance:**
  - [ ] Persistence per surface (UI test).
  - [ ] Contrast behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings strings localize; grid itself is direction-neutral.

### GGE-002 Snapping behavior

- **Parent / sub-features:** Parent surface: Settings -> Canvas -> Grid and guides.
- **What it does:** dragging objects can snap to the grid and to other objects; snapping is toggleable and its engagement shows while dragging.
- **Rules and edge cases:**
  1. Snapping toggles: to grid, to objects, both, or off; default both when the grid shows, off otherwise.
  2. An active snap shows a brief highlight on the snap target, tested.
  3. A modifier gesture temporarily suspends snapping, documented in help.
  4. Snap tolerance in screen units states in help; it never scales with zoom in a way that surprises, documented.
  5. Snapping never changes content beyond the drag the learner performs; undo restores pre-snap position.
- **Data:** Per-surface snapping prefs.
- **API and events:** Local persistence.
- **UI:** Drag affordances.
- **Repo placement:** Canvas surfaces.
- **Dependencies:** GGE-001, ZOM-001, and the undo rules.
- **Acceptance:**
  - [ ] Snap highlight (UI test).
  - [ ] Undo restoration (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlight placement correct in RTL layouts.

### GGE-003 Guide lines and position labels

- **Parent / sub-features:** Parent surface: Settings -> Canvas -> Grid and guides.
- **What it does:** learners can place guide lines on canvas surfaces; guides show position labels in the locale's units and number format.
- **Rules and edge cases:**
  1. Guides create from the canvas edge drag or an insert control; both paths document.
  2. Each guide shows its position label while placing and on hover or focus.
  3. Units follow the locale catalog (FRM rules); the choice between metric and imperial is a locale setting, not per-guide.
  4. Guides are per-canvas and save with the canvas, stated.
  5. Deleting guides supports undo, tested.
- **Data:** Guide rows per canvas.
- **API and events:** Workspace routes.
- **UI:** Guide labels; insert control.
- **Repo placement:** Canvas surfaces.
- **Dependencies:** FRM-001, GGE-001, SYN-001.
- **Acceptance:**
  - [ ] Label formatting (unit test).
  - [ ] Undo delete (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position labels use locale numerals; guide direction neutral.

### GGE-004 Measurement readouts while dragging

- **Parent / sub-features:** Parent surface: Settings -> Canvas -> Grid and guides.
- **What it does:** while dragging or resizing, readouts show size and distance values; readout formatting and rounding follow locale rules.
- **Rules and edge cases:**
  1. Readouts show width, height and distance from origin while dragging; the set is fixed, documented.
  2. Rounding displays to one decimal in the chosen unit; internal values never round, stated.
  3. Readouts position to avoid covering the dragged object, flipping near edges, tested.
  4. Readouts hide when the learner enables reduced overlay (ACC rules).
  5. Number formatting follows the locale catalog (FRM rules), including decimal separator.
- **Data:** None (transient).
- **API and events:** None.
- **UI:** Drag readouts.
- **Repo placement:** Canvas surfaces.
- **Dependencies:** ACC-001, FRM-001, GGE-001.
- **Acceptance:**
  - [ ] Edge flip (UI test).
  - [ ] Formatting (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Readouts localize; placement correct in RTL canvases.

### GGE-005 Non-visual alternatives for grid features

- **Parent / sub-features:** Parent surface: Settings -> Canvas -> Grid and guides.
- **What it does:** every grid and guide feature has a non-visual equivalent: numeric position fields and announced snap states.
- **Rules and edge cases:**
  1. Object position and size edit numerically in an inspector panel; values equal the visual drag results.
  2. Snap engagement announces to assistive tech as it happens, tested.
  3. Guide creation and deletion work from the inspector without canvas gestures.
  4. The accessibility contract for canvas surfaces lists in help (ACC rules).
  5. Numeric fields accept the locale's number format and parse it per FRM rules.
- **Data:** Inspector edits write canvas rows.
- **API and events:** Workspace routes.
- **UI:** Inspector panel.
- **Repo placement:** Canvas surfaces; inspector.
- **Dependencies:** ACC-002, FRM-001, GGE-002, GGE-003.
- **Acceptance:**
  - [ ] Inspector parity (UI test).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; numeric entry follows locale.
