# 18.55 Ink zones and regions

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/ui/InkPad.tsx` exists and the import graph reaches it; `packages/core/tests/search.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/ink/InkRegions.tsx`, `apps/web/src/server/handlers/ink/[ownerType]/[ownerId]/regions/route.ts`, `packages/core/src/zones/gesture.ts`. 3 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/zones/mark.ts`, `packages/core/src/zones/style.ts`. 3 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/ink-regions-source.ts`, `packages/core/src/zones/search.ts`, `packages/core/src/zones/source.ts`. 4 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/ink/InkRegions.tsx`, `apps/web/src/lib/ink-region-png.ts`, `apps/web/src/server/handlers/ink/[ownerType]/[ownerId]/regions/route.ts`. 6 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/ink/InkRegionNotes.tsx`, `apps/web/src/components/ink/InkRegions.tsx`, `apps/web/src/components/ink/NoteRegionsPanel.tsx`. 5 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/zones/style.ts`, `packages/core/src/zones/suggest.ts`. 3 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/ink/InkRegions.tsx`, `apps/web/src/lib/ink-pen-prefs.ts`, `packages/core/src/zones/pen.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZNE-008 Region tests

- **Parent / sub-features:** ZNE-001.
- **What it does:** Named tests for region marks on ink pages: storage, search, export and undo, with exact coordinates and expected outputs.
- **Rules and edge cases:**
  1. Store: a region `{x:0.1,y:0.2,w:0.3,h:0.1}` in page fractions is saved with label 'Diagram'; a region with an empty label is rejected with `label_required`; a region with `w` 0 is rejected with `empty_region`.
  2. Page size independence: the same region on a 1000 by 1400 page is 100,280 to 400,420 pixels and on a 500 by 700 page is 50,140 to 200,210; both must round trip to the same fractions within 0.001.
  3. Clamp: dragging a region so that `x + w` exceeds 1 clamps `x` to `1 - w`.
  4. Keyboard alternative: arrow keys move by 0.01 and Shift plus arrow resizes by 0.01; Escape cancels and restores the old rectangle.
  5. Search: searching 'diag' finds the region labeled 'Diagram' and shows page number; searching Arabic labels uses the shelf fold from SHL-007.
  6. Export: regions are exported as a list with label, page, and fractions in JSON and as a text list 'Page 3: Diagram'; the order is page then y then x.
  7. Undo: delete then undo restores the same id and label.
- **Data:** Fixtures: 2 page sizes, 6 regions across 3 pages, 1 Arabic label.
- **API and events:** Functions under test: `saveRegion`, `toPixels(region, size)`, `fromPixels`, `moveRegion`, `searchRegions`, `exportRegions`.
- **UI:** Render test: a region has a label, a pattern plus color, and focus ring; arrow keys change it by the stated step.
- **Repo placement:** `packages/core/src/zones/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** ZNE-001
- **Acceptance:**
  - [ ] Empty label and zero width are rejected with the named codes.
  - [ ] The two page sizes give the stated pixels and the same fractions within 0.001.
  - [ ] A drag past the edge clamps x to 1 minus w.
  - [ ] Export order is page, y, x.
  - [ ] Undo restores id and label.
- **Test plan:** Vitest `packages/core/tests/regions.test.ts`: `empty_label_rejected`, `zero_width_rejected`, `pixels_1000x1400`, `pixels_500x700`, `roundtrip_fraction_0_001`, `drag_clamps_to_edge`, `arrow_moves_0_01`, `escape_restores`, `search_diag_finds_diagram`, `export_sorted_page_y_x`, `delete_undo_same_id`.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/zones/export.ts`, `packages/core/src/zones/gesture.ts`, `packages/core/src/zones/mark.ts`. 3 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: region functions do not exist; the ink canvas is `apps/web/src/ui/InkPad.tsx` (read) which has no region support.
- **Arabic and RTL:** no direction-specific behavior.
