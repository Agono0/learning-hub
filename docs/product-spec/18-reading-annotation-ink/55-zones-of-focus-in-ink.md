# 18.55 Ink zones and regions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover ink regions: pages split into zones for writing, diagrams and text. Core reading is 18.4.

### ZNE-001 Region marking on ink pages
- **Parent / sub-features:** ZNE-000 ink zones. Children ZNE-002 to ZNE-008.
- **What it does:** Users mark rectangular regions with a label.
- **Rules and edge cases:**
  1. Label required.
  2. Colors plus pattern.
  3. Move and resize.
  4. Stored with the page.
  5. Keyboard alternative.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/mark.ts` (new), tests `packages/core/tests/mark.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Region saved.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-002 Region types
- **Parent / sub-features:** ZNE-001.
- **What it does:** Types: text, diagram, math, figure, margin note.
- **Rules and edge cases:**
  1. Type list.
  2. Icon plus text.
  3. Type changes allowed.
  4. Filter by type.
  5. Export keeps type.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/types.ts` (new), tests `packages/core/tests/types.test.ts` (new)
- **Dependencies:** ZNE-001
- **Acceptance:**
  - [ ] Types filter.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-003 Region search and jump
- **Parent / sub-features:** ZNE-001.
- **What it does:** Search jumps to a region by label or recognized text.
- **Rules and edge cases:**
  1. Label index.
  2. OCR text index.
  3. Jump and highlight.
  4. Arabic normalization.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Jump works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-004 Region export
- **Parent / sub-features:** ZNE-001.
- **What it does:** Regions export as images with captions.
- **Rules and edge cases:**
  1. PNG per region.
  2. Caption from label.
  3. Batch.
  4. Order.
  5. Alt text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** ZNE-001
- **Acceptance:**
  - [ ] Caption present.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-005 Region links to notes
- **Parent / sub-features:** ZNE-001.
- **What it does:** A region can link to a typed note.
- **Rules and edge cases:**
  1. Two way link.
  2. Delete handling.
  3. List.
  4. Screen reader.
  5. Anchor stable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/links.ts` (new), tests `packages/core/tests/links.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Two way links.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-006 Auto region suggestions
- **Parent / sub-features:** ZNE-001.
- **What it does:** Suggested regions from ink spacing, on device and optional.
- **Rules and edge cases:**
  1. Off default.
  2. Suggestion only.
  3. Accept or discard.
  4. Local.
  5. Unverified accuracy.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/suggest.ts` (new), tests `packages/core/tests/suggest.test.ts` (new)
- **Dependencies:** ZNE-001
- **Acceptance:**
  - [ ] Nothing sent out.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-007 Regions on tablets and pen
- **Parent / sub-features:** ZNE-001.
- **What it does:** Pen friendly handles and snapping.
- **Rules and edge cases:**
  1. Handle size.
  2. Snap to grid option.
  3. Palm rejection.
  4. Undo.
  5. Tested on one tablet.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/pen.ts` (new), tests `packages/core/tests/pen.test.ts` (new)
- **Dependencies:** INK-001
- **Acceptance:**
  - [ ] Undo works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-008 Region tests
- **Parent / sub-features:** ZNE-001.
- **What it does:** Tests for store, search and export.
- **Rules and edge cases:**
  1. Store cases.
  2. Search cases.
  3. Export cases.
  4. Undo cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zones/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** ZNE-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
