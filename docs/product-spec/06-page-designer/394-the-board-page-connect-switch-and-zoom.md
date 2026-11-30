# 06.394 Page designer: the board page, connecting, switching and zooming

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page is `apps/web/app/canvas/page.tsx`. The routes it calls are DSG-39300 to DSG-39304, an edge that names a missing item is DSG-38902, and a deleted board is DSG-39200.

### DSG-39400 Connecting two items

- **Parent / sub-features:** child of DSG-38902, children DSG-39400.1 (the first pick), DSG-39400.2 (the second pick), DSG-39400.3 (limits)
- **What it does:** Records that the Connect button sets the link source to the word `pending` and the next item pressed becomes the target, and sets the rule that the first item pressed is the source.
- **Rules and edge cases:**
  - 1. After Connect is pressed, the first item pressed becomes the source and is ringed.
  - 2. The second item pressed becomes the target and one edge is made from the first to the second.
  - 3. Pressing the same item twice makes no edge and ends the connect step.
  - 4. The app never stores an edge whose source is not an item id on the board.
  - 5. The button reads Pick a source, then Pick a target, then goes back to Connect two items.
  - 6. Pressing Connect again, or Escape, ends the step with no edge.
  - 7. A duplicate edge between the same two items in the same direction is not added.
- **Data:** the edge's source and target ids.
- **API and events:** the saved board carries the edge on the next save.
- **UI:** the board and the edge list; states: pick source, pick target.
- **Repo placement:** `apps/web/app/canvas/page.tsx` for `clickItem` and the Connect button.
- **Dependencies:** DSG-38902.
- **Acceptance:**
  - [ ] First press is the source.
  - [ ] Second press is the target.
  - [ ] Same item makes nothing.
  - [ ] No edge with a stray source.
  - [ ] Duplicates not added.
- **Test plan:** component test (press Connect, then item A, then item B, then read the edges), manual script (connect two notes and open the edge list).
- **Sources:** `apps/web/app/canvas/page.tsx`.
- **Baseline:** `[ ]` the button runs `setLinkFrom(linkFrom ? null : 'pending')` and `clickItem` then compares `linkFrom !== id`, so the first item pressed gives an edge `{ from: 'pending', to: id }`; the edge list shows `?` for that source, and nothing sets the source to an item id, at commit 37105ab.
- **Arabic and RTL:** The button words are translated.

### DSG-39401 Edits lost when the board is switched or refreshed

- **Parent / sub-features:** child of DSG-39400, children DSG-39401.1 (the switch), DSG-39401.2 (the refresh), DSG-39401.3 (limits)
- **What it does:** Records that the page copies the saved board into its working lists whenever the chosen board object changes, and sets when unsaved work is kept or asked about.
- **Rules and edge cases:**
  - 1. A person with unsaved changes who picks another board is asked whether to save, leave or stay.
  - 2. A refresh of the board list after a save does not replace edits typed after the save began.
  - 3. The app never overwrites working lists with the server copy while there are unsaved changes.
  - 4. The page shows a small mark beside Save while there are unsaved changes.
  - 5. Closing the tab with unsaved changes asks once, by the browser's own prompt.
  - 6. A save that fails keeps the working lists and shows the error beside the Save button.
  - 7. The dirty mark clears only after the server answers ok.
- **Data:** the working items and edges, and a saved copy for comparison.
- **API and events:** `PATCH /api/canvas/[id]` on save.
- **UI:** the board header; states: unsaved, saving, saved, failed.
- **Repo placement:** `apps/web/app/canvas/page.tsx` for the `useEffect` on `active` and the `save` mutation.
- **Dependencies:** DSG-39400.
- **Acceptance:**
  - [ ] Switch asks first.
  - [ ] Refresh keeps new edits.
  - [ ] Server copy waits.
  - [ ] Unsaved mark shown.
  - [ ] Failed save keeps work.
- **Test plan:** component test (edit, switch board, answer stay), manual script (type during a slow save).
- **Sources:** `apps/web/app/canvas/page.tsx`.
- **Baseline:** `[ ]` `useEffect(..., [active])` runs `setItems(active.items ?? [])` and `setEdges(...)` on every change of `active`, `onChange` of the board select calls `setActiveId` with no check, and the `save` success handler invalidates the list query, at commit 37105ab.
- **Arabic and RTL:** The three choices are translated.

### DSG-39402 Deleting an item takes its edges with it

- **Parent / sub-features:** child of DSG-39400, children DSG-39402.1 (the delete), DSG-39402.2 (the label), DSG-39402.3 (limits)
- **What it does:** Records that the item delete button removes the item and every edge that names it in the same step, and sets the label that button announces.
- **Rules and edge cases:**
  - 1. Deleting an item removes every edge with that item as source or target, as the page does now.
  - 2. The delete is part of the unsaved changes and is saved with the next save.
  - 3. An item with no text is announced by its kind and place, such as note 2, not by an empty name.
  - 4. The label for a long text uses the first 24 characters, as it does now.
  - 5. Pressing delete does not also start a connect or a drag, since the click stops there.
  - 6. The edge count in the edge panel drops at once.
  - 7. There is no undo in this spec, and a deleted item is gone until the person leaves without saving.
- **Data:** the working items and edges.
- **API and events:** none until save.
- **UI:** the item; states: empty item.
- **Repo placement:** `apps/web/app/canvas/page.tsx` for the delete button.
- **Dependencies:** DSG-39400.
- **Acceptance:**
  - [ ] Edges go with the item.
  - [ ] Saved with the next save.
  - [ ] Empty item labeled.
  - [ ] No drag or connect started.
  - [ ] Count drops.
- **Test plan:** component test (delete an item with two edges), manual script (delete an empty note and read its label).
- **Sources:** `apps/web/app/canvas/page.tsx`.
- **Baseline:** `[x]` the handler filters `items` by id and `edges` by `from` and `to`, and calls `e.stopPropagation()`; `[ ]` the label is `Delete node ${item.text.slice(0, 24)}`, which reads `Delete node ` for an empty item, at commit 37105ab.
- **Arabic and RTL:** The label is translated and its text is isolated for direction.

### DSG-39403 Zoom, pan and where an item lands

- **Parent / sub-features:** child of DSG-39400, children DSG-39403.1 (the zoom), DSG-39403.2 (the pan), DSG-39403.3 (limits)
- **What it does:** Records how the wheel zoom, empty-board pan and item drag convert screen points to board points, and sets what resets when the board changes.
- **Rules and edge cases:**
  - 1. Zoom stays between 0.4 and 2.5, and the point under the cursor stays still, as the page does now.
  - 2. A drag converts the pointer through the pan and the zoom, so an item follows the pointer at any zoom.
  - 3. An item cannot be dragged to a negative place, and there is no upper limit on the other side.
  - 4. Picking another board resets zoom to 1 and pan to the corner.
  - 5. A reset view button returns zoom and pan without touching items.
  - 6. A new item lands inside the visible part of the board, not at a fixed random place that may be off screen when panned.
  - 7. Zoom and pan are not saved with the board, and a reload starts at zoom 1.
- **Data:** none stored; zoom and pan are page state.
- **API and events:** none.
- **UI:** the board; states: zoomed, panned.
- **Repo placement:** `apps/web/app/canvas/page.tsx` for `onWheelZoom`, `toBoardSpace` and `addItem`.
- **Dependencies:** DSG-39400.
- **Acceptance:**
  - [ ] Zoom limits.
  - [ ] Drag follows at any zoom.
  - [ ] No negative place.
  - [ ] Reset on switch.
  - [ ] New item visible.
- **Test plan:** component test (zoom to the limits, drag at zoom 2), manual script (pan far away and add a note).
- **Sources:** `apps/web/app/canvas/page.tsx`.
- **Baseline:** `[x]` the zoom is clamped with `Math.min(2.5, Math.max(0.4, ...))`, `toBoardSpace` divides by `zoom`, and a drag clamps with `Math.max(0, ...)`; `[ ]` `addItem` uses `40 + Math.random() * 300` and `40 + Math.random() * 200` whatever the pan, and no code resets `zoom` or `pan` on a board change, at commit 37105ab.
- **Arabic and RTL:** The board is not mirrored; the control labels are translated.

### DSG-39404 Limits of the board page

- **Parent / sub-features:** child of DSG-39400, children DSG-39404.1 (the limits), DSG-39404.2 (the person), DSG-39404.3 (checks)
- **What it does:** Holds the limits for the board page, and records how items and edges get their ids.
- **Rules and edge cases:**
  - 1. An item id is `it-` and the time in milliseconds, and an edge id is `e-` and the time, so two made in one millisecond collide.
  - 2. The ids carry a counter or a random part so no two are equal.
  - 3. The app never reuses an id after a delete within one session.
  - 4. The wheel handler calls `preventDefault` inside a React handler, and whether the browser treats it as passive is unverified.
  - 5. The New button is off while a board is chosen, and the first select line returns to no board.
  - 6. A new board is named Canvas with today's date, which is not unique, and the list shows the id when two titles match.
  - 7. A person who reports a lost edit finds the save state in the header.
- **Data:** the item and edge ids.
- **API and events:** none.
- **UI:** none; this is a page rule.
- **Repo placement:** `apps/web/app/canvas/page.tsx`.
- **Dependencies:** DSG-39400.
- **Acceptance:**
  - [ ] Ids never collide.
  - [ ] No reuse.
  - [ ] Wheel behavior checked.
  - [ ] New button rule kept.
  - [ ] Same titles told apart.
- **Test plan:** unit (make two edges in one tick), manual script (zoom with the wheel and read the console).
- **Sources:** `apps/web/app/canvas/page.tsx`.
- **Baseline:** `[x]` `addItem` and `clickItem` build ids from `Date.now()`, and `createCanvas` names a board `Canvas ${new Date().toLocaleDateString()}`; `[ ]` no counter or random part is added to either id at commit 37105ab.
- **Arabic and RTL:** The board title uses the reader's date format.
