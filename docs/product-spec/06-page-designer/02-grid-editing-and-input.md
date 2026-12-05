# 06.02 Page designer: grid editing and input

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-constraints.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline marks read from `apps/web/src/components/dashboard/widgets.tsx` (reorder only, order in localStorage) and `apps/web/app/page.tsx` (Today dashboard). Everything below is our design unless a Sources line names a research file.

## Pointer editing

### DSG-100 Drag model for placements

- **Parent / sub-features:** child of DSG-003 (designer mode), children DSG-100.1 (threshold), DSG-100.2 (ghost), DSG-100.3 (autoscroll)
- **What it does:** Dragging a widget in edit mode picks it up after a small movement threshold, shows a ghost at the candidate position, and moves other widgets out of the way before the drop. Dropping commits one undoable step.
- **Rules and edge cases:**
  - 1. A pointer must travel 4 px (or 250 ms of hold on touch) before a drag starts, so a click never moves a widget.
  - 2. The ghost shows the target box in grid units, snapped to the grid unless Alt (Option on macOS) is held for free placement.
  - 3. Widgets pushed out of the way move by the smallest displacement that frees the target box, ordered by y then x then id, so the same drag always resolves the same way.
  - 4. Dragging a widget to the same box it started in emits no history entry and no save.
  - 5. Dragging near a viewport edge scrolls the surface at 8 px per frame up to 400 px per second.
  - 6. A drag that leaves the window and releases outside cancels and restores the original position.
  - 7. Escape during a drag cancels; Enter or pointer release commits.
  - 8. Only one drag can be active; a second pointer down is ignored until the first ends.
- **Data:** no new table. The drag writes into the in-memory `LayoutDoc` (DSG-001) and one history entry (DSG-104).
- **API and events:** none at drag time. A commit triggers the layout save route from DSG-001 and the client event `designer.drag.committed` used by the draft autosave.
- **UI:** `DesignerGrid` renders the ghost layer above placements, below the drag handle outline. States: idle, dragging, invalid target (red outline, drop rejected), dropping.
- **Repo placement:** web component `apps/web/src/components/designer/DesignerGrid.tsx` (new), interaction hook `apps/web/src/components/designer/use-grid-drag.ts` (new), core helper `packages/core/src/designer/overlap.ts` (new), tests `packages/core/tests/designer-overlap.test.ts` (new).
- **Dependencies:** DSG-001, DSG-002, DSG-003, DSG-104.
- **Acceptance:**
  - [ ] A click without movement never changes the layout.
  - [ ] The same drag repeated from the same start state produces the same final document.
  - [ ] A cancelled drag restores the exact previous document.
  - [ ] Autoscroll speed is capped and stops when the pointer stops near the edge.
- **Test plan:** unit (overlap resolution determinism over 500 random drags), UI (pointer and touch simulation), manual script (drag at 200 percent zoom, drag with reduced motion on).
- **Sources:** our design; `../research/heptabase-inventory-01-core-model.md` (free canvas dragging as an idea input only, not a grid).
- **Baseline:** `[ ]` no drag code in `apps/web/src/components/dashboard/widgets.tsx`; only a reorder list exists.
- **Arabic and RTL:** Drag direction is mirrored: a widget dropped to the visual left in RTL stores the x position counted from the right edge, and the ghost preview follows the mirrored axis.

### DSG-101 Resize handles and size constraints

- **Parent / sub-features:** child of DSG-003, children DSG-101.1 (per-corner handles), DSG-101.2 (minimum and maximum), DSG-101.3 (aspect lock)
- **What it does:** In edit mode a selected widget shows eight handles. Dragging one changes width and height in grid units within the widget's own minimum and maximum, and the neighbouring widgets shift when the new size would overlap them.
- **Rules and edge cases:**
  - 1. Each widget type declares `minSize` and `maxSize` in grid units; a resize below the minimum stops at the minimum and the handle stops following the pointer.
  - 2. Resizing from a left or top handle keeps the opposite edge fixed, so the widget grows in the direction the user drags.
  - 3. Shift on a corner handle locks the current aspect ratio; the ratio is the one at the start of the drag, not the widget default.
  - 4. The height in grid units is computed from the row height in the active breakpoint, so the same widget keeps its pixel height when a breakpoint changes.
  - 5. A resize that would push another widget off the grid is refused with a shake and a message naming the blocked widget.
  - 6. A widget whose content needs a fixed height (a chart with a fixed aspect) reports it through `dataDeps` and the handle snaps to whole multiples of its natural height.
  - 7. Resizing is one history entry per drag, not one per pointer move.
- **Data:** `minSize`, `maxSize`, `naturalHeight` in the widget registration (DSG-005); no storage change.
- **API and events:** none during the drag; commit uses the layout save route.
- **UI:** handles are 10 px squares with a 44 px touch hit area; the cursor changes per corner; a size badge shows `w x h` in cells while dragging.
- **Repo placement:** `apps/web/src/components/designer/ResizeHandles.tsx` (new), `packages/core/src/designer/constraints.ts` (new), test `packages/core/tests/designer-constraints.test.ts` (new).
- **Dependencies:** DSG-005, DSG-100.
- **Acceptance:**
  - [ ] Every widget type respects its declared minimum and maximum.
  - [ ] The opposite edge stays fixed for left and top handles.
  - [ ] Aspect lock uses the ratio at drag start.
  - [ ] A blocked resize leaves the document unchanged.
- **Test plan:** unit (constraint solver over random sizes), UI (each handle, keyboard equivalent), visual (handles at 1x and 2x pixel ratio).
- **Sources:** our design.
- **Baseline:** `[ ]` no resize code anywhere in `apps/web`.
- **Arabic and RTL:** Handle positions mirror with the surface, and the left handle in LTR becomes the right handle in RTL while keeping the same stored edge.

### DSG-102 Keyboard move, resize and reorder

- **Parent / sub-features:** child of DSG-003, children DSG-102.1 (focus model), DSG-102.2 (announcements), DSG-102.3 (shortcut map)
- **What it does:** Every pointer edit has a keyboard equivalent. Tab selects widgets, Space picks one up, arrow keys move by one cell, Shift plus arrows resize, Enter drops, Escape cancels, and the whole session can be completed without a mouse.
- **Rules and edge cases:**
  - 1. Focus order follows reading order of the layout (y then x, mirrored in RTL), not DOM order.
  - 2. Moving a widget by keyboard pushes others with the same rule as pointer drags (DSG-100 rule 3).
  - 3. Each move, resize and drop announces the new position and size through a polite live region, for example "Due cards, column 3, row 2, 4 by 3".
  - 4. Holding an arrow key repeats at the operating system repeat rate but is coalesced into one history entry per second.
  - 5. `Ctrl` plus arrow (Command on macOS) jumps to the nearest free cell in that direction.
  - 6. The shortcut map is listed in a help sheet reachable with `?`, and the same keys work in the catalog panel.
  - 7. A keyboard move that would leave the grid is refused with an announcement, not silently clamped.
- **Data:** no storage change.
- **API and events:** client event `designer.announce` feeds the live region; commit uses the layout save route.
- **UI:** a selected widget shows a dashed outline and a focus ring that stays visible on every theme; the live region is a visually hidden element at the end of the surface.
- **Repo placement:** `apps/web/src/components/designer/use-grid-keyboard.ts` (new), `apps/web/src/components/designer/DesignerHelpSheet.tsx` (new), tests `apps/web/tests/designer-keyboard.test.tsx` (new).
- **Dependencies:** DSG-100, DSG-101, DSG-002.
- **Acceptance:**
  - [ ] All edits possible by pointer are possible by keyboard.
  - [ ] Focus order matches visual reading order in both directions.
  - [ ] Every move and resize is announced.
  - [ ] Shortcut help lists every key the designer listens for.
- **Test plan:** UI (keyboard only script covering add, move, resize, drop, cancel), accessibility audit with a screen reader, manual script in RTL locale.
- **Sources:** our design.
- **Baseline:** `[ ]` dashboard reorder is drag only; no keyboard grid editing.
- **Arabic and RTL:** Arrow keys follow the visual direction, so Right moves a widget right in LTR and left in RTL, and announcements use translated position words with Arabic-Indic digits in `ar-EG`.

### DSG-103 Multi-select, alignment and distribution

- **Parent / sub-features:** child of DSG-003, children DSG-103.1 (marquee), DSG-103.2 (align), DSG-103.3 (distribute), DSG-103.4 (group move)
- **What it does:** Select several widgets with Shift click or a marquee, then move them together, align their edges, distribute them evenly, or apply one setting to all of them.
- **Rules and edge cases:**
  - 1. Shift click toggles a widget in the selection; a marquee selects every widget it overlaps by at least 30 percent of its area.
  - 2. A group move keeps relative positions; if the group cannot fit at the target, the whole move is refused rather than partially applied.
  - 3. Align supports left, right, top, bottom, center horizontal and center vertical, relative to the selection bounding box.
  - 4. Distribute evens the gaps, not the centers, and requires at least three selected widgets.
  - 5. Applying a setting to a multi-selection shows how many widgets will change and requires confirmation above 10 widgets.
  - 6. Selection is cleared by Escape, by clicking empty surface, and by leaving edit mode.
  - 7. Mixed widget types in one selection only expose settings they share.
- **Data:** no storage change; the selection is component state.
- **API and events:** one layout save per committed multi-edit.
- **UI:** selection count chip in the toolbar, align and distribute icons disabled with a reason tooltip when not applicable.
- **Repo placement:** `apps/web/src/components/designer/SelectionToolbar.tsx` (new), `packages/core/src/designer/align.ts` (new), test `packages/core/tests/designer-align.test.ts` (new).
- **Dependencies:** DSG-100, DSG-102, DSG-006.
- **Acceptance:**
  - [ ] Marquee threshold is exactly 30 percent of widget area.
  - [ ] A group move that cannot fit changes nothing.
  - [ ] Distribute requires three or more and evens gaps.
  - [ ] Multi-edit applies one history entry.
- **Test plan:** unit (align and distribute geometry), UI (marquee with RTL surface), manual script (mixed selection of five widgets).
- **Sources:** our design; `../research/figjam-inventory-04.md` (multi-select and alignment tools in a whiteboard, used as an idea input only).
- **Baseline:** `[ ]` no selection model in the dashboard.
- **Arabic and RTL:** Align left and align right map to the visual edges, and the toolbar order mirrors so the leading edge control sits first in RTL.

### DSG-104 Undo, redo and history limits

- **Parent / sub-features:** child of DSG-003, children DSG-104.1 (entry kinds), DSG-104.2 (coalescing), DSG-104.3 (persistence)
- **What it does:** Edit mode keeps a bounded history of layout changes with undo and redo, keyboard shortcuts, and a recovery copy that survives a reload.
- **Rules and edge cases:**
  - 1. Entry kinds: add, remove, move, resize, config change, page style change, template apply.
  - 2. Consecutive moves of the same widget within 1 second coalesce into one entry.
  - 3. History holds 50 entries; dropping the oldest entry never changes the document, only what can be undone.
  - 4. Undo past the first entry is a no-op with a short message, not an error.
  - 5. A new edit after an undo clears the redo branch.
  - 6. History lives in memory for the session and a compressed draft is written to local storage at most once per 2 seconds, capped at 256 KB; when the cap is hit the draft keeps the last 10 entries and says so.
  - 7. Reopening the designer after a crash offers the draft with a diff summary (widgets added, moved, removed) before restoring.
  - 8. Saving the layout clears the draft and the history stays usable until edit mode closes.
- **Data:** no table; draft key `lh.designer.draft.<layoutId>` in local storage with `{v, savedAt, doc, history}`.
- **API and events:** client events `designer.undo`, `designer.redo`, `designer.draft.saved`.
- **UI:** undo and redo buttons in the edit bar with disabled states; the recovery prompt is a dialog with Restore and Discard, defaulting to Restore.
- **Repo placement:** `apps/web/src/components/designer/use-designer-history.ts` (new), `packages/core/src/designer/history.ts` (new), tests `packages/core/tests/designer-history.test.ts` (new).
- **Dependencies:** DSG-001, DSG-003.
- **Acceptance:**
  - [ ] Coalescing merges rapid moves of one widget and nothing else.
  - [ ] History is capped at 50 entries.
  - [ ] Draft survives a reload and is offered once.
  - [ ] Undo after save still works until edit mode closes.
- **Test plan:** unit (history stack and coalescing), UI (reload during edit), manual script (kill the tab process and reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no undo stack in the dashboard.
- **Arabic and RTL:** The recovery dialog and the undo labels are translated; the diff summary lists widget titles in the current direction and keeps English widget ids LTR.

### DSG-105 Guides, snapping and tidy up

- **Parent / sub-features:** child of DSG-003, children DSG-105.1 (grid snap), DSG-105.2 (edge guides), DSG-105.3 (tidy up)
- **What it does:** While dragging, the surface shows alignment guides against other widgets and the grid, snapping within a small distance, and a "Tidy up" action compacts the layout with no gaps.
- **Rules and edge cases:**
  - 1. Snap distance is 6 px at 100 percent zoom and scales with zoom so it feels the same at any scale.
  - 2. Guides appear for shared left, right, top and bottom edges and for equal gaps; at most six guides show at once, nearest first.
  - 3. Snapping to another widget wins over snapping to the grid when both are in range.
  - 4. Tidy up compacts rows upward in reading order, keeps widget sizes, and never reorders widgets within a row.
  - 5. Tidy up is one history entry and shows a preview count ("moves 14 widgets") before applying above 20 moves.
  - 6. Guides are hidden under reduced motion and replaced by the snapped position only.
- **Data:** no storage change.
- **API and events:** none.
- **UI:** 1 px guide lines in the accent color at 60 percent opacity; a toggle for guides in the edit bar, remembered per device.
- **Repo placement:** `apps/web/src/components/designer/Guides.tsx` (new), `packages/core/src/designer/snap.ts` (new), test `packages/core/tests/designer-snap.test.ts` (new).
- **Dependencies:** DSG-100, DSG-001.
- **Acceptance:**
  - [ ] Snap distance stays constant in screen pixels across zoom levels.
  - [ ] At most six guides render.
  - [ ] Tidy up preserves widget sizes and row order.
  - [ ] Guides off leaves snapping to the grid only.
- **Test plan:** unit (snap candidates and tie breaks), UI (drag with zoom 50, 100, 200 percent), visual (guide contrast on light and dark themes).
- **Sources:** our design.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** Guides and the tidy up order follow the visual axis, so compaction in RTL starts from the right edge of each row.

### DSG-106 Edit mode lifecycle and exit rules

- **Parent / sub-features:** child of DSG-003, children DSG-106.1 (enter and exit), DSG-106.2 (unsaved changes), DSG-106.3 (other editors)
- **What it does:** Edit mode is an explicit state with a clear entry point, a save and discard bar, and safe handling when the user leaves, reloads or another surface changes the same layout.
- **Rules and edge cases:**
  - 1. Edit mode starts from a "Customize" button, a keyboard shortcut in the layout menu, or the URL flag `?edit=1`.
  - 2. Leaving with unsaved changes asks Save, Discard or Keep editing; the default is Keep editing.
  - 3. Reload keeps the draft (DSG-104) and restores edit mode with the same selection.
  - 4. If the layout changes on another device while edit mode is open, the save is rejected with `layout_conflict` and offers a diff with Keep mine, Take theirs, or Merge by widget id.
  - 5. Read-only viewers never see edit affordances; the button is absent, not disabled, and the route returns a denial state for a direct URL.
  - 6. A layout being edited elsewhere on the same account shows a banner naming the other device, without blocking.
  - 7. Exiting edit mode stops the draft timer and clears the local draft after a successful save.
- **Data:** draft key from DSG-104; conflict resolution records `updated_at` and a per-layout `revision` integer.
- **API and events:** `GET /api/layouts/:id` returns `revision`; `PUT /api/layouts/:id` requires `If-Match: revision`. Events `layout.saved`, `layout.conflict`.
- **UI:** edit bar with Save, Discard, Undo, Redo and an unsaved dot; conflict dialog with a per-widget diff.
- **Repo placement:** handler `apps/web/src/server/handlers/layouts/[id]/route.ts` (new), component `apps/web/src/components/designer/EditBar.tsx` (new), page `apps/web/app/page.tsx` (edit flag wiring).
- **Dependencies:** DSG-001, DSG-104, PRM-003.
- **Acceptance:**
  - [ ] Leaving with changes always asks.
  - [ ] A stale revision cannot overwrite a newer save.
  - [ ] Read-only access hides edit affordances and is enforced on the server.
  - [ ] Reload restores the draft once.
- **Test plan:** handler (409 on stale revision), UI (dialog paths), manual script (two browsers editing one layout).
- **Sources:** our design.
- **Baseline:** `[~]` the dashboard reorders and saves immediately; there is no edit mode.
- **Arabic and RTL:** The edit bar mirrors, Save stays the leading action, and the conflict diff aligns widget titles to the reading side.

### DSG-107 Touch and pen editing

- **Parent / sub-features:** child of DSG-003, children DSG-107.1 (touch drag), DSG-107.2 (pinch), DSG-107.3 (pen)
- **What it does:** The designer works on tablets and phones with touch and a stylus: long press picks up, two-finger pinch zooms the surface, one-finger drag pans while zoomed, and a pen drag moves a widget without scrolling the page.
- **Rules and edge cases:**
  - 1. Long press of 250 ms picks up a widget; a quick swipe scrolls the page instead.
  - 2. Pinch zoom ranges from 50 to 200 percent and is remembered per device.
  - 3. While zoomed, one-finger drag pans and a drag starting on a widget handle still edits.
  - 4. A pen pointer never scrolls the page, so handwriting and dragging do not fight the scroll view.
  - 5. Handles grow to a 44 px hit area on coarse pointers while keeping their visual size.
  - 6. A touch drag near the bottom edge does not trigger the browser pull-to-refresh gesture while a widget is picked up.
  - 7. Rotating the device keeps the zoom and the selection.
- **Data:** zoom level in local storage key `lh.designer.zoom`.
- **API and events:** none.
- **UI:** a zoom chip with minus, percentage, plus and reset; a hint the first time touch editing is used.
- **Repo placement:** `apps/web/src/components/designer/use-grid-pointer.ts` (new), `apps/web/src/components/designer/ZoomChip.tsx` (new), tests `apps/web/tests/designer-touch.test.tsx` (new).
- **Dependencies:** DSG-100, DSG-101, DSG-102.
- **Acceptance:**
  - [ ] Long press picks up and a swipe scrolls.
  - [ ] Zoom is clamped to 50 and 200 percent.
  - [ ] Pen drag never scrolls the page.
  - [ ] Pull to refresh is suppressed only during a widget drag.
- **Test plan:** UI (synthetic pointer events for touch and pen), manual script on an Android tablet and an iPad, visual (handle sizes at both pointer types).
- **Sources:** our design.
- **Baseline:** `[ ]` no touch editing.
- **Arabic and RTL:** Pinch and pan are direction agnostic; the hint text and zoom chip labels are translated and use Arabic-Indic digits in `ar-EG`.

### DSG-108 Copy, paste and duplicate between layouts

- **Parent / sub-features:** child of DSG-003, children DSG-108.1 (internal clipboard), DSG-108.2 (cross layout paste), DSG-108.3 (duplicate)
- **What it does:** Copy selected widgets, paste them into the same or another layout, and duplicate in place with an offset. The clipboard carries widget instances and their configs, never user data.
- **Rules and edge cases:**
  - 1. The internal clipboard holds placements plus configs, capped at 100 widgets and 512 KB.
  - 2. Paste places the group at the first free region that fits near the top left of the visible viewport, and shows the result selected.
  - 3. Pasting into a layout that lacks a referenced database keeps the binding empty and shows a binding prompt (DSG-060.3) instead of pasting a broken widget.
  - 4. Duplicate offsets by one cell right and one cell down, or by the mirrored direction in RTL, and refuses when there is no room.
  - 5. Copying from a layout the user cannot read is refused; the clipboard never holds data from another account.
  - 6. The system clipboard receives only a share string of the selection when the user explicitly chooses "Copy as share string", never on plain copy.
- **Data:** no table; clipboard in memory plus an optional local storage mirror cleared on sign out.
- **API and events:** none; the share string path uses MKT-012 codec.
- **UI:** context menu entries Copy, Paste, Duplicate, Copy as share string; disabled states with reasons.
- **Repo placement:** `packages/core/src/designer/clipboard.ts` (new), `apps/web/src/components/designer/DesignerContextMenu.tsx` (new), test `packages/core/tests/designer-clipboard.test.ts` (new).
- **Dependencies:** DSG-001, DSG-060, MKT-012.
- **Acceptance:**
  - [ ] Clipboard caps at 100 widgets and 512 KB.
  - [ ] Paste into a layout with missing bindings prompts instead of breaking.
  - [ ] Duplicate never overlaps silently.
  - [ ] Plain copy never writes to the system clipboard.
- **Test plan:** unit (clipboard caps and paste placement), UI (cross layout paste), manual script (paste after sign out).
- **Sources:** our design.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** Duplicate offset follows the visual axis, and pasted content keeps its own direction settings rather than inheriting the host page direction.
