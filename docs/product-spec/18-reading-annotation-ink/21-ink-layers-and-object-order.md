# 18.21 Ink layers, object order and selection

**Baseline recheck, 2026-12-05, main 02520e002e:** 1 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/ink/InkLayerPanel.tsx` exists and the import graph reaches it; `packages/core/tests/ink-layers.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how things stack on an ink page: ink, typed text, images, highlights and the page template, and how the user selects and arranges them. Strokes are 18.1, notebooks 18.18, rendering 18.20. Verified anchor: `apps/web/src/ui/InkPad.tsx` keeps a flat stroke history with no layers and no selection.
As built (S8): the reader page has the fixed stack of LYR-001 in `packages/core/src/ink/layers.ts`, drawn as six
rows in `apps/web/src/components/ink/InkLayerPanel.tsx`, and hiding per kind of LYR-005 in
`packages/core/src/ink/visibility.ts`; nothing below the layer stack exists yet. Research: `research/audit-learning-ink.md` (verified).

### LYR-001 Fixed layer stack

- **Parent / sub-features:** LYR-000 layers. Children LYR-002 object order, LYR-003 selection, LYR-004 lock, LYR-005 hide, LYR-006 group, LYR-007 transform, LYR-008 export of layers.
- **What it does:** A page has a fixed stack from bottom to top: template, background image, images, highlights, ink, typed text. The user cannot break the stack but can reorder inside a kind.
- **Rules and edge cases:**
  1. The stack order is fixed in code and shown in a layer panel.
  2. Highlights draw under ink so handwriting over a highlight stays readable.
  3. Typed text sits above ink so it is never hidden by a scribble.
  4. A new object enters at the top of its own kind.
  5. The stack is the same on every device and in export (INX-001).
  6. A page with only a template shows an empty panel with one line, not a blank panel.
  7. The panel lists counts per kind, not every object.
- **Data:** `page_objects.kind` and `page_objects.z` integer, migration `061` (placeholder).
- **API and events:** `GET /api/ink/pages/:id/objects`; no event.
- **UI:** a layer panel with six rows, counts and a visibility toggle each.
- **Repo placement:** `packages/core/src/ink/layers.ts` (new), tests `packages/core/tests/ink-layers.test.ts` (new).
- **Dependencies:** INK-001, INB-003, IRQ-001.
- **Acceptance:**
  - [ ] The six kinds stack in the stated order.
  - [ ] Highlights are under ink and text is above it.
  - [ ] Export matches the on screen order.
  - [ ] The panel shows counts per kind.
- **Test plan:** unit on the stack comparator, visual check of ink over a highlight, export comparison.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified flat history), our design.
- **Baseline:** `[~]` the fixed stack and its panel are built; the highlights rule and the export are not.
- **As built (S8):** `packages/core/src/ink/layers.ts` holds the six kinds, their rank and z, the panel's per-kind counts and the page with nothing but its template. `apps/web/src/components/ink/InkLayerPanel.tsx` draws the six rows top first with a count each, and `apps/web/src/ui/PdfReader.tsx` draws the page's words at `layerZ('text')` above the ink at `layerZ('ink')`, so rules 1, 3, 6 and 7 hold on the reader's page.
- **Not built:** rule 2, because the reader lists highlights in a panel and draws no marks on the page, so there is no highlight layer to stack under the ink yet; rule 5's export, because the reader exports no layered file (ink exports as one SVG of strokes); and the per page stored stack, because there is no `page_objects` table and nothing in area 1 needs one.
- **Arabic and RTL:** the panel follows interface direction; layer order is direction neutral.

### LYR-002 Order inside a kind

- **Parent / sub-features:** LYR-001.
- **What it does:** Objects of one kind can be brought forward or sent back, so an image can sit over another image.
- **Rules and edge cases:**
  1. Four commands exist: to front, forward, backward, to back, within the kind only.
  2. Ink strokes keep draw order and cannot be reordered, because order is meaning for pressure and overlap.
  3. Each command has a keyboard shortcut from the registry (PSG-001).
  4. A command on a multi selection keeps the relative order of the selected objects.
  5. Every command is one undo step.
  6. A command that changes nothing is a no op with no undo entry.
  7. The new order is stored, so another device shows the same stacking.
- **Data:** `page_objects.z`.
- **API and events:** `PATCH /api/ink/objects/:id` with z; event `ink.object_reordered`.
- **UI:** context menu entries and shortcuts.
- **Repo placement:** `packages/core/src/ink/object-order.ts` (new), tests `packages/core/tests/ink-object-order.test.ts` (new).
- **Dependencies:** LYR-001, PSG-001.
- **Acceptance:**
  - [ ] Four commands work inside a kind.
  - [ ] Ink strokes cannot be reordered.
  - [ ] Relative order survives a multi selection.
  - [ ] A no op leaves no undo entry.
- **Test plan:** unit on the four commands, manual two device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no order inside a kind exists.
- **Not built:** bringing an object forward or back needs a per object store (`page_objects.z`); the reader's page is strokes and highlights, not objects, and the pad that owns stroke order is `apps/web/src/ui/VectorInkPad.tsx`, which this slice does not own. The four commands, the shortcuts, the undo step and the synced order all wait on that store.
- **Arabic and RTL:** no direction-specific behavior.

### LYR-003 Selecting objects

- **Parent / sub-features:** LYR-001.
- **What it does:** A lasso or tap selects strokes, images and text, and the selection shows what it holds in words.
- **Rules and edge cases:**
  1. Tap selects one object, lasso selects every object whose bounds are fully inside, and a modifier adds to the selection.
  2. A lasso never selects the template or the background.
  3. The selection bar says, for example, 12 strokes and 1 image.
  4. Escape or a tap on empty space clears it.
  5. A selection survives zoom and pan but not a page change.
  6. A locked object (LYR-004) is skipped by the lasso and the bar says how many were skipped.
  7. Selection works with the keyboard: Tab cycles objects in stack order.
- **Data:** selection is session state only.
- **API and events:** none.
- **UI:** a dashed outline, handles, and a selection bar with counts.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` (extend), `packages/core/src/ink/selection.ts` (new), tests `packages/core/tests/ink-selection.test.ts` (new).
- **Dependencies:** LYR-001, IKT-001, A11-001.
- **Acceptance:**
  - [ ] Lasso selects only fully enclosed objects.
  - [ ] The bar names kinds and counts.
  - [ ] Locked objects are skipped and counted.
  - [ ] Tab cycles in stack order.
- **Test plan:** unit on the containment test, manual lasso on a dense page, keyboard run.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ink/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no selection with a count bar exists.
- **Not built:** `packages/core/src/ink/index.ts` already selects only strokes whose bounds are fully inside a rectangle (`selectInside`), which is rule 1's containment test, but the count bar, the locked skip of rule 6 and the Tab cycle of rule 7 need the object model above; the rectangle selection a person uses today lives in the pad, not in the reader.
- **Arabic and RTL:** Tab order follows stack order, not direction; handles mirror only in chrome.

### LYR-004 Lock an object or a layer

- **Parent / sub-features:** LYR-001.
- **What it does:** A user can lock an object, a kind or the whole page against edits, so a scanned background is never dragged by accident.
- **Rules and edge cases:**
  1. Background images are locked by default.
  2. A locked object cannot be selected by lasso, moved, deleted or erased.
  3. A locked state shows a lock icon and the word locked, not color alone.
  4. Unlocking is one action and needs no confirmation.
  5. The eraser skips locked ink and says so once per session.
  6. Locks sync across devices.
  7. A locked page still accepts new strokes on unlocked kinds.
- **Data:** `page_objects.locked` boolean.
- **API and events:** `PATCH /api/ink/objects/:id`; event `ink.object_locked`.
- **UI:** a lock toggle in the layer panel and the context menu.
- **Repo placement:** `packages/core/src/ink/lock.ts` (new), tests `packages/core/tests/ink-lock.test.ts` (new).
- **Dependencies:** LYR-001, IRQ-005, INX-006.
- **Acceptance:**
  - [ ] Backgrounds start locked.
  - [ ] Locked objects resist every edit action.
  - [ ] The state is not color only.
  - [ ] Locks sync.
- **Test plan:** unit on each blocked action, manual lock and drag attempt.
- **Sources:** our design.
- **Baseline:** `[ ]` no locks exist.
- **Not built:** a lock is stored per object (`page_objects.locked`) and syncs, and neither the table nor the object model exists; a lock that lived only in the browser would state something about the page that a second device would contradict.
- **Arabic and RTL:** no direction-specific behavior.

### LYR-005 Hide a kind without deleting it

- **Parent / sub-features:** LYR-001.
- **What it does:** A user can hide highlights, ink or images to read what is under them, with a clear sign that something is hidden.
- **Rules and edge cases:**
  1. Hiding is per page and per device, not synced, so a second device is not surprised.
  2. A hidden kind shows a banner naming it with a show action.
  3. Hidden objects are excluded from selection and erase.
  4. Export includes hidden kinds unless the user chose visible only.
  5. Hiding resets when the page is closed unless the user pinned it.
  6. Hiding ink never changes stored strokes.
  7. A screen reader announces which kinds are hidden on page open.
- **Data:** session state; pinned state in local storage.
- **API and events:** none.
- **UI:** eye toggles in the layer panel and a banner.
- **Repo placement:** `apps/web/src/components/ink/LayerPanel.tsx` (new), tests `apps/web/tests/layer-panel.test.ts` (new).
- **Dependencies:** LYR-001, LYR-003.
- **Acceptance:**
  - [ ] Hiding is per device and reversible.
  - [ ] A banner names what is hidden.
  - [ ] Hidden objects cannot be erased.
  - [ ] Export option for visible only exists.
- **Test plan:** UI test on toggles, manual hide and export.
- **Sources:** our design.
- **Baseline:** `[~]` hiding is built per kind on one page; the export option is not.
- **As built (S8):** `packages/core/src/ink/visibility.ts` holds what can be hidden (every kind but the template), the toggle, the stack order of the hidden list, the pin, and the stored form that refuses anything it cannot read. `InkLayerPanel.tsx` draws the eye toggle per kind, the banner naming the hidden kinds with the action that brings them back, the pin, and the announcement a screen reader hears on page open; `PdfReader.tsx` drops an unpinned hiding when the page changes, keeps a pinned one on this device, and stops drawing a hidden ink layer or listing hidden highlights, so rules 1, 2, 3, 5, 6 and 7 hold.
- **Not built:** rule 4's export choice, because the reader has no export that carries layers or hidden kinds.
- **Arabic and RTL:** the banner follows interface direction.

### LYR-006 Group and ungroup

- **Parent / sub-features:** LYR-001.
- **What it does:** Selected objects can be grouped so they move and scale together, and ungrouped without loss.
- **Rules and edge cases:**
  1. A group holds objects of any kind and takes the z of its top member.
  2. Groups nest to three levels at most.
  3. Ungroup restores each member with its own position.
  4. A group is selected by one tap and entered by double tap.
  5. Deleting a group states the member count.
  6. A group containing a locked object is itself locked.
  7. Export flattens groups into their members in stack order.
- **Data:** `page_objects.group_id`, migration `061` (placeholder).
- **API and events:** `POST /api/ink/groups`; event `ink.grouped`.
- **UI:** group and ungroup actions with a count.
- **Repo placement:** `packages/core/src/ink/group.ts` (new), tests `packages/core/tests/ink-group.test.ts` (new).
- **Dependencies:** LYR-003, LYR-004.
- **Acceptance:**
  - [ ] Groups nest to three levels.
  - [ ] Ungroup loses nothing.
  - [ ] A locked member locks the group.
  - [ ] Export flattens in stack order.
- **Test plan:** unit on nesting and ungroup, manual group move.
- **Sources:** our design.
- **Baseline:** `[ ]` no groups exist.
- **Not built:** grouping needs the object model and `page_objects.group_id`; nothing on the reader's page is an object yet, so a group would have no members to hold.
- **Arabic and RTL:** no direction-specific behavior.

### LYR-007 Move, scale and rotate a selection

- **Parent / sub-features:** LYR-001.
- **What it does:** A selection can be moved, scaled and rotated, and strokes keep their shape and relative width unless the user chooses to scale width.
- **Rules and edge cases:**
  1. Move snaps to the template grid only when snapping is on.
  2. Scaling keeps aspect ratio by default; a modifier frees it.
  3. Stroke width is not scaled by default, and a toggle scales it.
  4. Rotation steps by 15 degrees with a modifier (proposal).
  5. Transform is one undo step per gesture.
  6. A transform that moves objects off the page is allowed and the page grid shows an off page mark.
  7. Transformed ink keeps its pressure array.
- **Data:** stroke points rewritten, transform recorded in history only.
- **API and events:** `PATCH /api/ink/objects` batch; event `ink.transformed`.
- **UI:** handles on the selection and numeric fields in the bar.
- **Repo placement:** `packages/core/src/ink/transform.ts` (new), tests `packages/core/tests/ink-transform.test.ts` (new).
- **Dependencies:** LYR-003, IRQ-004.
- **Acceptance:**
  - [ ] Width is not scaled by default.
  - [ ] Pressure survives a transform.
  - [ ] One undo step per gesture.
  - [ ] Off page objects are marked.
- **Test plan:** unit on matrix math, manual scale with and without width.
- **Sources:** our design.
- **Baseline:** `[ ]` no transform exists.
- **Not built:** move, scale and rotate are the pad's rectangle selection and its matrix work (`packages/core/src/ink/index.ts` moves and scales strokes today), and this slice does not own that surface; the off page mark and the numeric fields wait on the object model.
- **Arabic and RTL:** handles mirror only in chrome; transforms are page space.

### LYR-008 Layers in export and in sync

- **Parent / sub-features:** LYR-001.
- **What it does:** Export and sync carry layer order, locks and groups so another device or file shows the same page.
- **Rules and edge cases:**
  1. SVG export (INX-001) writes one group per kind in stack order.
  2. PDF overlay export (INX-002) puts ink and text in separate content groups.
  3. Sync carries z, locked and group id per object.
  4. A device on an older build ignores unknown fields and keeps them on write back.
  5. Hidden state is never synced or exported unless chosen.
  6. A merge of two devices keeps both object sets and re-sorts by z then id.
  7. A test round trips a 200 object page through export and sync.
- **Data:** the fields from LYR-001, LYR-004, LYR-006.
- **API and events:** sync path; event `ink.layers_synced`.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/layers-sync.ts` (new), tests `packages/core/tests/ink-layers-roundtrip.test.ts` (new).
- **Dependencies:** LYR-001, INX-001, INB-007.
- **Acceptance:**
  - [ ] Export groups match stack order.
  - [ ] Unknown fields survive on an old build.
  - [ ] A 200 object round trip is identical.
  - [ ] Hidden state is not synced.
- **Test plan:** round trip test, manual old build check.
- **Sources:** `packages/db/src/sync.ts` (verified), our design.
- **Baseline:** `[ ]` no layer data is exported or synced.
- **Not built:** z, lock and group have no stored form to export or sync, because there is no `page_objects` table; the 200 object round trip has nothing to round trip.
- **Arabic and RTL:** no direction-specific behavior.
