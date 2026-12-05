# 18.35 Shapes, connectors and diagrams

**Status:** reachable - `packages/core/src/ink/shapes.ts` exists and the import graph reaches it; `packages/core/tests/ink-shapes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover shapes, connectors, shape text, alignment, templates, grid and export. Ink basics are 18.1.

### DRW-001 Shape tools

- **Parent / sub-features:** DRW-000 diagrams. Children DRW-002 to DRW-008.
- **What it does:** A shape tool draws lines, rectangles, ellipses and arrows as editable objects.
- **Rules and edge cases:**
  1. Shapes are objects with stroke and fill.
  2. Handles resize.
  3. Arrowheads are options.
  4. Shapes live in the ink layer by default.
  5. Keyboard creation with numeric size.
  6. Stored as vector.
- **Data:** object rows.
- **API and events:** event `ink.shape_added`.
- **UI:** a shape menu.
- **Repo placement:** `packages/core/src/ink/shapes.ts` (new), tests `packages/core/tests/shapes.test.ts` (new)
- **Dependencies:** LYR-001, SHE-001
- **Acceptance:**
  - [ ] Five shapes.
  - [ ] Resize.
  - [ ] Numeric creation.
  - [ ] Vector.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRW-002 Connectors

- **Parent / sub-features:** DRW-001.
- **What it does:** Connectors link shapes and stay attached when shapes move.
- **Rules and edge cases:**
  1. Snap points on edges.
  2. Attached connectors follow.
  3. Delete a shape detaches with a notice.
  4. Elbow and straight styles.
  5. Labels on connectors.
  6. Undo keeps attachments.
- **Data:** connector rows.
- **API and events:** none.
- **UI:** a connector tool.
- **Repo placement:** `packages/core/src/ink/connectors.ts` (new), tests `packages/core/tests/connectors.test.ts` (new)
- **Dependencies:** DRW-001, LYR-007
- **Acceptance:**
  - [ ] Snap points.
  - [ ] Follow on move.
  - [ ] Labels.
  - [ ] Undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRW-003 Text in shapes

- **Parent / sub-features:** DRW-001.
- **What it does:** Shapes can hold text that wraps and aligns, with direction per paragraph.
- **Rules and edge cases:**
  1. Text sits inside bounds.
  2. Wrap and shrink options.
  3. Alignment start, center, end.
  4. Edit by Enter or double tap.
  5. Searchable text.
  6. Export keeps text as text.
- **Data:** shape text.
- **API and events:** none.
- **UI:** a shape text editor.
- **Repo placement:** `packages/core/src/ink/shape-text.ts` (new), tests `packages/core/tests/shape-text.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Wrap.
  - [ ] Alignment.
  - [ ] Searchable.
  - [ ] Export text.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** alignment start follows direction.

### DRW-004 Alignment and distribution

- **Parent / sub-features:** DRW-001.
- **What it does:** Selected objects align and distribute with guides.
- **Rules and edge cases:**
  1. Align edges and centers.
  2. Distribute evenly.
  3. Smart guides while moving.
  4. Guides can be off.
  5. Keyboard commands.
  6. One undo step.
- **Data:** none.
- **API and events:** none.
- **UI:** an align menu.
- **Repo placement:** `packages/core/src/ink/align.ts` (new), tests `packages/core/tests/align.test.ts` (new)
- **Dependencies:** LYR-003
- **Acceptance:**
  - [ ] Align.
  - [ ] Distribute.
  - [ ] Guides optional.
  - [ ] One undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRW-005 Diagram templates

- **Parent / sub-features:** DRW-001.
- **What it does:** A few templates: flowchart, mind map and timeline, built from shapes.
- **Rules and edge cases:**
  1. Three templates.
  2. Created as editable shapes.
  3. Never locked.
  4. Names in both languages.
  5. No third party assets.
  6. Placed on a blank page by choice.
- **Data:** template data.
- **API and events:** none.
- **UI:** a template picker.
- **Repo placement:** `packages/core/src/ink/diagram-templates.ts` (new), tests `packages/core/tests/diagram-templates.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Three templates.
  - [ ] Editable.
  - [ ] No third party assets.
  - [ ] Both languages.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** templates mirror for RTL pages.

### DRW-006 Grid and snapping

- **Parent / sub-features:** DRW-001.
- **What it does:** Optional grid and snapping help neat diagrams.
- **Rules and edge cases:**
  1. Grid sizes 5, 10 mm (proposal).
  2. Snap toggle.
  3. Grid is part of the template layer.
  4. Snap to shapes.
  5. Keyboard toggle.
  6. Export without grid by default.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a grid control.
- **Repo placement:** `packages/core/src/ink/grid.ts` (new), tests `packages/core/tests/grid.test.ts` (new)
- **Dependencies:** TRK-006
- **Acceptance:**
  - [ ] Sizes.
  - [ ] Toggle.
  - [ ] Snap to shapes.
  - [ ] Export default.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRW-007 Diagram export

- **Parent / sub-features:** DRW-001.
- **What it does:** Diagrams export as SVG and PNG with transparent background option.
- **Rules and edge cases:**
  1. SVG keeps text as text.
  2. PNG at 1x, 2x, 3x.
  3. Transparent option.
  4. Selection only or page.
  5. Names include page.
  6. Large PNGs warn.
- **Data:** none.
- **API and events:** `POST /api/ink/diagram/export`.
- **UI:** an export dialog.
- **Repo placement:** `packages/core/src/ink/diagram-export.ts` (new), tests `packages/core/tests/diagram-export.test.ts` (new)
- **Dependencies:** INX-001
- **Acceptance:**
  - [ ] SVG text kept.
  - [ ] PNG scales.
  - [ ] Transparent.
  - [ ] Selection export.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRW-008 Diagram evidence table

- **Parent / sub-features:** DRW-001.
- **What it does:** A table lists diagram features with state and tests.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/diagram-evidence.ts` (new), tests `packages/core/tests/diagram-evidence.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
