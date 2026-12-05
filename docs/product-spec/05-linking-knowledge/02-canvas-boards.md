# 05.02 Canvas boards: nodes, edges, tools and states

**Status:** reachable - `apps/web/app/api/canvas/[id]/route.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

A canvas board is a spatial page where cards sit at coordinates and edges connect them. This file specifies the board itself: the node types, the edge model, the tools that act on them, and the states each one shows. KNW-020 specifies the open file format and import and export. This file specifies behavior inside the editor, so an implementing agent can build the board without asking what a group does when it is resized.

Research: `../research/obsidian-inventory-02-canvas.md` (Obsidian Canvas and the JSON Canvas 1.0 spec, fetched 2026-11-29) and `../research/excalidraw-inventory-01.md` (Excalidraw, fetched 2026-11-29). Both are behavior sources. No code is copied from either product. Excalidraw is MIT, Obsidian is closed source, and neither license is needed for a behavior description. Ideas that the sources mark as inferred or unknown are marked `unverified` here and are not requirements until promoted with a test.

## What exists

- A canvas page at `apps/web/app/canvas/page.tsx` with absolute positioned cards of kind `note`, `card` or `excerpt`, each `{id, kind, text, x, y, w}`, plus an edge list `{id, from, to, label?}`. Dragging uses pointer events with no dependency.
- Storage is one JSON row per canvas in the `canvases` table (`packages/db/src/schema.ts`, `id, title, scope, scope_id, items, edges, updated_at`) with create and list in `packages/db/src/repos/canvas.ts` and routes at `apps/web/app/api/canvas/route.ts` and `apps/web/app/api/canvas/[id]/route.ts`.
- There is no selection model, no resize handle beyond width, no z-order control, no group, no pan or zoom, no keyboard operation, no undo, no export, and no link from a card to the page it quotes.

## Board model

### KNW-060 [~] Board document and identity

- **Parent / sub-features:** parent KNW-020. Children KNW-060.1 to KNW-060.4.
- **What it does:** A board is a page of kind `canvas` with a title, an optional icon, a background grid style, and a list of nodes and edges. Boards open from the sidebar tree, from search, from a link, and from a course or deck that owns them. Two boards are independent documents even when they hold identical nodes.
- **Rules and edge cases:**
  1. A board has a stable id that survives rename, move and export. Links use the id, never the title.
  2. Node ids are unique inside a board and are never reused after a node is deleted, so an undo that restores a node cannot attach edges to a new node that took the old id.
  3. A board with zero nodes is valid and opens on an empty state, not an error.
  4. Opening a board twice in two tabs shows the same content; the second tab receives change events instead of overwriting the first tab's unsaved edits.
  5. A board scoped to a course (`scope = course`) is listed on that course page and also in the canvas list; deleting the course does not delete the board, it clears the scope and shows a notice.
  6. A board whose stored JSON fails schema validation opens read-only with a repair action that keeps the raw JSON downloadable, so a corrupt board never blocks the list.
- **Data:** extend `canvases` with `kind` (`board`), `icon`, `background` (`grid | dots | plain`), `version` integer for optimistic concurrency, `deleted_at`, and `workspace_id`. Node and edge shapes follow KNW-020. Migration 060.
- **API and events:** `GET /api/canvas`, `GET /api/canvas/[id]`, `PATCH /api/canvas/[id]` with `If-Match: version`, `DELETE /api/canvas/[id]` (soft). Events `canvas.created`, `canvas.updated`, `canvas.deleted`, each carrying `canvas_id` and `version`.
- **UI:** `/canvas` list with title, node count, last edited, and owner. `/canvas/[id]` board surface with a top bar (title, undo, redo, share, export) and a floating tool rail. States: empty, loading skeleton, corrupt (read-only), denied, offline.
- **Repo placement:** page `apps/web/app/canvas/[id]/page.tsx` (new), list `apps/web/app/canvas/page.tsx` (exists), handler `apps/web/src/server/handlers/canvas/route.ts` (exists), repo `packages/db/src/repos/canvas.ts` (exists), schema `packages/db/src/schema.ts`, tests `apps/web/tests/canvas-board.test.ts` (new).
- **Dependencies:** KNW-020, PGS-001, PGS-021 (permissions), BLK-001.
- **Acceptance:**
  - [ ] A board round trips through save and reload with identical node ids, positions and edges.
  - [ ] A stale `If-Match` returns 409 and the client shows a reload prompt instead of merging silently.
  - [ ] A corrupt row opens read-only and the raw JSON is downloadable.
  - [ ] Deleting a course clears `scope` and leaves the board readable.
- **Test plan:** unit test for schema validation and version conflict; handler test for 409; UI test for the corrupt state; manual script: open the same board in two tabs and confirm the second tab is told to reload.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (verified for node and edge concepts), repo files listed above (verified at commit 37105ab).
- **Baseline:** [~] `apps/web/app/canvas/page.tsx` stores items and edges with no version, no soft delete and no scoped delete rule.
- **Arabic and RTL:** Board titles and card text are stored as Unicode and render right to left when the board direction is RTL. Node coordinates are always measured from the left edge of the world, so a board renders identically in both directions and only text alignment flips. See KNW-079.

### KNW-061 [ ] Text nodes

- **Parent / sub-features:** parent KNW-060. Children KNW-061.1 to KNW-061.3.
- **What it does:** A text node is a small page body inside the board. It holds blocks, not only a plain string, so a card can carry a heading, a list, a quote and a checkbox. Double click enters editing in place; a badge opens the node as a full page.
- **Rules and edge cases:**
  1. Text nodes use the block editor from `../02-editor-blocks/`, so any block type works, and a block type added later needs no canvas change.
  2. Editing a text node does not move its position or resize the card; the card scrolls internally when content exceeds the height.
  3. A text node with an unsupported block (a block type the running version does not know) renders a placeholder block with its raw JSON available, and saving does not drop the unknown block.
  4. Pasting rich text into a text node keeps headings, lists, links and inline code, and drops styling that has no block equivalent (fonts, colors, sizes) with a one line notice.
  5. Pasting a URL on its own line offers to convert the node to a link node (KNW-063) instead of leaving a bare URL.
  6. A text node can be converted to a page and back; converting to a page keeps the node's position as the page's board placement.
  7. Text nodes carry no implicit title. The first heading, if present, is used only as a search snippet, never as an identity.
- **Data:** `{id, type: 'text', x, y, width, height, color, body: BlockDoc}`. `BlockDoc` is the same structure the block editor stores (BLK-001). Color is a palette token, never a raw hex from the user, so themes can remap it.
- **API and events:** saved through `PATCH /api/canvas/[id]` in a batched node patch list; emits `canvas.node.updated` with `node_id` and a block-level diff summary for collaborators.
- **UI:** card surface with a hover toolbar (edit, open as page, convert, color, delete). Empty state shows "Type or paste to add text" with the caret already placed. Loading shows the last saved content, never a blank card.
- **Repo placement:** component `apps/web/src/components/canvas/TextNode.tsx` (new), block editor reused from `packages/core/src/blocks` (new per BLK-001), tests `apps/web/tests/canvas-text-node.test.ts` (new).
- **Dependencies:** BLK-001, KNW-020, KNW-060.
- **Acceptance:**
  - [ ] Every block type available in a page is available in a text node.
  - [ ] An unknown block survives a load and save cycle unchanged.
  - [ ] Pasting a URL alone offers conversion to a link node and can be dismissed.
  - [ ] Converting a text node to a page preserves board position.
- **Test plan:** unit test for paste normalization and unknown block preservation; UI test for in-place editing and the URL conversion prompt; visual check of a card with long content at three zoom levels.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (text nodes hold Markdown in the open format; verified), `../research/excalidraw-inventory-01.md` (free text element behavior; verified at the claim level).
- **Baseline:** [~] `CanvasItem.kind = 'note'` holds a plain `text` string only.
- **Arabic and RTL:** Card text direction follows the first strong character with a per-card override, and mixed Arabic and Latin text keeps numbers in the user's chosen numeral system. A card whose direction is RTL aligns its text right and keeps bullet markers on the right.

### KNW-062 [ ] Page card nodes

- **Parent / sub-features:** parent KNW-060. Children KNW-062.1 to KNW-062.2.
- **What it does:** A page card shows a live reference to a page or a database row: its icon, title, and a short excerpt or its property chips. The card is a view of the page, never a copy. Editing the page updates every card that shows it.
- **Rules and edge cases:**
  1. The card stores `page_id` and an optional `anchor` (heading or block). Title and excerpt are read at render time, so a rename shows immediately.
  2. Deleting the page leaves the card in a "page deleted" state with a restore action, and the card does not silently disappear, so a board never loses its shape.
  3. A page the viewer cannot read renders as a locked card that shows only "No access" and keeps its position and size. It never leaks the title.
  4. A card can be resized; the excerpt line count follows height within a fixed minimum of two lines.
  5. A card dragged onto a text node does not merge. Dropping a page card onto a text node inserts a page mention at the drop point instead.
  6. A database row card shows up to five chosen property chips, and the choice is stored per card, not per database.
  7. A card whose page lives in another workspace is refused with a message, because cross workspace references are not resolvable offline.
- **Data:** `{id, type: 'page', page_id, anchor?, width, height, color, show: 'excerpt' | 'properties' | 'title', property_ids?[]}`.
- **API and events:** the board loads page titles and excerpts through one batched resolve call `POST /api/canvas/[id]/resolve` that returns only fields the viewer may see, so a 200 card board does not fire 200 requests.
- **UI:** card with icon, title, excerpt or property chips, and a hover toolbar (open, change anchor, show mode, color, delete). Denied state is a lock icon with no title. Deleted state shows the restore action.
- **Repo placement:** component `apps/web/src/components/canvas/PageCard.tsx` (new), resolve handler `apps/web/src/server/handlers/canvas/resolve/route.ts` (new), tests `apps/web/tests/canvas-page-card.test.ts` (new).
- **Dependencies:** PGS-001, PGS-021, KNW-001.
- **Acceptance:**
  - [ ] Renaming the page updates every card without reopening the board.
  - [ ] A denied page card shows no title in the DOM, not even in an aria label.
  - [ ] A deleted page card survives and offers restore.
  - [ ] One resolve call serves a board of 200 cards.
- **Test plan:** handler test that a denied page returns no title field; UI test for rename propagation; performance test asserting one resolve call per board load.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (file nodes reference a vault file; verified), `../research/capacities-inventory-02-linking-graph-dates.md` (objects appear as references, not copies; verified at the claim level).
- **Baseline:** [ ] no page reference exists; `CanvasItem.kind = 'card'` holds text only.
- **Arabic and RTL:** The title renders with the page's own direction, so an Arabic page title inside an English board still reads right to left. Property chips place labels and values in the board's direction.

### KNW-063 [ ] Link nodes

- **Parent / sub-features:** parent KNW-060. Children KNW-063.1 to KNW-063.2.
- **What it does:** A link node holds an external URL and shows a card with the site name, title, description and preview image when those are available offline or from a cached fetch. Clicking opens the URL in a new tab after a confirm on the first click of a session.
- **Rules and edge cases:**
  1. A link node never fetches a preview on board open. Previews are fetched only when the user adds the link or explicitly refreshes, so opening a board never contacts third parties.
  2. A preview fetch failure keeps the URL and shows a plain card with the host name. It never blocks saving the node.
  3. The preview image is cached locally with its content type and byte size, and a cached image larger than 512 KB is downscaled before storage. The original URL is kept for export.
  4. Link nodes with `http` (not `https`) URLs show a plain warning chip and are never auto-opened.
  5. A URL that resolves to a local page through an internal scheme (`lh://page/<id>`) becomes a page card (KNW-062) instead, so pasting an internal link never produces a web card.
  6. Removing a link node does not delete cached preview data immediately; a cleanup job removes cache entries with no referencing node after seven days.
- **Data:** `{id, type: 'link', url, width, height, color, preview?: {title, description, site_name, image_asset_id, fetched_at, status}}`.
- **API and events:** `POST /api/canvas/[id]/preview` fetches one preview with a 5 second timeout and a 1 MB response cap; emits `canvas.preview.fetched`.
- **UI:** card with image, title, host, description, refresh button. States: no preview yet, fetching, fetched, failed, blocked by policy.
- **Repo placement:** component `apps/web/src/components/canvas/LinkNode.tsx` (new), preview service `apps/web/src/server/handlers/canvas/preview/route.ts` (new), tests `apps/web/tests/canvas-link-node.test.ts` (new).
- **Dependencies:** KNW-060, assets (BLK-056), network policy.
- **Acceptance:**
  - [ ] Opening a board performs zero outbound network requests for link previews.
  - [ ] A failed preview keeps the URL and the node saves.
  - [ ] A cached image over 512 KB is downscaled before storage.
  - [ ] An internal `lh://` URL becomes a page card.
- **Test plan:** unit test for URL scheme routing and cache downsizing; handler test with a mocked failing host; manual script with the network blocked.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (link nodes in the open format; verified), `../research/figjam-inventory-04.md` (embed and link behavior, verified at the claim level).
- **Baseline:** [ ] no link node exists.
- **Arabic and RTL:** Arabic titles and descriptions render right to left inside the card, and the host name stays left to right because domains are Latin. Mixed text uses the Unicode bidi algorithm with no manual reordering.

### KNW-064 [ ] Image and file nodes

- **Parent / sub-features:** parent KNW-060. Children KNW-064.1 to KNW-064.3.
- **What it does:** An image node shows a picture from the asset store, a drag and drop, a paste from the clipboard, or a file picker. A file node represents any other attachment with its icon, name and size. Both are the same node type with different media handling.
- **Rules and edge cases:**
  1. Images store width and height as the intrinsic ratio; resizing keeps the ratio unless the user holds the ratio unlock control, and a stretched image shows a "ratio unlocked" chip.
  2. An image over 8 MB is refused with the size in the message, and the accepted formats are PNG, JPEG, WebP, GIF and SVG. SVG is sanitized of scripts and external references before storage.
  3. Animated GIFs play only while the node is selected or the board is in presentation mode, so a board of ten GIFs does not spin the fan constantly.
  4. A file node whose asset is missing shows a broken state with the original file name and a remove action, and the board still saves.
  5. Alt text is a required field in the node editor when the node is an image, with a save-time warning rather than a hard block, and the alt text is used by screen readers and by export.
  6. Copying an image node to another board reuses the same asset id, so the bytes are stored once.
  7. Deleting the last reference to an asset does not delete the bytes until the trash retention window ends (KNW-060 rule 5 pattern), so undo restores the image.
- **Data:** `{id, type: 'image' | 'file', asset_id, width, height, alt?, ratio_locked: boolean, color}`.
- **API and events:** `POST /api/assets` for upload (existing pattern), then the node references `asset_id`. Emits `asset.created` and `canvas.node.updated`.
- **UI:** image card with resize handles, ratio lock toggle, alt text field in the inspector, replace action. File card with icon, name, size, open and download.
- **Repo placement:** components `apps/web/src/components/canvas/ImageNode.tsx` and `FileNode.tsx` (new), asset handling in `apps/web/src/server/handlers/images/route.ts` (exists, extend), tests `apps/web/tests/canvas-image-node.test.ts` (new).
- **Dependencies:** BLK-056 (assets), KNW-060.
- **Acceptance:**
  - [ ] An SVG containing a script tag is stored without the script.
  - [ ] An image over 8 MB is refused with a message that states the limit.
  - [ ] A missing asset shows a broken state and the board still saves.
  - [ ] Copying a node across boards keeps one asset id.
- **Test plan:** unit test for SVG sanitization and size limits; UI test for ratio lock and alt text; manual check of GIF playback pause.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (image and file nodes with size and aspect rules; verified), `../research/excalidraw-inventory-01.md` (image element resizing; verified at the claim level).
- **Baseline:** [ ] no image or file node exists.
- **Arabic and RTL:** Alt text and file names render in their own direction. Image nodes have no directional layout of their own, and the resize handles mirror to the reading side in RTL boards.

### KNW-065 [ ] Group nodes

- **Parent / sub-features:** parent KNW-060. Children KNW-065.1 to KNW-065.3.
- **What it does:** A group is a labeled frame behind other nodes that moves its members when it moves. Groups nest, so a board can hold a topic frame containing sub frames.
- **Rules and edge cases:**
  1. Membership is geometric: a node belongs to the smallest group whose bounds fully contain the node's bounds. Dragging a node out of the frame removes membership, and dragging it in adds membership, with no separate assign action required.
  2. Moving a group moves every node whose bounds are fully inside it at the moment the drag starts, and a node that was partially outside is not moved and is shown with a brief outline to explain why.
  3. Resizing a group never resizes members. Shrinking a frame past a member's bounds releases that member rather than clipping it.
  4. A group can carry a label, a background color with a fixed opacity range, and a collapsed state that hides members while keeping their data.
  5. Groups nest to a depth of four. A fifth level is refused with a message.
  6. Deleting a group asks whether to delete the members or keep them, and the default is keep.
  7. A node cannot belong to two groups at the same depth. Overlapping frames resolve by the smallest containing frame, and the inspector shows which group owns the node.
- **Data:** `{id, type: 'group', label?, x, y, width, height, color, collapsed: boolean}`. Membership is derived, never stored, so it cannot go stale.
- **API and events:** membership is computed in the client and in export; the server stores only geometry. Emits `canvas.node.updated` for geometry changes.
- **UI:** frame with a label bar at the top, a drag handle on the label, resize corners, a collapse chevron. Collapsed state shows the label and a member count.
- **Repo placement:** component `apps/web/src/components/canvas/GroupNode.tsx` (new), membership helpers in `packages/core/src/canvas/membership.ts` (new), tests `packages/core/tests/canvas-membership.test.ts` (new).
- **Dependencies:** KNW-060.
- **Acceptance:**
  - [ ] Dragging a node fully into a frame adds it to the group in the same gesture.
  - [ ] Moving a frame moves exactly the fully contained nodes.
  - [ ] Shrinking a frame releases members instead of clipping them.
  - [ ] Nesting beyond four levels is refused with a message.
- **Test plan:** unit test with 30 random rectangles against a reference containment model; UI test for drag in and out; visual check of collapsed groups.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (group nodes; membership rule is an inference there and is marked `unverified`), `../research/miro-inventory-03.md` (frames and containment, verified at the claim level).
- **Baseline:** [ ] no group node exists.
- **Arabic and RTL:** Group labels follow the board direction. Frames have no handedness, so their geometry does not flip; only the label bar text and any chevron placement mirror.

### KNW-066 [ ] Edges: sides, arrows, labels and colors

- **Parent / sub-features:** parent KNW-060. Children KNW-066.1 to KNW-066.3.
- **What it does:** An edge connects two nodes and can attach to a specific side of each, end with an arrowhead, carry a label at its midpoint, and take a color. Edges follow their nodes when nodes move or resize.
- **Rules and edge cases:**
  1. An edge endpoint attaches to a node side (`top`, `right`, `bottom`, `left`) or to the nearest side automatically. An automatic endpoint recomputes on every move and is shown as a dashed stub while dragging.
  2. An edge with both endpoints on the same node is refused at creation with a message, because a self loop has no reading order on a board.
  3. Deleting either endpoint deletes the edge in the same transaction, and undo restores both together.
  4. Edge labels are single line text capped at 80 characters, rendered with a background plate so they stay readable over crossing edges.
  5. Two edges between the same pair of nodes are allowed and are drawn with a separation offset, because a bidirectional relation is common in study boards.
  6. Edge routing is a straight line or an orthogonal route with one bend, chosen per edge. Crossing edges have no automatic avoidance in the first version, and the board does not promise it.
  7. Arrowheads are `none`, `triangle` or `open` and exist at the start, the end or both.
- **Data:** `{id, from: {node_id, side?}, to: {node_id, side?}, label?, color, arrow: 'none' | 'end' | 'both', shape: 'straight' | 'elbow'}`.
- **API and events:** stored with the board; emits `canvas.edge.updated` with both endpoint ids so collaborators can re-render only the affected pair.
- **UI:** edge hover shows handles to drag an endpoint to another node or side, plus a label field at the midpoint. Invalid drop shows a red stub and reverts on release.
- **Repo placement:** component `apps/web/src/components/canvas/EdgeLayer.tsx` (new), geometry in `packages/core/src/canvas/edges.ts` (new), tests `packages/core/tests/canvas-edges.test.ts` (new).
- **Dependencies:** KNW-060.
- **Acceptance:**
  - [ ] Moving a node keeps both of its edges attached at the chosen sides.
  - [ ] A self loop is refused with a message and no edge row is created.
  - [ ] Deleting a node deletes its edges and undo restores them together.
  - [ ] Two edges between the same pair are both visible and separately selectable.
- **Test plan:** unit test for endpoint recomputation at 20 node positions; UI test for dragging an endpoint; visual check of label plates over crossing edges.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (edges with sides, arrows, labels and colors; verified), `../research/excalidraw-inventory-01.md` (arrow binding to shapes; verified at the claim level).
- **Baseline:** [~] `CanvasEdge` stores `{id, from, to, label?}` with no sides, arrows, colors or routing.
- **Arabic and RTL:** Edge labels follow the board direction and are centered on the midpoint in both directions. Arrowhead geometry does not mirror, because a left to right reading order is not implied by a line.

### KNW-067 [ ] Selection, multi-select and the inspector

- **Parent / sub-features:** parent KNW-060. Children KNW-067.1 to KNW-067.3.
- **What it does:** Click selects one node, Shift click adds or removes, and dragging on empty board draws a marquee that selects everything it touches. The inspector shows the selection's shared properties and edits them together.
- **Rules and edge cases:**
  1. A marquee selects nodes it intersects, not only nodes it fully contains, and a modifier switches to full containment.
  2. With several nodes selected, the inspector shows only properties they share, and a field with mixed values shows a mixed placeholder instead of one node's value.
  3. Editing a shared property writes to every selected node in one transaction, so a failure changes none of them.
  4. Selection survives a pan and a zoom but is cleared by opening another board.
  5. Ctrl or Cmd click toggles a node without moving it, and Alt drag duplicates the selection as it drags, leaving the originals in place.
  6. Right click on empty board opens the board menu; right click on a node opens the node menu. A selection of several nodes keeps the selection when the menu opens.
  7. Selection is never lost because a collaborator edited a different node; remote changes update the board without touching local selection.
- **Data:** selection is client state, not stored. The inspector reads from selected node objects and writes through a batch patch.
- **API and events:** `PATCH /api/canvas/[id]` accepts `{ops: [{node_id, patch}]}` applied atomically; emits one `canvas.nodes.updated` event with the changed ids.
- **UI:** selection outline with resize handles on a single node and a bounding box on several, plus the inspector panel. Empty selection shows board settings instead of an empty panel.
- **Repo placement:** `apps/web/src/components/canvas/Selection.tsx` and `Inspector.tsx` (new), batch patch in `apps/web/src/server/handlers/canvas/route.ts` (extend), tests `apps/web/tests/canvas-selection.test.ts` (new).
- **Dependencies:** KNW-060.
- **Acceptance:**
  - [ ] A marquee selects every intersected node and the modifier switches to containment.
  - [ ] A batch patch that fails on one node writes none of them.
  - [ ] Alt drag duplicates without removing the originals.
  - [ ] A remote edit does not clear local selection.
- **Test plan:** unit test for marquee intersection math; handler test for atomic batch failure; UI test for mixed value placeholders.
- **Sources:** `../research/excalidraw-inventory-01.md` (selection and marquee behavior; verified at the claim level), `../research/figjam-inventory-04.md` (multi-select inspector; verified at the claim level).
- **Baseline:** [ ] no selection model exists; the canvas has no inspector.
- **Arabic and RTL:** The inspector lays out label and field pairs in the board direction, and numeric fields keep Latin digits for coordinates in both directions so a copied value is unambiguous.

### KNW-068 [ ] Alignment, distribution and snapping

- **Parent / sub-features:** parent KNW-060. Children KNW-068.1 to KNW-068.2.
- **What it does:** While dragging, edges and centers snap to nearby nodes and to the grid, with guide lines. The arrange menu aligns a selection to the left, center, right, top, middle or bottom, and distributes three or more nodes evenly.
- **Rules and edge cases:**
  1. Snapping threshold is 6 screen pixels at any zoom, so the feel is constant regardless of zoom level.
  2. Guides appear for edge alignment, center alignment and equal spacing, and at most six guides show at once to avoid a wall of lines.
  3. Holding the snap bypass key (Alt) disables snapping for the current drag only and never changes the setting.
  4. Align applies to the selection's bounding box and works with two or more nodes; distribute requires three or more and refuses fewer with a message.
  5. Distribute equalizes gaps, not centers, when the user picks "distribute gaps", and both options exist because both are useful on a study board.
  6. Snapping never changes node size, only position.
  7. Grid size is a board setting with values 8, 16 and 32, and "off". A board remembers its grid.
- **Data:** board `grid_size`, node `x`, `y` only. Guides are ephemeral client state.
- **API and events:** position writes go through the batch patch; alignment and distribution are client computations then one patch.
- **UI:** arrange menu in the top bar, guide lines drawn on the overlay layer, grid drawn under nodes with low contrast.
- **Repo placement:** `packages/core/src/canvas/arrange.ts` (new) for pure math, `apps/web/src/components/canvas/Guides.tsx` (new), tests `packages/core/tests/canvas-arrange.test.ts` (new).
- **Dependencies:** KNW-067.
- **Acceptance:**
  - [ ] The snap threshold stays 6 pixels at 25, 100 and 400 percent zoom.
  - [ ] Alt disables snapping for one drag and the setting is unchanged after.
  - [ ] Distribute with two nodes is refused with a message.
  - [ ] Align moves positions and never sizes.
- **Test plan:** unit test for threshold at three zooms; unit test for gap distribution on uneven widths; UI test for the guide cap.
- **Sources:** `../research/excalidraw-inventory-01.md` (snapping and alignment; verified at the claim level), `../research/figjam-inventory-04.md` (align and distribute; verified at the claim level).
- **Baseline:** [ ] no snapping, alignment or grid exists.
- **Arabic and RTL:** Alignment labels read left and right in the board direction, so "align left" in an RTL board aligns to the visual left and the label says so, and the keyboard shortcut hint is not mirrored.

### KNW-069 [ ] Pan, zoom and minimap

- **Parent / sub-features:** parent KNW-060. Children KNW-069.1 to KNW-069.2.
- **What it does:** Space drag or middle mouse drag pans, wheel scrolls, Ctrl wheel zooms at the pointer, and a zoom control sets a level or fits the content. A minimap shows the whole board with a viewport rectangle.
- **Rules and edge cases:**
  1. Zoom range is 10 to 400 percent, and the zoom step is 10 percent per wheel notch with a smooth interpolation that settles in under 120 ms.
  2. Zoom keeps the point under the pointer fixed, so zooming into a card does not lose it.
  3. Fit to content pads by 48 pixels and refuses when the board is empty by leaving the view at 100 percent on the origin.
  4. Pan and zoom are per board and are restored on reopen only when the last view was saved in the last 24 hours, so an old view does not surprise a returning user.
  5. The minimap hides itself below 900 pixels of board width and can be turned off in board settings.
  6. Trackpad pinch zooms without a modifier and two finger scroll pans, and the two gestures never swap.
  7. A very large board keeps text readable by hiding node text below 35 percent zoom and showing solid cards instead.
- **Data:** board `view: {x, y, zoom}` stored with the board, plus a client only timestamp for the restore window.
- **API and events:** view is saved with a debounce of 800 ms through the batch patch and never emits collaboration events, because a view change is private.
- **UI:** zoom control with minus, level, plus and fit, a reset action, and the minimap in the lower corner with a draggable viewport.
- **Repo placement:** `apps/web/src/components/canvas/Viewport.tsx` (new), math in `packages/core/src/canvas/viewport.ts` (new), tests `packages/core/tests/canvas-viewport.test.ts` (new).
- **Dependencies:** KNW-060.
- **Acceptance:**
  - [ ] Zooming with the pointer over a card keeps that card under the pointer.
  - [ ] Fit on an empty board leaves 100 percent at the origin and shows no error.
  - [ ] Node text hides below 35 percent zoom.
  - [ ] A view older than 24 hours is not restored.
- **Test plan:** unit test for pointer anchored zoom math; UI test for the pinch and scroll split; visual check of text hiding at three zoom levels.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (pan and zoom in Canvas; verified), `../research/excalidraw-inventory-01.md` (zoom limits; verified at the claim level).
- **Baseline:** [ ] no pan, zoom or minimap exists.
- **Arabic and RTL:** Zoom and pan have no handedness. The minimap sits in the lower left in LTR boards and the lower right in RTL boards so it does not cover the reading edge.

### KNW-070 [ ] Keyboard operation

- **Parent / sub-features:** parent KNW-060. Children KNW-070.1 to KNW-070.2.
- **What it does:** A board is fully operable from the keyboard: tab moves focus between nodes in reading order, arrows nudge the selection, Shift arrows nudge by ten, Enter edits, Escape leaves editing, and commands exist for add, duplicate, delete, connect, group and zoom.
- **Rules and edge cases:**
  1. Tab order follows a spatial reading order: top to bottom by row band, then left to right within a band, and the order is recomputed when nodes move but stays stable while focus is inside a node.
  2. Nudge moves by 1 pixel, Shift nudge by 10, and Ctrl or Cmd nudge by the grid size when a grid is on.
  3. Connect mode is keyboard operable: press C, choose a source with Tab, press Enter, choose a target, press Enter, and Escape cancels at any step.
  4. Every pointer only action has a command palette entry, so no tool is unreachable without a mouse.
  5. Focus is never lost when a node is deleted: focus moves to the next node in reading order or to the board container.
  6. Shortcuts never fire while a text node is in edit mode, except Escape.
  7. The shortcut map is editable through the workspace shortcut settings and conflicts are reported, not silently overridden.
- **Data:** no new data. Shortcut bindings live in the existing shortcut override store (`apps/web/src/lib/shortcut-overrides.ts`).
- **API and events:** none beyond the board patch.
- **UI:** a visible focus ring on the focused node, a status line announcing the focused node title and position for screen readers, and a shortcuts help sheet.
- **Repo placement:** `apps/web/src/components/canvas/Keyboard.tsx` (new), reading order in `packages/core/src/canvas/reading-order.ts` (new), tests `packages/core/tests/canvas-reading-order.test.ts` (new).
- **Dependencies:** KNW-067, PGS-034.
- **Acceptance:**
  - [ ] Every tool is reachable from the keyboard.
  - [ ] Deleting the focused node moves focus to the next node, never to the document body.
  - [ ] Shortcuts are inert inside a text node except Escape.
  - [ ] Reading order recomputes after a move and does not jump during editing.
- **Test plan:** keyboard only Playwright script that builds a five node board, connects two nodes, groups three and exports; unit test for reading order on a scattered set.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (Canvas keyboard behavior is not documented there, so this entry is our design, `unverified`), `../research/excalidraw-inventory-01.md` (keyboard nudge; verified at the claim level).
- **Baseline:** [ ] the canvas has no keyboard operation.
- **Arabic and RTL:** Arrow key mapping follows the visual direction, so Right arrow moves a node to the visual right in both board directions, and the reading order for Tab starts at the visual top right in an RTL board.

### KNW-071 [ ] Undo and redo on boards

- **Parent / sub-features:** parent KNW-060. Children KNW-071.1 to KNW-071.2.
- **What it does:** Every board edit is undoable with Ctrl or Cmd Z and redoable with Shift Ctrl Z, including moves, resizes, text edits, color changes, edge changes, group changes and deletes.
- **Rules and edge cases:**
  1. A drag is one undo step from pointer down to pointer up, not one step per frame.
  2. Text editing inside a node coalesces keystrokes into one step per pause of 800 ms or per structural change, so undo does not walk back letter by letter.
  3. Undo history is per board and per session, capped at 200 steps, and is cleared on reload. Persisting history is a later feature, and the UI never promises undo after a reload.
  4. A remote collaborator's change is not in the local undo stack and undo never reverts someone else's edit.
  5. Undo of a delete restores the node with its id, position, size and its edges, in one step.
  6. Undo across a save boundary still works in the same session, because the stack holds patches, not file snapshots.
  7. Redo is cleared by any new edit, and the UI disables the button rather than showing a dead control.
- **Data:** the stack holds inverse patches in client memory; the server keeps no undo history.
- **API and events:** undo and redo issue ordinary batch patches, so the server and collaborators see normal edits and never a special "undo" event.
- **UI:** undo and redo buttons in the top bar with disabled states, and a toast naming the undone action ("undid move").
- **Repo placement:** `apps/web/src/components/canvas/undo.ts` (new), tests `apps/web/tests/canvas-undo.test.ts` (new).
- **Dependencies:** KNW-067.
- **Acceptance:**
  - [ ] One drag is one undo step.
  - [ ] Undo of a delete restores node and edges together.
  - [ ] Undo never reverts a remote edit.
  - [ ] Redo clears on a new edit and the button is disabled.
- **Test plan:** unit test for patch inversion on each op type; UI test for drag coalescing; two client test that undo does not touch the other client's edit.
- **Sources:** design decision for this spec; neither research file documents undo granularity, so this is `unverified` as a competitor claim and is specified as our own rule.
- **Baseline:** [ ] no undo exists on the canvas.
- **Arabic and RTL:** Undo and redo icons are direction neutral. The toast text follows the interface direction, and an Arabic action name is used when the interface language is Arabic.

### KNW-072 [ ] Board outline and search

- **Parent / sub-features:** parent KNW-060. Children KNW-072.1 to KNW-072.2.
- **What it does:** An outline panel lists groups and page cards in spatial order with their labels and titles, so a large board is navigable as a list. Search highlights matching nodes and steps through them.
- **Rules and edge cases:**
  1. The outline groups by top level frame, then lists nodes inside each frame in reading order, and ungrouped nodes come last under "Ungrouped".
  2. Clicking an outline row centers the node at 100 percent zoom and selects it.
  3. Search matches node text, page titles, edge labels and group labels, and each hit is a row in the search panel with its containing frame.
  4. A search with no hits shows "No nodes match" and keeps the query, and the board does not move.
  5. Search is local to the board and never queries the workspace index, because a board search that returns other pages is confusing.
  6. The outline updates live as nodes move, with a debounce of 300 ms, so dragging does not thrash the list.
  7. Collapsed groups show in the outline with a member count and expand on click without changing the board's collapsed state.
- **Data:** derived from nodes; no new storage.
- **API and events:** none.
- **UI:** right side panel with two tabs, Outline and Search, with a keyboard shortcut to focus the search field.
- **Repo placement:** `apps/web/src/components/canvas/OutlinePanel.tsx` (new), ordering shared with `packages/core/src/canvas/reading-order.ts`, tests `apps/web/tests/canvas-outline.test.ts` (new).
- **Dependencies:** KNW-070.
- **Acceptance:**
  - [ ] The outline order matches the spatial reading order used for Tab.
  - [ ] Clicking a row centers and selects the node.
  - [ ] Search stays inside the board.
  - [ ] The outline debounces during drags.
- **Test plan:** unit test for outline ordering with nested frames; UI test for search stepping; performance check on a 300 node board.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (Canvas has no outline panel, so this is our design and `unverified` as a competitor claim), `../research/miro-inventory-03.md` (frames list navigation; verified at the claim level).
- **Baseline:** [ ] no outline or board search exists.
- **Arabic and RTL:** Outline rows render titles in their own direction inside a panel that follows the interface direction. Search matches Arabic text with the same normalization used by workspace search (KNW-040), including letter variant folding.

### KNW-073 [ ] Presentation mode

- **Parent / sub-features:** parent KNW-060. Children KNW-073.1 to KNW-073.2.
- **What it does:** Presentation mode turns a board into a sequence of frames shown one at a time, full screen, with next and previous. Any frame can be a slide, and the order is the spatial order or an explicit order the user sets.
- **Rules and edge cases:**
  1. Entering presentation mode asks which frames to include when the board has more than one frame, and remembers the choice per board.
  2. Slides fit the frame to the viewport with padding and never crop a node; a frame whose content is larger than the viewport is scaled down to 40 percent minimum and then scrolls rather than shrinking further.
  3. Arrow keys, space and page up and down move between slides; Escape exits and restores the exact previous view.
  4. Animations are off by default and, when on, are a simple 200 ms fade. Reduced motion settings force them off.
  5. A presentation never shows editing affordances, comments or the inspector.
  6. Presenting a board with zero frames presents the whole board as one slide, and a board with zero nodes shows a "nothing to present" message.
  7. The presenter view shows the next slide and a timer, and it is optional.
- **Data:** board `presentation: {frame_ids[], order: 'spatial' | 'explicit', animations: boolean, timer: boolean}`.
- **API and events:** none beyond the board patch.
- **UI:** full screen surface with slide counter, previous and next controls that fade after two seconds, and an exit control.
- **Repo placement:** `apps/web/src/components/canvas/Present.tsx` (new), tests `apps/web/tests/canvas-present.test.ts` (new).
- **Dependencies:** KNW-065.
- **Acceptance:**
  - [ ] Exiting restores the exact prior view.
  - [ ] A frame larger than the viewport scrolls after the 40 percent floor.
  - [ ] Reduced motion forces animations off.
  - [ ] A board with no nodes shows the message and does not enter a blank full screen.
- **Test plan:** UI test for enter and exit view restoration; visual check of a wide frame; manual check with reduced motion on.
- **Sources:** `../research/figjam-inventory-04.md` (presentation of frames; verified at the claim level), `../research/miro-inventory-03.md` (presentation mode; verified at the claim level).
- **Baseline:** [ ] no presentation mode exists.
- **Arabic and RTL:** Slide navigation arrows follow the interface direction, so the next arrow points left in an RTL presentation. Frame content keeps each node's own direction.

### KNW-074 [ ] Board export

- **Parent / sub-features:** parent KNW-060. Children KNW-074.1 to KNW-074.2.
- **What it does:** A board exports as a PNG image, an SVG, a PDF, and as the open canvas JSON file. The user picks a scope: the whole board or the current selection, and the background can be transparent.
- **Rules and edge cases:**
  1. PNG export renders at 1x, 2x or 3x with a maximum of 16 million pixels, and a request over the cap is refused with the computed size in the message.
  2. SVG export embeds fonts as outlines when the font is not a system font, so the file looks the same elsewhere, and it embeds images as data URIs up to a total of 8 MB.
  3. PDF export paginates the board across pages with 10 percent overlap and a frame label per page, because a single page of a huge board is unreadable.
  4. JSON export is the open format from KNW-020 and keeps unknown fields that came from an import.
  5. Export never includes denied page card titles and never includes node data outside the selected scope.
  6. Export runs off the main thread with a progress state, and cancelling leaves no partial file in downloads.
  7. File names are derived from the board title, sanitized for the file system, with a timestamp suffix on collision.
- **Data:** no new storage; export options are per call and remembered per board as defaults.
- **API and events:** `POST /api/canvas/[id]/export` with `{format, scope, scale, background}` returns a job id, and the client downloads when ready.
- **UI:** export dialog with format, scope, scale and background, a progress bar, and a cancel action. Errors state the reason (too large, render failed).
- **Repo placement:** renderer `apps/web/src/server/handlers/canvas/export/route.ts` (new), pure layout for PDF in `packages/core/src/canvas/export-layout.ts` (new), tests `packages/core/tests/canvas-export-layout.test.ts` (new).
- **Dependencies:** KNW-020, KNW-062.
- **Acceptance:**
  - [ ] An export over 16 million pixels is refused with the size stated.
  - [ ] SVG output keeps layout with a non system font.
  - [ ] PDF pages overlap by 10 percent and carry frame labels.
  - [ ] A denied page card exports no title.
- **Test plan:** unit test for pagination math and pixel cap; golden file comparison for SVG on a fixture board; UI test for cancel leaving no file.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (the open format for export; verified), `../research/excalidraw-inventory-01.md` (image export options; verified at the claim level).
- **Baseline:** [ ] no export exists.
- **Arabic and RTL:** Exported text keeps its own direction and the SVG includes direction attributes, so an Arabic board exported to SVG still renders right to left in a browser. PDF page labels follow the interface language at export time.

### KNW-075 [ ] Board templates

- **Parent / sub-features:** parent KNW-060. Children KNW-075.1 to KNW-075.2.
- **What it does:** A new board can start blank or from a template: a blank frame grid, a lesson plan board, a concept map skeleton, an exam review board, and a course map. A template is a board with placeholder nodes.
- **Rules and edge cases:**
  1. Using a template copies the board independently, so editing the copy never touches the template.
  2. Placeholder text is selected on first open so typing replaces it, and placeholder nodes are marked so a "fill remaining placeholders" check can warn before export.
  3. Built in templates are versioned; an updated built in template never changes an existing board made from an older version.
  4. A user can save any board as a personal template, and the save dialog asks whether to include the current content or strip it to structure only.
  5. Template boards carry no page card references, because a copied card pointing at the author's page would be a broken reference for the receiver.
  6. A template with more than 200 nodes is refused with a message.
- **Data:** `canvas_templates(id, title, category, nodes, edges, version, built_in)`. Migration 061.
- **API and events:** `GET /api/canvas/templates`, `POST /api/canvas/from-template` with `{template_id, title}`.
- **UI:** a gallery in the new board flow with category chips, a preview thumbnail, and a "use template" action.
- **Repo placement:** gallery `apps/web/src/components/canvas/TemplateGallery.tsx` (new), seeds in `packages/db/src/seeds/canvas-templates.ts` (new), tests `apps/web/tests/canvas-templates.test.ts` (new).
- **Dependencies:** KNW-060, PGS-006.
- **Acceptance:**
  - [ ] Editing a board created from a template never changes the template.
  - [ ] Placeholder nodes are flagged before export.
  - [ ] A template over 200 nodes is refused.
  - [ ] A copied template contains no page card references.
- **Test plan:** unit test for template copy isolation; UI test for placeholder selection on open; check that built in template version changes do not alter existing boards.
- **Sources:** `../research/obsidian-inventory-13-templates.md` (template behavior, cross referenced only), `../research/figjam-inventory-04.md` (template gallery; verified at the claim level).
- **Baseline:** [ ] no board templates exist.
- **Arabic and RTL:** Template gallery cards show the title in its own direction. Built in template names are localized, and Arabic templates ship with RTL board direction preset.

### KNW-076 [ ] Board limits and performance

- **Parent / sub-features:** parent KNW-060. Children KNW-076.1 to KNW-076.2.
- **What it does:** Boards stay usable at size. This entry fixes the budgets and the degradation behavior, so a heavy board slows down in a stated way instead of freezing.
- **Rules and edge cases:**
  1. Interaction budget: a drag on a 1,000 node board holds 50 frames per second on the reference laptop profile, and the board may drop text rendering to meet it.
  2. Rendering switches to level of detail: below 50 percent zoom, text and shadows are not drawn; above 2,000 nodes, offscreen nodes are culled from the draw loop.
  3. Saving sends only changed nodes, and a patch over 500 nodes is split into chunks of 500 with a progress state.
  4. A board over 5,000 nodes opens read-only with a message naming the limit and offering export, because editing it would mislead about responsiveness.
  5. Undo history drops the oldest steps when memory passes 40 MB for the board, and the UI does not promise a step count beyond that.
  6. Preview images and thumbnails are generated lazily and cached by board version, so a stale thumbnail is never shown for a changed board.
  7. A board list of 500 boards paginates at 50 with a stable sort by last edited.
- **Data:** no new storage beyond the version field for cache keys.
- **API and events:** chunked patch endpoint documented in the handler; emits one `canvas.updated` per chunk with a sequence number.
- **UI:** a read-only banner at the node limit, a progress bar for large saves, and no spinner on small saves.
- **Repo placement:** renderer loop in `apps/web/src/components/canvas/Viewport.tsx`, budgets asserted in `apps/web/tests/canvas-performance.test.ts` (new).
- **Dependencies:** KNW-069, KNW-060.
- **Acceptance:**
  - [ ] A 1,000 node drag holds the frame budget on the reference profile.
  - [ ] A board over 5,000 nodes opens read-only with the limit stated.
  - [ ] A 500 node patch is split and reports progress.
  - [ ] Thumbnails never show a stale version.
- **Test plan:** performance test with a synthetic 1,000 node board; unit test for patch chunking; manual check of the read-only limit message.
- **Sources:** our design; the research files do not state performance budgets, so all numbers here are `proposal` values to be measured on the reference profile.
- **Baseline:** [ ] no budgets, culling or read-only limit exist.
- **Arabic and RTL:** No direction specific behavior beyond text rendering, which follows each node's direction.

### KNW-077 [ ] Board permissions and sharing

- **Parent / sub-features:** parent KNW-060. Children KNW-077.1 to KNW-077.2.
- **What it does:** A board is a page, so it inherits the page permission model: view, comment, edit and full access. Board specific rules cover what each level may do with nodes, groups and export.
- **Rules and edge cases:**
  1. View only viewers can pan, zoom, search, present and export the visible content, and cannot move, edit or comment.
  2. Commenters can add comments pinned to nodes, and the pin stays attached to the node id through moves.
  3. Editors can add, move and delete nodes but cannot change sharing, delete the board or empty its trash.
  4. A board shared with a group shows the group name in the share chip, and revoking the group revokes access on the next sync with a warning to anyone currently editing.
  5. Export permission is separate: an owner can disable export for view only viewers, and the export dialog then explains why it is unavailable.
  6. A locked board (PGS-009) is read-only for everyone including the owner until unlocked.
  7. Denied access returns the same response for a board that exists and one that does not, so a share link cannot be used to probe ids.
- **Data:** permissions reuse the page permission tables; board adds `export_policy` (`allow | owner_only`) and nothing else.
- **API and events:** every board read and write passes the page permission check; emits `canvas.permission.changed` on sharing changes.
- **UI:** share chip, a permission aware toolbar that hides or disables actions, and a locked banner.
- **Repo placement:** checks in `packages/core/src/permissions` (extend), UI guards in `apps/web/src/components/canvas/Toolbar.tsx` (new), tests `apps/web/tests/canvas-permissions.test.ts` (new).
- **Dependencies:** PGS-020, PGS-021, PGS-009.
- **Acceptance:**
  - [ ] A viewer cannot move a node, and the attempt is refused server side too.
  - [ ] Comment pins follow node moves.
  - [ ] A denied board and a missing board return the same response.
  - [ ] Disabled export explains the policy in the dialog.
- **Test plan:** handler tests per role; property based test for the same response on denied and missing; UI test for the locked banner.
- **Sources:** `../research/notion-inventory-04-sharing.md` (permission levels; dated claims), `../research/obsidian-inventory-02-canvas.md` (no permission model in Canvas, so sharing rules are our design).
- **Baseline:** [ ] boards have no permission checks.
- **Arabic and RTL:** Permission labels and share dialog follow the interface direction. Group names render in their own direction inside the chip.

### KNW-078 [ ] Board offline behavior

- **Parent / sub-features:** parent KNW-060. Children KNW-078.1 to KNW-078.2.
- **What it does:** Boards work offline like every other page: open, edit, and save locally, then sync when the connection returns. The board shows its sync state in one place and never claims a save it did not make.
- **Rules and edge cases:**
  1. An offline save writes to the local database immediately and marks the board "saved locally, waiting to sync", with the count of pending patches.
  2. Coming online syncs pending patches in order, and a conflict on the same node resolves by last writer with a conflict record, never by silent loss.
  3. Opening a board that was never opened on this device while offline shows a clear "not available offline" state with the last known title if any.
  4. Assets added offline are queued with the patch and uploaded before the patch that references them, so a synced board never points at a missing image.
  5. A board edit made while a sync is in flight does not cancel the sync; it queues after it.
  6. The offline indicator is per board and appears in the board top bar, not only in the global app banner.
- **Data:** a local patch queue table `canvas_patch_queue(canvas_id, seq, patch, created_at)` and an asset upload queue. Migration 062.
- **API and events:** the existing sync path (`packages/db/src/sync.ts`) carries patches; emits `canvas.sync.pending` and `canvas.sync.done` for the UI.
- **UI:** top bar state chip with four states: saved, saving, pending, error, plus a details popover listing pending patch counts.
- **Repo placement:** queue in `packages/db/src/sync.ts` (extend), UI chip in `apps/web/src/components/canvas/SyncChip.tsx` (new), tests `apps/web/tests/canvas-offline.test.ts` (new).
- **Dependencies:** PGS-030, PGS-031.
- **Acceptance:**
  - [ ] An offline edit persists across a reload before sync.
  - [ ] Assets upload before the patch that references them.
  - [ ] A never opened board offline shows the not available state.
  - [ ] The board chip never shows saved while patches are pending.
- **Test plan:** offline Playwright run that edits a board, reloads and reconnects; unit test for queue ordering; conflict test with two clients editing one node.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (sync behavior, comparison only), `../research/appflowy-inventory-09-offline-sync.md` (offline behavior; verified at the claim level).
- **Baseline:** [~] the canvas saves through the API with no offline queue and no per board state.
- **Arabic and RTL:** The state chip labels follow the interface direction. Pending counts use the user's numeral system.

### KNW-079 [ ] Board accessibility and RTL

- **Parent / sub-features:** parent KNW-060. Children KNW-079.1 to KNW-079.2.
- **What it does:** The board exposes a complete non visual representation, and every visual rule has a direction counterpart. A screen reader user can read the board structure, select nodes, and perform every action through the outline and the keyboard model.
- **Rules and edge cases:**
  1. The board container has a role of application with an accessible name equal to the board title, and the outline panel is the primary navigation surface for assistive technology.
  2. Each node is announced with its type, title or first line, and its position relative to its group ("in frame Lesson 3, third of five").
  3. Live regions announce selection changes and remote collaborator edits at a polite level, and never announce drag movement frame by frame.
  4. Color alone never conveys meaning: group colors have labels, edge colors have a text style name in the inspector, and a color blind safe palette is the default.
  5. Contrast of node text against node background meets 4.5 to 1 for body text, and the inspector reports a failing custom color before it is applied.
  6. In an RTL board, group labels align right, the outline panel moves to the left side, the minimap moves to the lower right, and the presentation next arrow points left.
  7. Node coordinates remain left origin in both directions, and the inspector explains that coordinates do not flip, so a shared board looks the same to both readers.
  8. Arabic node text keeps its diacritics when rendering at large zoom, and the font stack includes a font with full Arabic coverage before the fallback.
- **Data:** board `direction` (`auto | ltr | rtl`) and `color_blind_safe` boolean.
- **API and events:** none beyond the board patch.
- **UI:** outline panel, live region announcements, contrast warnings, direction toggle in board settings.
- **Repo placement:** a11y helpers in `packages/core/src/a11y` (extend), announcements in `apps/web/src/components/canvas/A11y.tsx` (new), tests `apps/web/tests/canvas-a11y.test.ts` (new).
- **Dependencies:** KNW-070, PGS-012.
- **Acceptance:**
  - [ ] A screen reader can read every node and perform add, connect and delete.
  - [ ] Selection changes are announced once per change.
  - [ ] A low contrast custom color is reported before applying.
  - [ ] RTL board mirrors the four listed chrome positions and keeps coordinates left origin.
- **Test plan:** automated axe pass on the board page; manual screen reader script with three tasks; visual check of an Arabic board in RTL.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility gaps; verified at the claim level), our design for board specific rules.
- **Baseline:** [ ] the canvas has no accessibility affordances beyond native focus.
- **Arabic and RTL:** This entry is the direction authority for boards: text direction per node with a board override, mirrored chrome, left origin coordinates, Arabic numeral choice per user setting, and a font stack with Arabic coverage.
