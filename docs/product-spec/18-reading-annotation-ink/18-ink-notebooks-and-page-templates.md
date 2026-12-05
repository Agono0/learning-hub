# 18.18 Ink notebooks and page templates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the container around ink pages: a notebook that holds pages in order, page templates that give a page its background grid, and the page sizes a notebook can have. The ink itself is 18.1 (INK-001 to INK-012) and the tools are 18.8 (IKT-001 to IKT-010). Verified anchor: `apps/web/src/ui/InkPad.tsx` holds one pad with six colors, three widths, stroke history undo and a PNG data URL, so today there is no notebook and no page background. Research: `research/audit-learning-ink.md` (verified).

### INB-001 A notebook and its pages

- **Parent / sub-features:** INB-000 notebooks. Children INB-002 page order, INB-003 templates, INB-004 page sizes, INB-005 notebook covers, INB-006 page add and remove, INB-007 notebooks offline, INB-008 notebook search and export.
- **What it does:** A notebook holds pages in a fixed order with one page open at a time, and every page carries its own background and ink.
- **Rules and edge cases:**
  1. A notebook has a title, a page size, a default template and an ordered page list.
  2. Opening a notebook restores the last open page and the last zoom.
  3. A page belongs to exactly one notebook; moving a page between notebooks is an explicit action that keeps its ink.
  4. The page list shows a thumbnail per page and the page number in the notebook.
  5. A notebook with no pages opens on its first blank page rather than an empty state.
  6. Renaming a notebook does not change its pages or their anchors.
  7. Deleting a notebook asks about its pages in the same confirmation, naming the count.
- **Data:** `notebooks` (id, title, page size, default template, created at), `notebook_pages` (notebook id, page id, position), migration `053` (placeholder).
- **API and events:** `POST /api/ink/notebooks`, `PUT /api/ink/notebooks/:id/pages`; events `ink.notebook_created`, `ink.page_moved`.
- **UI:** a notebook list, a notebook view with the page list, and the pad for the open page.
- **Repo placement:** `packages/core/src/ink/notebook.ts` (new), `apps/web/app/ink/` (new), tests `packages/core/tests/ink-notebook.test.ts` (new).
- **Dependencies:** INK-001, IKT-001.
- **Acceptance:**
  - [ ] A notebook restores its last page and zoom.
  - [ ] A page belongs to one notebook and moves explicitly.
  - [ ] An empty notebook opens a blank page.
  - [ ] Deleting names the page count.
- **Test plan:** unit on page membership and move, manual open and restore, manual delete with pages.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified single pad), `research/audit-learning-ink.md` (verified).
- **Baseline:** `[~]` a single pad exists; there is no notebook container.
- **Arabic and RTL:** the notebook list and page list follow interface direction; a page's own content direction is set by its template (INB-003).

### INB-002 Page order and reordering

- **Parent / sub-features:** INB-001.
- **What it does:** Pages can be reordered by drag or by a move command, and the order is the order used by export and by page numbers.
- **Rules and edge cases:**
  1. Order is stored as a position list, not by rewriting page identities.
  2. Reorder works from the keyboard as move earlier, move later and move to position.
  3. A move is undoable for the session and the undo names the page.
  4. Moving a page never changes ink coordinates or annotation anchors.
  5. A contiguous range can be moved at once.
  6. The page numbers shown in the notebook follow the current order, and a page keeps an internal id that never changes.
  7. Export follows the current order (INX-002).
- **Data:** `notebook_pages.position`, migration `053` (placeholder).
- **API and events:** `PUT /api/ink/notebooks/:id/pages`; event `ink.pages_reordered`.
- **UI:** drag handles in the page list and a move menu on each page.
- **Repo placement:** `packages/core/src/ink/page-order.ts` (new), tests `packages/core/tests/ink-page-order.test.ts` (new).
- **Dependencies:** INB-001, INX-002.
- **Acceptance:**
  - [ ] Order is by position and identities never change.
  - [ ] Keyboard move works for one page and a range.
  - [ ] Ink and anchors survive a move.
  - [ ] Export follows the current order.
- **Test plan:** unit on order changes with ink attached, manual drag and keyboard move, export check.
- **Sources:** our design.
- **Baseline:** `[ ]` no page order exists.
- **Arabic and RTL:** move earlier means the leading direction of the list, so it mirrors in RTL.

### INB-003 Page templates

- **Parent / sub-features:** INB-001.
- **What it does:** A page can have a ruled, squared, dotted, blank or music background, or a template with named regions, and the template is stored as a definition rather than as pixels.
- **Rules and edge cases:**
  1. Built in templates are blank, ruled, squared, dotted, isometric and music staves.
  2. A template is defined by spacing, line weight and color, so it renders correctly at any zoom and in export.
  3. A page can use a different template from its notebook default, and changing it does not touch ink.
  4. A custom template can place named regions, such as a title area, a margin and a date box.
  5. A template is rendered under the ink and never exported into the ink layer.
  6. An RTL template mirrors its margin and its title area to the right.
  7. A template with a spacing under 4 points is refused with a message, because it becomes unreadable on a phone.
- **Data:** `page_templates` (id, kind, spacing, weight, color, regions JSON, direction), `notebook_pages.template_id`, migration `053` (placeholder).
- **API and events:** `POST /api/ink/templates`; event `ink.template_applied`.
- **UI:** a template picker with a live preview at two zoom levels, and a region editor for custom templates.
- **Repo placement:** `packages/core/src/ink/templates.ts` (new), `apps/web/src/components/ink/TemplatePicker.tsx` (new), tests `packages/core/tests/ink-templates.test.ts` (new).
- **Dependencies:** INB-001, INX-001.
- **Acceptance:**
  - [ ] Six built in templates render at any zoom.
  - [ ] Changing a template keeps the ink.
  - [ ] A custom template's regions are usable as snap targets.
  - [ ] A too tight spacing is refused.
- **Test plan:** unit on the definitions, visual check of each template at 100 and 300 percent, manual custom template.
- **Sources:** our design.
- **Baseline:** `[ ]` no page background exists.
- **Arabic and RTL:** an RTL template mirrors margins and regions, and its definition stores the direction so it renders the same on every device.

### INB-004 Page sizes and orientation

- **Parent / sub-features:** INB-001.
- **What it does:** A notebook has a page size in points, chosen from common sizes or set freely, and the ink canvas uses that size so export lands at a real scale.
- **Rules and edge cases:**
  1. Presets are A4, A5, A3, US Letter, US Legal and a square note size.
  2. A custom size is allowed between 100 and 2000 points on each side.
  3. Changing a notebook's page size is offered per page or for all pages, and for all pages it warns that ink is not rescaled.
  4. Orientation is a property of the page, so a notebook can hold portrait and landscape pages.
  5. The canvas shows the page edge, so the user sees what will print.
  6. Export uses the page size in points (INX-001, INX-002).
  7. A page size change is undoable for the session.
- **Data:** `notebook_pages.size` JSON (width, height in points), `notebooks.page_size`, migration `053` (placeholder).
- **API and events:** `PATCH /api/ink/pages/:id` with size; event `ink.page_resized`.
- **UI:** a size picker with presets and a custom width and height field, plus an orientation toggle.
- **Repo placement:** `packages/core/src/ink/page-size.ts` (new), tests `packages/core/tests/ink-page-size.test.ts` (new).
- **Dependencies:** INB-001, INX-001.
- **Acceptance:**
  - [ ] Six presets and a valid custom size.
  - [ ] A size under 100 or over 2000 points is refused.
  - [ ] Mixed orientation works in one notebook.
  - [ ] Export matches the page size in points.
- **Test plan:** unit on the size validation, manual mixed orientation notebook, export measurement.
- **Sources:** our design.
- **Baseline:** `[ ]` no page size exists.
- **Arabic and RTL:** the size fields accept Western digits and the canvas mirrors with the interface direction only for chrome, not for content.

### INB-005 Notebook covers and the notebook list

- **Parent / sub-features:** INB-001.
- **What it does:** The notebook list shows each notebook with a cover, a page count and the last edited page, so a user with many notebooks can find one.
- **Rules and edge cases:**
  1. The cover is a chosen page render, a chosen image or a generated tile with the title initials.
  2. Each row shows the page count and the last edited time in relative words.
  3. The list sorts by last edited by default and can sort by title.
  4. A notebook can be pinned to the top, and pinned notebooks keep their own order.
  5. The list supports list and grid modes, remembered per device.
  6. A search field filters by title, and an Arabic title matches through the shared fold.
  7. A notebook that is empty is marked as new rather than shown with a zero page count alone.
- **Data:** `notebooks.cover_attachment_id`, `notebooks.pinned`, migration `053` (placeholder).
- **API and events:** `GET /api/ink/notebooks`; event `ink.notebook_pinned`.
- **UI:** a notebook list with pins, two view modes and a search field.
- **Repo placement:** `apps/web/src/components/ink/NotebookList.tsx` (new), tests `apps/web/tests/notebook-list.test.ts` (new).
- **Dependencies:** INB-001, INB-003.
- **Acceptance:**
  - [ ] Covers fall back through the three sources.
  - [ ] Pinning keeps its own order.
  - [ ] Arabic title search matches through folding.
  - [ ] An empty notebook is marked as new.
- **Test plan:** UI test with six notebooks, manual pin and reorder, Arabic title search.
- **Sources:** our design.
- **Baseline:** `[ ]` no notebook list exists.
- **Arabic and RTL:** the list follows interface direction and Arabic titles display as given.

### INB-006 Adding, duplicating and removing pages

- **Parent / sub-features:** INB-001.
- **What it does:** A page can be added after the current one, duplicated with its ink and template, or removed, with the consequence stated before removal.
- **Rules and edge cases:**
  1. Add inserts after the current page with the notebook default template.
  2. Duplicate copies ink, template, size and orientation but not annotations anchored to the original.
  3. Duplicate places the copy directly after the source.
  4. Remove asks once, names the ink stroke count, and is undoable for 30 days.
  5. Removing the last page of a notebook leaves one blank page rather than an empty notebook.
  6. A page with a background image keeps it on duplicate and on restore.
  7. A batch add of five pages is one action and one undo step.
- **Data:** `notebook_pages.removed_at`, migration `053` (placeholder).
- **API and events:** `POST /api/ink/pages`, `POST /api/ink/pages/:id/duplicate`, `DELETE /api/ink/pages/:id`; events `ink.page_added`, `ink.page_removed`, `ink.page_restored`.
- **UI:** add, duplicate and remove actions on the page menu and in the page list.
- **Repo placement:** `packages/core/src/ink/page-ops.ts` (new), tests `packages/core/tests/ink-page-ops.test.ts` (new).
- **Dependencies:** INB-001, INB-003, INX-006.
- **Acceptance:**
  - [ ] Add inserts after the current page with the default template.
  - [ ] Duplicate copies ink and template and not annotations.
  - [ ] Removal names the stroke count and is undoable.
  - [ ] The last page cannot leave a notebook empty.
- **Test plan:** unit on duplicate and remove, manual batch add and undo.
- **Sources:** our design.
- **Baseline:** `[ ]` no page operations exist.
- **Arabic and RTL:** no direction-specific behavior beyond the template's own direction.

### INB-007 Notebooks offline and in sync

- **Parent / sub-features:** INB-001.
- **What it does:** A notebook page opens and accepts ink with no network, and its strokes sync when the connection returns without merging two versions of the same stroke.
- **Rules and edge cases:**
  1. Pages already opened on the device open offline, including their template and background.
  2. Ink written offline is queued per page with the stroke ids already assigned.
  3. A stroke id is generated on the device, so a reconnect never renumbers strokes.
  4. Two devices writing the same page keep both sets of strokes and mark the page as merged once.
  5. Page order changes offline sync as one operation, not per page.
  6. A page removed offline and edited on another device is restored with the edit and a line explaining it.
  7. The page shows a pending mark while its strokes are unsynced (ODN-004).
- **Data:** queue rows per page; `notebook_pages.merged_at`.
- **API and events:** the queue drains per ODN-005; events `ink.synced`, `ink.page_merged`.
- **UI:** a pending mark per page and a sync line in the notebook header.
- **Repo placement:** `packages/core/src/ink/sync.ts` (new), tests `packages/core/tests/ink-sync.test.ts` (new).
- **Dependencies:** INB-001, ODN-004, INK-001.
- **Acceptance:**
  - [ ] A page opens and accepts ink offline.
  - [ ] Stroke ids are assigned on the device.
  - [ ] Two device edits merge with both stroke sets kept.
  - [ ] A remove and edit conflict is restored with a line.
- **Test plan:** unit on the merge and conflict cases, manual two device offline edit.
- **Sources:** our design; queue behaviour per ODN-004.
- **Baseline:** `[ ]` no ink sync exists.
- **Arabic and RTL:** the sync line follows interface direction.

### INB-008 Search and export across a notebook

- **Parent / sub-features:** INB-001.
- **What it does:** A whole notebook exports as one file in order, and its recognized handwriting is searchable per page with the page named.
- **Rules and edge cases:**
  1. Export produces one PDF with every page in order and its template background.
  2. Export offers flatten and overlay where the notebook came from a PDF (INX-002).
  3. A page with no ink still exports as a page.
  4. Recognized handwriting is searchable across the notebook, with results naming the page number.
  5. Unrecognized pages are counted in the search result line (LSR-005).
  6. Export of a notebook over 300 pages runs in the background with a progress row.
  7. Export never includes pages that were removed, unless the user asks for removed pages.
- **Data:** reads pages, templates and recognized text.
- **API and events:** `POST /api/ink/notebooks/:id/export`; events `ink.notebook_export_started`, `ink.notebook_export_ready`.
- **UI:** an export action with format and page range, and notebook search in the header.
- **Repo placement:** `packages/core/src/ink/notebook-export.ts` (new), tests `packages/core/tests/notebook-export.test.ts` (new).
- **Dependencies:** INB-001, INX-002, LSR-005.
- **Acceptance:**
  - [ ] Export keeps page order and template backgrounds.
  - [ ] An ink-less page still exports.
  - [ ] Search names the page number and counts unrecognized pages.
  - [ ] A large notebook exports in the background.
- **Test plan:** unit on the export manifest, manual export and open elsewhere, search across ten pages.
- **Sources:** our design; export mechanics per INX-002.
- **Baseline:** `[ ]` no notebook export exists.
- **Arabic and RTL:** exported Arabic handwriting renders as drawn; page numbers use Western digits in the search line.
