# 05.11 Board interop, files and history

How a board leaves and enters the app, where its bytes live, and how it survives a conflict. KNW-020 owns the JSON Canvas format support, KNW-060 the board document and identity, KNW-074 the board export, KNW-075 board templates and KNW-078 board offline behavior. This file specifies import, interop with other tools, storage, versioning, conflicts and search.

Research: `../research/obsidian-inventory-02-canvas.md` (JSON Canvas format and canvas files on disk), `../research/excalidraw-inventory-01.md` (scene file format and library), `../research/tldraw-inventory-02.md` (document store and snapshot format), `../research/obsidian-inventory-15-importer.md` (import surfaces). Behavior sources only; no vendor format is adopted as a requirement beyond the open JSON Canvas specification.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `canvases` in `packages/db/src/schema.ts` (line 1323) stores `title`, `scope` (`free`, `course`, `idea`), `scopeId`, `items` JSON, `edges` JSON and `updatedAt`. Items and edges are untyped JSON arrays.
- `apps/web/app/canvas/page.tsx` renders boards and `apps/web/src/server/handlers/canvas/route.ts` serves them.
- There is no file level import, no interop with another tool's format, no board history, no asset table for board images and no board search.

### KNW-220 [ ] Importing a JSON Canvas file

- **Parent / sub-features:** parent KNW-020. Children KNW-220.1 parse and validate, KNW-220.2 node mapping, KNW-220.3 partial and failed import.
- **What it does:** A `.canvas` file can be imported as a new board. Nodes, edges, groups, positions, sizes and colours map to our node model, and anything the format allows that we do not support is reported rather than dropped.
- **Rules and edge cases:**
  1. The file is parsed against the JSON Canvas specification, and a file that fails validation is refused with the failing path and the expected type, and nothing is created.
  2. Node types map one to one where we have an equivalent (text, file, link, group) and a node type we do not support is imported as a text node carrying its raw label, with a note in the report.
  3. Positions and sizes are copied exactly, and a node outside the visible range is kept and the board opens zoomed to fit rather than clipping it.
  4. Edges keep their endpoints, sides, labels, colours and arrow ends, and an edge pointing at a missing node is dropped with a report row.
  5. A file node that points at a local path we cannot resolve becomes a placeholder node with the path as its label, and the report lists it as unresolved.
  6. Colours are mapped from the format's named colours to our tokens, and a hex colour is kept as a custom value with a note that it is not a token.
  7. An import over 2,000 nodes asks for confirmation with the count and the estimated time, and can be cancelled with a resume note.
  8. The import creates a new board and never merges into an existing one, so a re-import produces a second board and the report says so.
- **Data:** reuse `canvases`; add `canvas_imports(id, canvas_id, source_kind, node_count, edge_count, report JSON, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvas/import` with the file; emits `canvas.imported` with node and edge counts.
- **UI:** an import action with a file picker, a validation error naming the path, a report with unresolved rows, and a confirmation over 2,000 nodes.
- **Repo placement:** `packages/core/src/canvas/json-canvas.ts` (new), handler `apps/web/src/server/handlers/canvas/import/route.ts` (new), tests `packages/core/tests/canvas-import.test.ts` (new).
- **Dependencies:** KNW-020, KNW-060, KNW-061.
- **Acceptance:**
  - [ ] An invalid file is refused with the failing path and nothing is created.
  - [ ] An unsupported node type imports as text with its raw label and a report row.
  - [ ] An edge with a missing endpoint is dropped with a report row.
  - [ ] A re-import creates a second board and says so.
- **Test plan:** fixture files for valid, invalid, unsupported node, missing endpoint and a 2,001 node board; colour mapping test; position fidelity test.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (JSON Canvas format, fetched 2026-11-29); the format is an open specification.
- **Baseline:** [~] `canvases.items` and `canvases.edges` hold untyped JSON; there is no import path.
- **Arabic and RTL:** Text node content keeps its own direction, node boxes do not resize on import, and the report follows the interface direction.

### KNW-221 [ ] Exporting a board as JSON Canvas

- **Parent / sub-features:** parent KNW-020. Children KNW-221.1 export mapping, KNW-221.2 fidelity report, KNW-221.3 round trip.
- **What it does:** A board exports to a `.canvas` file that another tool can open, and a round trip through import and export returns the same nodes, edges, positions and labels.
- **Rules and edge cases:**
  1. Every node exports with its type, position, size, colour and text, and a node we cannot express exactly (a live page card with dynamic content) exports its title as text with a note in the fidelity report.
  2. Edge endpoints reference exported node ids, and the ids are stable across two exports of an unchanged board so a diff of two exports is readable.
  3. An exported file keeps the board title in the file name, sanitized for the file system, and the title is also stored in the file's own metadata when the format allows.
  4. The fidelity report lists every node and edge that lost information, with the reason, and it is shown before the download rather than after.
  5. The round trip test imports an exported file and compares the parsed graph to the original, with the known losses listed in the test so a new loss fails it.
  6. Export never writes an absolute local path; a file node exports a relative reference and the report says the file itself is not included.
  7. An export over 2,000 nodes streams the file and shows progress, and a cancelled export leaves no partial file.
- **Data:** none new.
- **API and events:** `GET /api/canvas/[id]/export?format=json-canvas`; emits `canvas.exported` with the node and edge counts and the loss count.
- **UI:** an export action, a fidelity report before download, a progress state for a large board, and a file name from the title.
- **Repo placement:** `packages/core/src/canvas/json-canvas.ts` (new), handler `apps/web/src/server/handlers/canvas/[id]/export/route.ts` (new), tests `packages/core/tests/canvas-export.test.ts` (new).
- **Dependencies:** KNW-220, KNW-074, KNW-060.
- **Acceptance:**
  - [ ] Node ids are stable across two exports of an unchanged board.
  - [ ] The fidelity report is shown before the download.
  - [ ] The round trip test lists known losses explicitly.
  - [ ] A cancelled large export leaves no partial file.
- **Test plan:** round trip on three fixture boards; id stability test; fidelity report content test; cancelled stream.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (format only); our fidelity report.
- **Baseline:** [ ] no export exists beyond the generic board export in KNW-074.
- **Arabic and RTL:** Exported text keeps its own direction and no direction marks are added. The fidelity report follows the interface direction, and the file name uses the board title with Arabic characters kept.

### KNW-222 [ ] Interop with another board tool's scene file

- **Parent / sub-features:** parent KNW-220. Children KNW-222.1 scene import, KNW-222.2 what maps, KNW-222.3 unsupported features.
- **What it does:** A scene file from a widely used open board tool can be imported as a board, with shapes, text, arrows and frames mapped, and with the features we do not have named in the report instead of being silently flattened.
- **Rules and edge cases:**
  1. Import reads the scene's element list and maps rectangles, ellipses, diamonds, arrows, text, lines and frames to our node and edge types.
  2. A bound arrow (one attached to two shapes) becomes an edge attached to those two nodes, so the attachment survives the import.
  3. Rotation, opacity and stroke styles that we do not model are applied as a note on the node rather than dropped without a trace.
  4. An embedded image in the scene is extracted to an asset and referenced by the imported node, and an image we cannot decode becomes a placeholder with its file name.
  5. A scene with multiple pages or frames imports each frame as a group node, and the report lists the group names.
  6. Library items and custom fonts are not imported, and the report says so with the count of elements affected.
  7. The import never overwrites an existing board and never writes to the source file.
- **Data:** reuse `canvas_imports` from KNW-220 with `source_kind = 'scene'`.
- **API and events:** `POST /api/canvas/import?format=scene`; emits `canvas.imported` with the mapped and unsupported counts.
- **UI:** a format choice at import, a report with mapped, unsupported and extracted image counts, and a placeholder for an undecodable image.
- **Repo placement:** `packages/core/src/canvas/scene-import.ts` (new), handler reuse of `apps/web/src/server/handlers/canvas/import/route.ts` (new), tests `packages/core/tests/scene-import.test.ts` (new).
- **Dependencies:** KNW-220, KNW-064, KNW-066.
- **Acceptance:**
  - [ ] A bound arrow becomes an edge attached to both nodes.
  - [ ] An unsupported style becomes a note on the node, not a silent drop.
  - [ ] An embedded image becomes an asset or a named placeholder.
  - [ ] The import never overwrites an existing board.
- **Test plan:** scene fixtures with each element type; bound arrow test; undecodable image test; frame group test.
- **Sources:** `../research/excalidraw-inventory-01.md` (scene format, behavior only); the mapping table is ours.
- **Arabic and RTL:** Imported text keeps its own direction and its node box keeps the imported width, so a right to left scene does not reflow.

### KNW-223 [ ] Importing SVG, PNG and a pasted image into a board

- **Parent / sub-features:** parent KNW-220. Children KNW-223.1 image import, KNW-223.2 SVG handling, KNW-223.3 paste and drop.
- **What it does:** An image file or a pasted image becomes a node on the board, sized to its aspect ratio, and an SVG is imported either as an image or converted into shapes when the user asks.
- **Rules and edge cases:**
  1. An imported image keeps its pixel dimensions as its initial node size and is capped to the visible board area, with the original size kept in the node's data.
  2. An SVG is imported as an image by default, and the "convert to shapes" option is offered with a warning that the result is editable but approximate.
  3. A converted SVG groups its shapes into one group node, and a conversion that produces more than 500 shapes is refused with the count.
  4. A pasted image from the clipboard becomes a node at the pointer position, and a dropped file becomes a node at the drop point, both with a selection afterwards.
  5. An animated image imports as a static first frame with a play control on the node, and the node states that it is animated.
  6. A file over the asset limit is refused before upload with the limit and the size, and the board is unchanged.
  7. A pasted image that is larger than the decode limit is downscaled with a note on the node, and the note is visible in the inspector.
- **Data:** `canvas_assets(canvas_id, asset_id, node_id)` reusing the asset table from PGS-183. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvas/[id]/assets`; emits `canvas.asset.added`.
- **UI:** an import action, a drop zone, a paste handler, a convert to shapes option with a warning, and an inspector note for a downscaled image.
- **Repo placement:** `packages/core/src/canvas/image-import.ts` (new), handler `apps/web/src/server/handlers/canvas/[id]/assets/route.ts` (new), tests `packages/core/tests/canvas-image-import.test.ts` (new).
- **Dependencies:** KNW-220, KNW-064, PGS-183.
- **Acceptance:**
  - [ ] An image keeps its aspect ratio and caps its node size to the board area.
  - [ ] An SVG converts only on request and a conversion over 500 shapes is refused.
  - [ ] An animated image shows a static frame with a play control.
  - [ ] A file over the limit is refused before upload.
- **Test plan:** aspect ratio test at three sizes; SVG conversion test; shape cap test; paste and drop tests; oversized file test.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` for image nodes only; our conversion rules.
- **Arabic and RTL:** Images do not mirror. A node created at a pointer position keeps that position in both directions, and the inspector note follows the interface language.

### KNW-224 [ ] Board files, naming and where bytes live

- **Parent / sub-features:** parent KNW-060. Children KNW-224.1 storage model, KNW-224.2 naming and folder, KNW-224.3 board and page relationship.
- **What it does:** A board is a document with a name, an optional folder and an optional owning page, and its images are assets with reference counts. The rules state what happens when the page is deleted, when the board is renamed and when a board is duplicated.
- **Rules and edge cases:**
  1. A board stores its nodes and edges as JSON in `canvases`, and its images as asset references, so a board row never grows with image bytes.
  2. A board name is required, capped at 120 characters, and a duplicate name in the same folder is allowed with a hint, because two boards may legitimately share a name.
  3. A board can be owned by a page (the page embeds it) and can also stand alone; the owning page is stored on the board and the page stores the board id, so either side can be opened from the other.
  4. Deleting an owning page leaves the board alive with a "page removed" property and a note in the board menu, because a board can hold work that outlives the page.
  5. Deleting a board leaves the embedding page with a removed board block that offers to create a new one.
  6. Duplicating a board copies nodes and edges and shares the image assets by reference, so a duplicate does not double the storage.
  7. A board moved to another folder keeps its id and every link to it, and a link in a page points at the id, never at the name.
- **Data:** `canvases.folder_id`, `canvases.owner_page_id`, `canvases.name`; reuse the asset table. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/canvas/[id]` with `{name, folderId, ownerPageId}`; emits `canvas.updated`.
- **UI:** a board header with the name and folder, an owning page link, a page removed note, and a duplicate action that states assets are shared.
- **Repo placement:** `packages/core/src/canvas/document.ts` (new), handler `apps/web/src/server/handlers/canvas/[id]/route.ts` (new), tests `packages/core/tests/canvas-document.test.ts` (new).
- **Dependencies:** KNW-060, KNW-124, PGS-189.
- **Acceptance:**
  - [ ] A board row never holds image bytes.
  - [ ] Deleting the owning page keeps the board with a page removed note.
  - [ ] Duplicating a board shares assets and does not double storage.
  - [ ] A link to a board points at its id.
- **Test plan:** storage size test; page delete test; duplicate ref count test; rename and link test.
- **Sources:** `../research/tldraw-inventory-02.md` for document store surfaces only; our ownership rule.
- **Arabic and RTL:** Board names render in their own direction, the header follows the interface direction, and the name cap counts grapheme clusters.

### KNW-225 [ ] Board history and version restore

- **Parent / sub-features:** parent KNW-060. Children KNW-225.1 snapshots, KNW-225.2 restore, KNW-225.3 history retention.
- **What it does:** A board keeps snapshots of its document, a person can browse them and restore one, and the restore is itself a new version so a mistaken restore is recoverable.
- **Rules and edge cases:**
  1. A snapshot is taken on every save that changes more than a stated amount (a node added or removed, or an edge changed), and no more often than once per minute, so a drag does not produce a hundred versions.
  2. Each snapshot stores the document plus a label (node and edge counts) and the actor, and a snapshot is never edited after it is written.
  3. Restoring a snapshot writes a new snapshot with the restored content and a note naming the source version, so history only moves forward.
  4. History is kept for 90 days or the last 50 snapshots, whichever is larger, and the board menu states both limits.
  5. A restore shows a preview of the version with its counts and time before it applies, and the preview is read only.
  6. A restore by someone who is not the author is allowed when they can edit the board, and the history entry names them.
  7. A board history entry never includes a deleted image asset, so restoring an old version shows a placeholder where the image was removed for good.
- **Data:** `canvas_versions(id, canvas_id, document JSON, node_count, edge_count, actor, created_at, note)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/canvas/[id]/versions`, `POST /api/canvas/[id]/versions/[versionId]/restore`; emits `canvas.version.restored`.
- **UI:** a history panel with versions and counts, a read only preview, a restore action, and the retention limits stated.
- **Repo placement:** `packages/core/src/canvas/versions.ts` (new), handler `apps/web/src/server/handlers/canvas/[id]/versions/route.ts` (new), tests `packages/core/tests/canvas-versions.test.ts` (new).
- **Dependencies:** KNW-060, PGS-033, PGS-189.
- **Acceptance:**
  - [ ] A drag produces at most one snapshot per minute.
  - [ ] A restore writes a new snapshot and never rewrites history.
  - [ ] The retention limits are stated in the board menu.
  - [ ] A restored version shows a placeholder for a purged asset.
- **Test plan:** snapshot throttling test; restore chain test; retention with a clock; purged asset test.
- **Sources:** our design; `../research/tldraw-inventory-02.md` for snapshot surfaces only.
- **Baseline:** [~] `canvases.updatedAt` exists; there is no version table and no history.
- **Arabic and RTL:** Version labels follow the interface language, times follow the interface calendar setting, and counts use the interface numerals.

### KNW-226 [ ] Links between boards and pages

- **Parent / sub-features:** parent KNW-060. Children KNW-226.1 board to page, KNW-226.2 page to board, KNW-226.3 backlinks.
- **What it does:** A board card can point at a page, and a page can link to or embed a board. Both directions are stored as links, so the backlinks panel of a page lists the boards that reference it.
- **Rules and edge cases:**
  1. A page card node stores the page id, and the page's backlinks panel lists the board as a source with the board name and the node position.
  2. A page that embeds a board stores the board id, and the board's own reference list shows the page.
  3. A link from a board to a page counts in the page's in-degree in the link analytics (KNW-160), and the report labels the source kind as a board.
  4. Deleting a page leaves the card with a removed page state and a create new page action, and the card keeps its position and size.
  5. Renaming a page updates the card's displayed title, and a card whose user typed a custom label keeps that label with the title in the tooltip.
  6. A board reference is not a transclusion: the card shows a preview, not the live page content, and the card says so in its menu.
  7. A board embedded in a page and also opened on its own shows the same document, and an edit in one place appears in the other within a second.
- **Data:** reuse `note_links` with a source kind of `canvas`; `canvas_links(canvas_id, page_id, node_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvas/[id]/links`; emits `canvas.link.created`.
- **UI:** a page card with a preview and a menu, a board embed block, a backlink row naming the board, and a removed page state on the card.
- **Repo placement:** `packages/core/src/canvas/links.ts` (new), tests `packages/core/tests/canvas-links.test.ts` (new).
- **Dependencies:** KNW-062, KNW-124, KNW-160.
- **Acceptance:**
  - [ ] A board to page link appears in the page's backlinks with the board name.
  - [ ] The analytics report labels a board source as a board.
  - [ ] A card keeps its custom label after a rename and shows the title in the tooltip.
  - [ ] An edit appears in the embed and the standalone board within one second.
- **Test plan:** backlink test; analytics source kind test; rename with custom label test; embed and standalone sync test.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (canvas to note links, behavior only); our reference rule.
- **Arabic and RTL:** The card keeps its position and size in both directions, the preview title keeps its own direction, and the backlink row isolates the board name.

### KNW-227 [ ] Board asset limits and cleanup

- **Parent / sub-features:** parent KNW-224. Children KNW-227.1 limits, KNW-227.2 orphan cleanup, KNW-227.3 per board accounting.
- **What it does:** Images on a board count against the workspace asset budget, are deduplicated, and are cleaned up when no node references them, with a per board size shown in the board menu.
- **Rules and edge cases:**
  1. The per image limit is the workspace asset limit (PGS-189), and the per board total is shown in the board menu with the largest three images named.
  2. An image is deduplicated by sha256 within the workspace, so pasting the same screenshot twice stores it once and each node keeps its own reference.
  3. Removing a node that references an image decrements its reference count, and the asset becomes orphaned only at zero and is removed after 30 days.
  4. A board version snapshot keeps a reference to the assets in that version for the retention window, so restoring an old version still shows its images inside the window.
  5. A board duplicated from a template shares the template's images by reference and never copies bytes.
  6. A cleanup run reports the freed bytes per board, and the board menu shows the freed amount for its own images.
  7. A failed image upload leaves no asset row and no node, and the error states whether the size, the type or the network was the cause.
- **Data:** reuse the asset table from PGS-183 with a board reference; `canvas_assets` from KNW-223. New migration, number assigned at implementation.
- **API and events:** reuse `POST /api/assets/cleanup`; emits `asset.cleaned` with the board breakdown.
- **UI:** a board size row in the board menu with the largest images, a cleanup action, and a freed bytes report.
- **Repo placement:** `packages/core/src/canvas/assets.ts` (new), tests `packages/core/tests/canvas-assets.test.ts` (new).
- **Dependencies:** KNW-223, PGS-189, KNW-225.
- **Acceptance:**
  - [ ] The same image pasted twice is stored once with two references.
  - [ ] An asset referenced by a version snapshot inside the window is not removed.
  - [ ] A duplicated template board shares images by reference.
  - [ ] A failed upload leaves no node and no asset row.
- **Test plan:** dedup test; snapshot reference test with a clock; template duplicate test; failed upload test.
- **Sources:** our design; limits come from the workspace asset limit and are proposals.
- **Baseline:** [ ] no board asset accounting exists.
- **Arabic and RTL:** Sizes use the interface numerals and units, image file names render in their own direction, and the board menu follows the interface direction.

### KNW-228 [ ] Board conflicts and merge

- **Parent / sub-features:** parent KNW-078. Children KNW-228.1 conflict detection, KNW-228.2 merge rules, KNW-228.3 conflict resolution.
- **What it does:** Two people editing one board produce a conflict that the app can merge at node level, and a conflict it cannot merge is shown as two versions with the differences named, never as a silent last writer.
- **Rules and edge cases:**
  1. Node and edge changes are merged per item by id, so one person moving a node and another adding a different node merge without a conflict.
  2. A conflict is raised only when the same property of the same item changed on both sides (position, size, text, colour), and the conflict names the property.
  3. A merge never reorders the edge list, so an unchanged edge does not appear as a change in the next sync.
  4. A conflict on a deleted node (one side deleted, the other edited) keeps the node and marks it as restored from a conflict, because losing text is worse than a stale node.
  5. The conflict view shows both versions side by side with the differing items highlighted and offers keep mine, keep theirs, or keep both as two nodes.
  6. A board with an unresolved conflict shows a conflict badge in the board menu and in the page embed, and the board remains readable.
  7. Resolution is one action per conflict and one undo step for the whole resolution.
- **Data:** `canvas_conflicts(id, canvas_id, item_id, property, base, mine, theirs, resolved_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/canvas/[id]/conflicts`, `POST /api/canvas/[id]/conflicts/resolve`; emits `canvas.conflict.raised`, `canvas.conflict.resolved`.
- **UI:** a conflict badge, a side by side view with highlighted items, three resolution choices, and one undo step.
- **Repo placement:** `packages/core/src/canvas/merge.ts` (new), handler `apps/web/src/server/handlers/canvas/[id]/conflicts/route.ts` (new), tests `packages/core/tests/canvas-merge.test.ts` (new).
- **Dependencies:** KNW-078, PGS-031, KNW-225.
- **Acceptance:**
  - [ ] Different items changed on both sides merge without a conflict.
  - [ ] A conflict names the property that differs.
  - [ ] A delete against an edit keeps the node and marks it.
  - [ ] Resolution is one undo step.
- **Test plan:** merge test matrix with 6 combinations; property conflict test; delete against edit; undo test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for conflict visibility only.
- **Baseline:** [~] `canvases.updatedAt` exists; there is no conflict model.
- **Arabic and RTL:** The side by side view follows the interface direction, text differences keep their own direction, and the conflict count uses the interface numerals.

### KNW-229 [ ] Board content in search

- **Parent / sub-features:** parent KNW-060. Children KNW-229.1 what is indexed, KNW-229.2 result display, KNW-229.3 privacy.
- **What it does:** Text on a board is searchable: node text, sticky note text, edge labels and the board name. A result opens the board at the node and marks it.
- **Rules and edge cases:**
  1. The index covers the board name, every text node, every sticky note and every edge label, and it does not index image bytes or OCR text unless OCR is enabled for the board.
  2. A result row shows the board name, the node text as the snippet and the node's group or cluster when it has one.
  3. Opening a result zooms to the node, selects it and marks it for 2 seconds, and the board is not re-laid out to do it.
  4. A node on a board the viewer cannot read is never indexed for that viewer, and a shared board indexes only the readable part.
  5. Board text is indexed with the same Arabic normalization as pages, so a search without diacritics finds a node with them.
  6. A board over 5,000 nodes indexes its text in the background and the search result states that board indexing is in progress when it is.
  7. Deleting a node removes its text from the index within one index cycle, and a result never opens a node that no longer exists.
- **Data:** reuse the search index; add `canvas_text_index(canvas_id, node_id, text, fts)`. New migration, number assigned at implementation.
- **API and events:** reuse `GET /api/search` with kind `canvas`; emits `canvas.indexed`.
- **UI:** board rows in search results with a node snippet, a zoom and mark on open, and an indexing in progress line.
- **Repo placement:** `packages/core/src/canvas/index.ts` (new), tests `packages/core/tests/canvas-index.test.ts` (new).
- **Dependencies:** KNW-060, PGS-040, PGS-202.
- **Acceptance:**
  - [ ] Node text, sticky text and edge labels are all indexed.
  - [ ] A result zooms to the node and marks it without re-laying out the board.
  - [ ] Arabic normalization matches across diacritics.
  - [ ] A deleted node's text leaves the index within one cycle.
- **Test plan:** index coverage test; open and mark test; Arabic test; delete test.
- **Sources:** `../research/obsidian-inventory-08-search.md` for search surfaces only.
- **Baseline:** [~] `search.ts` includes `canvas` as a kind with a LIKE match on the title; node text is not indexed.
- **Arabic and RTL:** Node text keeps its own direction in a snippet, the board opens at the node in both directions, and the snippet is cut at a grapheme boundary.

### KNW-230 [ ] Board interop accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children KNW-230.1 import and export dialogs, KNW-230.2 history and conflicts, KNW-230.3 direction.
- **What it does:** The interop surfaces are operable and readable: import and export dialogs, the fidelity report, the history panel, the conflict view and the search result open are all keyboard reachable and announced.
- **Rules and edge cases:**
  1. The import dialog names the accepted formats and the size expectation in text, and its file input is a labelled button with the accepted types in its description.
  2. The fidelity report is a table with a caption and a row per loss, and it is read in the dialog before the download action, not after.
  3. The history panel is a list of versions with counts and times, each with a preview action, and the preview is a labelled region with a close action.
  4. The conflict view is two labelled regions with the differing items in a list between them, and the three resolution choices are radio buttons with descriptions.
  5. A restore or a resolution is announced once with what changed, and focus returns to the panel that started it.
  6. Board text, node labels and file names keep their own direction inside dialogs that follow the interface direction, and an exported file never gains direction marks.
  7. Counts, sizes and times use the interface numerals, and a percentage of lost information uses a Latin decimal separator.
  8. At 200 percent zoom the conflict view stacks the two versions vertically and keeps the resolution choices visible.
- **Data:** none.
- **API and events:** none.
- **UI:** labelled dialogs, a report table with a caption, a history list with preview regions, a conflict view with radio choices, and a reflow rule.
- **Repo placement:** `apps/web/src/components/canvas/` (new components), tests `apps/web/tests/canvas-interop-a11y.test.ts` (new).
- **Dependencies:** KNW-220 to KNW-229, PGS-012.
- **Acceptance:**
  - [ ] The fidelity report is read before the download action.
  - [ ] The conflict choices are radio buttons with descriptions.
  - [ ] A restore or resolution is announced once and focus returns.
  - [ ] At 200 percent zoom the conflict view stacks vertically.
- **Test plan:** keyboard script for import, export, history and conflict; axe run; screen reader announcement check; zoom check.
- **Sources:** our design; `../research/obsidian-inventory-02-canvas.md` for surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; none of these surfaces exist.
- **Arabic and RTL:** This entry is the direction contract for the file: own-direction board text inside interface-direction dialogs, and interface numerals for counts and sizes.
