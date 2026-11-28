# Obsidian research - Area 3: Canvas (spatial boards)

> Corrections apply: see `obsidian-inventory-02b-corrections.md`, which replaces the passages it names. Where the two disagree, the corrections file wins. Geometry-only group membership stays an inference.

Docs-only research for the Learning Hub feature spec. Sources fetched 2026-11-29 (Africa/Cairo): the Canvas help page and the JSON Canvas 1.0 specification. No source code is reproduced and no Learning Hub status is claimed.

Provenance tags: [V] stated by the cited page or spec; [D] dated or version-bound; [I] inferred proposal; [U] not stated.
Checkboxes are proposed acceptance tests, not executed results. The data-model section is quoted structure from the open spec, not Obsidian's private schema.

## Sources

- https://help.obsidian.md/Plugins/Canvas
- https://jsoncanvas.org/spec/1.0/

---

## 1. Canvas as a file-backed board

### 1.1 One canvas equals one file

- **Behavior/UX** [V]: A canvas is a file in the vault with the `.canvas` extension, saved in the open JSON Canvas format. The board is not a view over existing notes; it is its own artifact that references them.
- **Testable detail** [V]: Because it is a normal file, it appears in the file explorer, can be opened from the command palette and can be embedded in a note like any other file.
- **Data model hint (proposal)** [I]: treat the canvas as a document whose content is a node/edge graph, with references to vault files resolved at render time rather than copied.
- **Proposed tests (not run)**:
  - [ ] A new canvas creates exactly one `.canvas` file at the chosen location and opens it.
  - [ ] Moving or renaming the `.canvas` file keeps its internal references working.
  - [ ] A canvas with no nodes still opens without error.

### 1.2 Creation entry points

- **Behavior/UX** [V]: Command palette "Canvas: Create new canvas" creates the file in the same folder as the active file. In the file explorer, right-click a folder and choose "New canvas" to create it there.
- **Testable detail** [V]: The command's placement is relative to the active file, not to a default folder, which differs from how new notes are placed.
- **Data model hint (proposal)** [I]: creation should take an explicit parent folder argument, with the command supplying the active file's folder and the explorer supplying the clicked folder.
- **Proposed tests (not run)**:
  - [ ] With a note open in `Projects/`, the command creates `Projects/Untitled.canvas`.
  - [ ] With no file open, the command still creates a canvas and reports where.
  - [ ] The file-explorer path creates the canvas inside the right-clicked folder even if it is collapsed.

### 1.3 Z-order comes from array order

- **Behavior/UX** [V]: Per the spec, nodes are stored in ascending z-index order: the first node renders below all others, the last renders on top. Obsidian also raises a card to the front when it is selected.
- **Testable detail** [V]: Z-order is a property of position in the file's `nodes` array, not a per-node numeric field, so reordering the array is the only way to restack.
- **Data model hint (proposal)** [I]: keep an ordered list and expose "bring to front / send to back" as list operations; if a numeric z field is added, it must be derived on save to stay compatible.
- **Proposed tests (not run)**:
  - [ ] Overlapping cards render in array order after reopening the file.
  - [ ] Selecting a card moves it to the end of the array on save.
  - [ ] A hand-edited file with cards in reverse order renders the last one on top.

---

## 2. Cards (nodes)

### 2.1 Text cards are standalone Markdown

- **Behavior/UX** [V]: A text card holds Markdown, links and code blocks and references no file. It is added from the blank-file icon at the bottom of the canvas or by double-clicking empty canvas space.
- **Testable detail** [V]: Text cards do not appear in Backlinks. To make a text card participate in the link graph, the user must convert it to a file via right-click "Convert to file...", then name it and save.
- **Data model hint (proposal)** [I]: model text cards as `text` nodes with Markdown source, and treat "convert to file" as creating a note plus replacing the node with a `file` node that points at it.
- **Proposed tests (not run)**:
  - [ ] Markdown in a text card renders with headings, lists, code fences and working internal links.
  - [ ] A text card never appears in any note's backlinks panel.
  - [ ] Converting a text card creates a note with the same content and leaves the card showing that note.
  - [ ] Conversion is refused when the target name already exists, without losing card content.

### 2.2 Note cards with narrowed views

- **Behavior/UX** [V]: A note from the vault is added as a card from the document icon, the canvas context menu ("Add note from vault"), or by dragging from the file explorer.
- **Testable detail** [V]: Right-click a card and choose "Narrow to heading..." or "Narrow to block..." to show only that part of the note in the card.
- **Data model hint (proposal)** [I]: a file node's `subpath` (spec: optional, always starts with `#`) is exactly this narrowing; reuse the link resolver's heading and block addressing instead of a second scheme.
- **Proposed tests (not run)**:
  - [ ] Narrowing to a heading shows only that section and updates when the section is edited.
  - [ ] Narrowing to a block shows that block only.
  - [ ] Deleting the target heading leaves the card in a clear broken state rather than showing the whole note silently.
  - [ ] A note card opens the underlying note on double-click or an explicit open action.

### 2.3 Media cards

- **Behavior/UX** [V]: Images, audio, PDFs and even unrecognized file types can be added as cards by dragging files in (from Obsidian or other applications) or via "Add media from vault".
- **Testable detail** [V]: Rendering depends on the file type: images display, audio and PDFs render with their players or viewers, unrecognized types fall back to a file card.
- **Data model hint (proposal)** [I]: store the file path only; choose the renderer by extension and MIME type at display time so the same node works for any attachment.
- **Proposed tests (not run)**:
  - [ ] Dragging a PDF from the desktop adds a card and copies the file into the vault (or clearly links it).
  - [ ] A `.zip` dropped on the canvas produces a card that opens the file externally.
  - [ ] A missing media file shows a placeholder with the missing path.

### 2.4 Web page cards

- **Behavior/UX** [V]: "Add web page" takes a URL and embeds the page in a card; a URL dragged from a browser becomes a card too. `Ctrl`/`Cmd`-clicking the card label opens the page in the browser, as does right-click "Open external link".
- **Testable detail** [V]: The card's context menu offers Copy URL, Change URL..., and Reload page.
- **Data model hint (proposal)** [I]: a `link` node stores only the URL (spec), so page state, scroll position and cookies must be considered outside the file format.
- **Proposed tests (not run)**:
  - [ ] A page that refuses embedding still shows its URL and an open-externally action.
  - [ ] Changing the URL keeps the card's position, size and color.
  - [ ] Reload re-fetches the page without recreating the card.

### 2.5 Base cards

- **Behavior/UX** [V]: Dragging a `.base` file onto a canvas creates a card that shows the base. It shows the base's default view until the user picks another with "Pin view...", and "Show default view" restores the default.
- **Testable detail** [V]: The pinned view is stored per card, not per base file, because the same base could be pinned differently on another canvas.
- **Data model hint (proposal)** [I]: a base card is a file node plus a view id field; if the view is deleted, fall back to default and flag it.
- **Proposed tests (not run)**:
  - [ ] Two cards of the same base can show different pinned views.
  - [ ] Deleting a pinned view resets that card to the default view without breaking the card.
  - [ ] Editing the base's rows updates the card.

### 2.6 Folder cards

- **Behavior/UX** [V]: Dragging a folder from the file explorer onto a canvas adds all files in that folder as cards.
- **Testable detail** [V]: The docs describe this as adding the files, not as a live folder-backed card, so later files added to the folder are not implied to appear.
- **Data model hint (proposal)** [I]: expand at drop time and record provenance (source folder) so the user can re-run the import deliberately rather than getting silent live sync.
- **Proposed tests (not run)**:
  - [ ] Dropping a folder with 12 files adds 12 cards and no duplicates for files already present.
  - [ ] Adding a file to the folder afterwards does not change the canvas.
  - [ ] A very large folder prompts before adding hundreds of cards.

### 2.7 Editing, deleting and swapping cards

- **Behavior/UX** [V]: Double-click a text or note card to edit, click outside or press `Escape` to stop. "Edit" is also in the right-click menu and in the selection toolbar. Remove via right-click Remove, `Backspace`/`Delete`, or the trash control in the selection toolbar.
- **Testable detail** [V]: "Swap file" replaces a note or media card with another card of the same type, keeping the card's placement.
- **Data model hint (proposal)** [I]: editing a note card edits the underlying note; editing a text card edits the node's own text. The UI should make the difference visible (for example a file badge on note cards).
- **Proposed tests (not run)**:
  - [ ] Editing a note card writes to the note file and is visible from the note.
  - [ ] Pressing Escape commits the edit rather than discarding it (or the discard is confirmed).
  - [ ] Swap file keeps position, size and color and refuses a mismatched type.
  - [ ] Deleting a card never deletes the referenced file.

---

## 3. Selection, movement and arrangement

### 3.1 Selection model

- **Behavior/UX** [V]: Select one card by clicking, several by dragging a selection box, and add or remove cards with `Shift`-click. `Ctrl`/`Cmd`+`A` selects all cards.
- **Testable detail** [V]: Scrolling the content inside a card requires selecting the card first, so selection gates interaction with embedded content.
- **Data model hint (proposal)** [I]: a selection is a set of node ids; the first click selects and a second interaction (scroll, double-click) goes to the card's own content.
- **Proposed tests (not run)**:
  - [ ] Shift-click on an already selected card removes it from the selection.
  - [ ] Marquee selection only takes cards fully or partially inside the box, consistently.
  - [ ] Keyboard selection (arrow keys) moves through cards in spatial order.

### 3.2 Moving cards

- **Behavior/UX** [V]: Drag a selected card to move it; hold `Alt`/`Option` to duplicate the selection; hold `Shift` to constrain movement to one direction; hold `Space` while moving to disable snapping. Selecting a card moves it to the front.
- **Testable detail** [V]: Multi-card moves preserve relative positions, and duplicate leaves the original in place.
- **Data model hint (proposal)** [I]: move as a transaction over the selection with a single delta, so undo restores all cards together.
- **Proposed tests (not run)**:
  - [ ] Alt-drag creates a full duplicate set and one undo removes it.
  - [ ] Shift-drag changes only x or only y.
  - [ ] Space-drag lets a card land at a non-grid position.
  - [ ] Undo after a multi-card move restores every card's position.

### 3.3 Resizing

- **Behavior/UX** [V]: Drag any edge to resize; `Space` disables snapping during resize; `Shift` keeps the aspect ratio.
- **Testable detail** [V]: Resizing applies per card; the docs do not describe multi-card resize other than the justify actions.
- **Data model hint (proposal)** [I]: store width and height as integers (spec), with a minimum size that still shows the card header.
- **Proposed tests (not run)**:
  - [ ] Shift-resize preserves the original ratio within a pixel.
  - [ ] A card cannot be resized below the minimum readable size.
  - [ ] Resizing a note card does not change the note.

### 3.4 Alignment and distribution

- **Behavior/UX** [V]: With two or more cards selected, the selection toolbar's "Align" offers align left/center/right (vertical line) and top/middle/bottom (horizontal line), arrange in row/column/grid, distribute horizontal/vertical spacing, and justify horizontally/vertically.
- **Testable detail** [V]: "Justify" resizes every selected card to the full width or height of the selection, so it changes size, not just position.
- **Data model hint (proposal)** [I]: these are pure layout operations on the selection rectangle and should be a single undoable step.
- **Proposed tests (not run)**:
  - [ ] Align left sets all selected cards' x to the leftmost x.
  - [ ] Distribute horizontal spacing produces equal gaps, not equal centers.
  - [ ] Arrange in grid keeps cards in reading order from top-left.
  - [ ] Justify horizontally stretches all cards to the selection width.

---

## 4. Connections (edges)

### 4.1 Creating and removing connections

- **Behavior/UX** [V]: Hover a card edge until a filled circle appears, then drag it to another card to create a directed line. Dropping the line in empty space offers to create a new card there.
- **Testable detail** [V]: Remove a connection by dragging one of the two circles that appear on the line away without connecting, by right-clicking the line and choosing Remove, or by selecting the line and pressing `Backspace`/`Delete`.
- **Data model hint (proposal)** [I]: an edge stores from/to node ids plus optional side and endpoint shape; deleting a node must cascade its edges.
- **Proposed tests (not run)**:
  - [ ] Dropping a connection on empty canvas offers both "Add card" and "Add note from vault".
  - [ ] Deleting a card removes its edges with one undo restoring both.
  - [ ] A connection cannot be dropped on the same card.

### 4.2 Reconnecting and following

- **Behavior/UX** [V]: Drag one of the line's midpoint circles onto another card to change an endpoint. Right-click near one end and choose "Follow connection" to move the viewport to the card at the other end.
- **Testable detail** [V]: Follow connection is a navigation aid for distant cards; it does not select or edit them.
- **Data model hint (proposal)** [I]: "Follow connection" needs edge hit-testing along the line, with a generous click target near the endpoints.
- **Proposed tests (not run)**:
  - [ ] Reconnecting the from-end updates the stored `fromNode` only.
  - [ ] Follow connection centers the far card at the current zoom.
  - [ ] A self-referencing edge is prevented.

### 4.3 Labels and direction

- **Behavior/UX** [V]: Double-click a line to label it; edit via double-click or right-click "Edit label"; remove via "Remove label" in the selection toolbar.
- **Testable detail** [V]: Direction is set per connection with "Line direction" offering Nondirectional, Unidirectional, or Bidirectional. The default is an arrow at the second card, which matches the spec default of `toEnd: arrow` and `fromEnd: none`.
- **Data model hint (proposal)** [I]: direction is two endpoint flags, not a single enum, so any combination (including arrow at both ends) can be represented.
- **Proposed tests (not run)**:
  - [ ] Nondirectional hides both arrowheads and survives reload.
  - [ ] Bidirectional shows arrows at both ends.
  - [ ] A label renders at the line midpoint and stays readable when the line is short.
  - [ ] Labels do not appear in the note's backlinks or search.

### 4.4 Edge geometry per spec

- **Behavior/UX** [V]: The spec allows `fromSide` and `toSide` of top/right/bottom/left and endpoint shapes `none` or `arrow`, plus an optional color.
- **Testable detail** [V]: Side and endpoint fields are optional; missing `fromEnd` means `none` and missing `toEnd` means `arrow`. A reader must apply those defaults rather than assume both are absent.
- **Data model hint (proposal)** [I]: importers should preserve unknown side values instead of dropping the edge, and exporters should write sides only when pinned.
- **Proposed tests (not run)**:
  - [ ] An edge with no `toEnd` renders an arrow at the target.
  - [ ] An edge with `fromSide: top` leaves the source at the top edge.
  - [ ] Round-tripping a canvas preserves every optional edge field.

---

## 5. Groups

### 5.1 Creating and using groups

- **Behavior/UX** [V]: Create an empty group from the canvas context menu ("Create group"), or wrap a selection by right-clicking a selected card and choosing "Create group". Rename by double-clicking the group's name and pressing `Enter`.
- **Testable detail** [V]: Groups are visual containers: dragging cards into the group's area adds them, and moving the group moves the cards inside it.
- **Data model hint (proposal)** [I]: the spec makes a group a node with x/y/width/height and an optional label, so membership is geometric containment, not a stored child list; re-parenting must be recomputed on every move.
- **Proposed tests (not run)**:
  - [ ] Moving a group moves every card whose center is inside it.
  - [ ] A card dragged half into a group is either in or out deterministically.
  - [ ] Resizing a group changes membership accordingly.
  - [ ] Nested groups behave predictably (inner group moves with outer).

### 5.2 Group backgrounds

- **Behavior/UX** [V]: Select a group and use "Set background" to pick an image from the vault; "Edit background" offers Replace background, Remove background, Cover, Keep aspect ratio, and Repeat.
- **Testable detail** [V]: The three style modes match the spec's `backgroundStyle` values `cover`, `ratio`, and `repeat`.
- **Data model hint (proposal)** [I]: store the vault path, not image bytes, so the canvas stays small and the image stays deduplicated.
- **Proposed tests (not run)**:
  - [ ] Repeat tiles the image across the group.
  - [ ] Removing the background leaves the group and its cards intact.
  - [ ] A missing background image degrades to a solid group with a warning.

---

## 6. Navigation

### 6.1 Panning

- **Behavior/UX** [V]: `Space`+drag, middle-mouse drag, mouse-wheel scroll for vertical panning, `Shift`+scroll for horizontal.
- **Testable detail** [V]: Wheel scrolling pans rather than zooms, which is the opposite of many map tools; zoom needs `Space` or `Ctrl`/`Cmd` with the wheel.
- **Data model hint (proposal)** [I]: store viewport as center point plus zoom; never persist absolute scroll offsets that break on different screen sizes.
- **Proposed tests (not run)**:
  - [ ] Plain wheel scroll pans vertically and never zooms.
  - [ ] Shift+wheel pans horizontally.
  - [ ] Middle-drag pans without changing selection.

### 6.2 Zooming and framing

- **Behavior/UX** [V]: `Space`/`Ctrl`/`Cmd`+wheel zooms; zoom in/out and reset controls sit in the upper right; "Zoom to fit" (`Shift+1`) shows everything and "Zoom to selection" (`Shift+2`) frames the selection.
- **Testable detail** [V]: Zoom to fit and zoom to selection are keyboard-reachable, and reset returns to the default zoom level.
- **Data model hint (proposal)** [I]: zoom-to-fit computes a bounding box over all nodes with padding; an empty canvas must not divide by zero.
- **Proposed tests (not run)**:
  - [ ] Shift+1 frames every card including groups.
  - [ ] Shift+2 frames only the selection.
  - [ ] Reset zoom returns to the same level it started at.
  - [ ] Zoom to fit on an empty canvas leaves the view unchanged.

### 6.3 Jumping to groups

- **Behavior/UX** [V]: Command palette "Canvas: Jump to group" lists the canvas's groups; picking one centers the viewport on it.
- **Testable detail** [V]: The list is built from group labels, so unnamed groups need a fallback name in the list.
- **Data model hint (proposal)** [I]: this is the canvas equivalent of an outline; a group list with zoom-to-group is a cheap way to navigate very large boards.
- **Proposed tests (not run)**:
  - [ ] The list shows every group, with a generated name for unlabeled ones.
  - [ ] Selecting a group centers it at a readable zoom.
  - [ ] A canvas with no groups reports that instead of an empty dialog.

---

## 7. Canvas settings, export, undo

### 7.1 Per-canvas settings

- **Behavior/UX** [V]: Canvas settings has three toggles: Snap to grid, Snap to objects (snap to nearby cards while moving and resizing), and Read-only (prevents changes).
- **Testable detail** [V]: Read-only is a canvas-level guard, not a vault permission; it blocks edits in the UI but is not described as a security control.
- **Data model hint (proposal)** [I]: if read-only must survive sharing, store it in the file (or a sidecar) rather than in local UI state, and state clearly that it is advisory.
- **Proposed tests (not run)**:
  - [ ] Snap to grid aligns a dropped card to the grid within half a cell.
  - [ ] Read-only blocks move, resize, edit and delete but still allows pan and zoom.
  - [ ] Settings persist per canvas after reopening.

### 7.2 PNG export

- **Behavior/UX** [V]: On desktop only, "Canvas: Export as image" writes a PNG. Options: Viewport (Full canvas or Viewport only), Zoom (higher zoom gives a larger, sharper image, with estimated size shown), Show logo (on by default), Privacy mode (hides all text, off by default). The default filename is the canvas name plus `.png`.
- **Testable detail** [V]: Exporting an empty canvas is refused. Mobile has no export.
- **Data model hint (proposal)** [I]: privacy mode is a render-time text suppression, so it must also hide text inside web page cards and file cards, not only text cards.
- **Proposed tests (not run)**:
  - [ ] Full-canvas export includes cards outside the current viewport.
  - [ ] Privacy mode produces an image with no readable text and no logo unless enabled.
  - [ ] Export of an empty canvas shows a clear refusal.
  - [ ] On mobile the action is absent or explains it is desktop-only.

### 7.3 Undo and redo

- **Behavior/UX** [V]: Undo and redo are available from the canvas controls and by keyboard (`Ctrl+Z`; `Ctrl+Y` or `Ctrl+Shift+Z` on Windows/Linux, `Cmd` variants on macOS).
- **Testable detail** [V]: Undo is canvas-scoped in the sense that canvas edits are its unit; the docs do not say whether undo spans canvas and note edits in one stack.
- **Data model hint (proposal)** [I]: every canvas mutation (move, resize, connect, label, group, import) should be one undo entry, coalescing drags.
- **Proposed tests (not run)**:
  - [ ] One undo reverses a whole drag, not each pixel of movement.
  - [ ] Undo after adding a folder of cards removes all of them at once.
  - [ ] Undo history survives switching tabs within the session.

### 7.4 Discoverability of shortcuts

- **Behavior/UX** [V]: On desktop, "Canvas help" lists shortcuts for panning, zooming, selecting and moving cards. The product page advertises 72 canvas tips as videos, viewable on desktop only.
- **Testable detail** [V]: Shortcut discovery is in-product, not only in docs, which matters because canvas has many modifier-based gestures.
- **Data model hint (proposal)** [I]: generate the help list from the real keymap so it cannot drift from behavior.
- **Proposed tests (not run)**:
  - [ ] Every shortcut listed in Canvas help actually performs its action.
  - [ ] The help panel opens without changing canvas state.

---

## 8. Canvas on mobile

### 8.1 Touch model

- **Behavior/UX** [V]: Opening a canvas on phone or tablet shows three hints: drag to pan, pinch to zoom, touch and hold to add/move/select.
- **Testable detail** [V]: The touch menu (long-press empty area) offers Add card, Add note from vault, Add media from vault, Add web page, Create group, and the three settings toggles.
- **Data model hint (proposal)** [I]: the same node/edge model serves touch and pointer input; only the gesture layer differs, so gestures should be a separate layer from canvas commands.
- **Proposed tests (not run)**:
  - [ ] Long-press on empty canvas opens the add menu.
  - [ ] Pinch zoom and two-finger pan do not conflict with card dragging.
  - [ ] Selecting a card shows the toolbar (remove, color, zoom to selection, edit).

### 8.2 Touch editing and connections

- **Behavior/UX** [V]: Tap to select, long-press and drag to move, drag card sides to resize, double-tap or the edit control to edit. The card menu adds Convert to file and Duplicate. Lines get a menu with Edit label, Follow connection and Remove; drag an edge circle to another card to connect, and letting go in empty space offers Add card / Add note from vault.
- **Testable detail** [V]: Disconnecting on touch works by tapping the line and choosing Remove, or by dragging the arrow end back to its own card.
- **Data model hint (proposal)** [I]: long-press needs a distinct delay threshold from drag-start, otherwise moving a card becomes impossible on touch.
- **Proposed tests (not run)**:
  - [ ] Long-press then drag moves a card without opening the card menu.
  - [ ] Dragging the arrow end back to the source card removes the connection.
  - [ ] Duplicate from the card menu offsets the copy so it is visible.
  - [ ] Mobile exposes the same settings toggles as desktop.

---

## 9. File format (JSON Canvas 1.0) - source-verified structure

- **Top level** [V]: `nodes` (optional array) and `edges` (optional array).
- **Generic node** [V]: `id` (required string), `type` (required: `text` | `file` | `link` | `group`), `x`, `y`, `width`, `height` (required integers, pixels), `color` (optional).
- **Text node** [V]: `text` (required string, plain text with Markdown).
- **File node** [V]: `file` (required string path), `subpath` (optional string, always starts with `#`, points to a heading or block).
- **Link node** [V]: `url` (required string).
- **Group node** [V]: `label` (optional), `background` (optional path), `backgroundStyle` (optional: `cover` | `ratio` | `repeat`).
- **Edge** [V]: `id`, `fromNode`, `toNode` (required), `fromSide`/`toSide` (`top` | `right` | `bottom` | `left`), `fromEnd`/`toEnd` (`none` | `arrow`, defaults none at start and arrow at end), `color`, `label`.
- **Color** [V]: hex string, or preset `"1"` red, `"2"` orange, `"3"` yellow, `"4"` green, `"5"` cyan, `"6"` purple. Preset values are deliberately unspecified so apps can theme them.
- **Implications (proposal)** [I]: because presets are unspecified, a Learning Hub implementation should map presets to its own palette and store hex when a user picks a custom color; because nodes are an array with no explicit z field, insertion order must be preserved on every save.

## 10. Unknowns and open questions

- [U] Whether Obsidian writes any fields beyond JSON Canvas 1.0 (for example pinned base views) or keeps them in a sidecar; the help page does not say.
- [U] Whether web page cards cache content offline, and how they behave with no network.
- [U] Maximum practical node count, and whether rendering is virtualized for very large canvases.
- [U] Whether canvas edits participate in the same undo stack as note edits.
- [U] Whether a group's membership is stored anywhere or only computed geometrically (the spec implies geometric).
- [U] How canvas files behave under sync conflicts (left to the sync chunk).
- [U] Whether text-card Markdown links count as backlinks from the canvas file itself.

## Overlap and correction notes for assembly

- Linking: canvas file nodes reuse heading and block addressing; the link chunk owns that syntax. Canvas embed fidelity (shapes only, no card text) is described in the link chunk and not repeated here.
- Graph: a canvas is not a graph view; the graph chunk owns link-derived graphs. Do not merge canvas edges into the graph's edge model without deciding whether canvas edges are knowledge links.
- Plugins: Canvas is a core plugin that can be disabled; enabling and disabling behavior belongs to the plugins chunk.
- Sync: `.canvas` is a synced file type like any other; conflict behavior belongs to the sync chunk.
