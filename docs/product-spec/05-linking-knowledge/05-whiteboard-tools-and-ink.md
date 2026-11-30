# 05.05 Whiteboard tools, ink and board export

A whiteboard is a canvas board with drawing tools: pen, highlighter, shapes, sticky notes, connectors, an eraser and a laser pointer. This file specifies those tools and the board level export and presentation details. The board model, nodes, edges, selection, snapping, zoom, undo and the export dialog are 05.02 (KNW-060 to KNW-079); this file does not repeat them.

Research: `../research/excalidraw-inventory-01.md` and `../research/excalidraw-collab-inventory-06.md` (Excalidraw, MIT, fetched 2026-11-29), `../research/tldraw-inventory-02.md`, `../research/figjam-inventory-04.md` and `../research/miro-inventory-03.md`. Behavior sources only, no code copied, and every one of these tools is used as an idea source, not as a dependency.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

`apps/web/src/ui/InkPad.tsx` (262 lines) is an HTML5 canvas handwriting pad used during review: pointer input for touch, mouse and stylus, high-DPI scaling, stroke history undo, six preset colors, pen widths, an eraser and PNG data URL export. Sketch attempts are stored append only in `card_attempt_images`. The canvas board (`apps/web/app/canvas/page.tsx`) has no drawing tools at all, and there is no whiteboard library dependency in the repo.

### KNW-140 [ ] Pen and highlighter

- **Parent / sub-features:** parent KNW-060. Children KNW-140.1 to KNW-140.3.
- **What it does:** A pen draws freehand strokes with a chosen color and width, and a highlighter draws wide translucent strokes that sit under text. Both are board nodes, so they select, move, delete and undo like any other node.
- **Rules and edge cases:**
  1. A stroke is one node with a point list, a color, a width and a tool, so moving a stroke is a single transform and not a rewrite of every point.
  2. Stroke points are simplified on pointer up with a distance threshold of 0.8 pixels at 100 percent zoom, which keeps the shape and cuts storage by roughly half.
  3. A highlighter stroke renders at 35 percent opacity and never fully hides content under it, and it is drawn in a layer below text nodes.
  4. Pen width has five presets plus a free value between 0.5 and 24, and the choice is remembered per board.
  5. Drawing inside a group frame adds the stroke to that group by the same geometric rule as any node (KNW-065).
  6. A stroke drawn while the board is read only is refused with the standard locked notice, not silently dropped.
  7. Every stroke is one undo step from pointer down to pointer up, matching KNW-071 rule 1.
- **Data:** node `{id, type: 'ink', tool: 'pen' | 'highlighter', color, width, points: [{x, y, p?}], bbox}`.
- **API and events:** saved through the board batch patch; emits `canvas.node.updated` with a bbox so collaborators can redraw one region.
- **UI:** a pen and highlighter control in the tool rail with color and width, a cursor that previews the stroke width, and a pressure indicator when a stylus reports pressure.
- **Repo placement:** component `apps/web/src/components/canvas/InkLayer.tsx` (new), geometry in `packages/core/src/canvas/ink.ts` (new), tests `packages/core/tests/canvas-ink.test.ts` (new).
- **Dependencies:** KNW-060, KNW-071.
- **Acceptance:**
  - [ ] A stroke is one node and moves as one object.
  - [ ] Simplification keeps the visual shape within one pixel.
  - [ ] The highlighter never fully hides content.
  - [ ] A read only board refuses a stroke with the locked notice.
- **Test plan:** unit test for simplification error on 20 sample strokes; visual check of highlighter over text; read only refusal test.
- **Sources:** `../research/excalidraw-inventory-01.md` (free draw and stroke behavior, verified at the claim level), repo `apps/web/src/ui/InkPad.tsx` (verified).
- **Baseline:** [~] `InkPad` provides pen strokes with color, width, eraser and PNG export for review attempts; the board has no ink node.
- **Arabic and RTL:** Ink has no text direction. Strokes are stored in board coordinates and do not mirror, so an Arabic annotation keeps the same position for both readers.

### KNW-141 [ ] Shape tools

- **Parent / sub-features:** parent KNW-060. Children KNW-141.1 to KNW-141.2.
- **What it does:** A shape tool draws rectangles, ellipses, diamonds, lines and arrows with a fill, a stroke color and a stroke width, and a shape is a node with geometry that can be edited after creation.
- **Rules and edge cases:**
  1. A shape stores `x, y, width, height, rotation` and never a raster image, so it stays crisp at any zoom and exports as vector.
  2. Holding Shift constrains a rectangle to a square and an ellipse to a circle, and holding Alt draws from the center.
  3. A shape smaller than 4 by 4 pixels on pointer up is discarded, because it is almost always an accidental click drag.
  4. Fill options are none, solid and a hatch pattern, and a hatch uses the stroke color at 30 percent opacity.
  5. Rotation is available in 15 degree steps with a free mode, and a rotated shape's bounding box is recomputed for marquee selection.
  6. A diamond and an ellipse keep their aspect when resized with the ratio lock, and a line has two endpoints rather than a box.
  7. A shape created inside a frame joins the frame by the containment rule, and a line is assigned to the frame that contains its midpoint.
- **Data:** node `{id, type: 'shape', shape: 'rect' | 'ellipse' | 'diamond' | 'line' | 'arrow', x, y, width, height, rotation, fill, stroke, stroke_width, points?}`.
- **API and events:** board batch patch; emits `canvas.node.updated`.
- **UI:** shape picker in the tool rail, a fill and stroke inspector, and rotation handles on selection.
- **Repo placement:** `packages/core/src/canvas/shapes.ts` (new), tests `packages/core/tests/canvas-shapes.test.ts` (new).
- **Dependencies:** KNW-060, KNW-067.
- **Acceptance:**
  - [ ] Shapes stay vector at 400 percent zoom.
  - [ ] Shift and Alt constraints behave as stated.
  - [ ] A shape under 4 by 4 pixels is discarded.
  - [ ] A line belongs to the frame containing its midpoint.
- **Test plan:** unit test for constraint math and bbox with rotation; visual check of hatch fill; discard test.
- **Sources:** `../research/excalidraw-inventory-01.md` (shape tools, verified at the claim level), `../research/figjam-inventory-04.md` (shapes and connectors, verified at the claim level).
- **Baseline:** [ ] no shape tool exists.
- **Arabic and RTL:** Shape geometry does not mirror. Text inside a shape follows its own direction, and the shape picker order follows the interface direction.

### KNW-142 [ ] Sticky notes

- **Parent / sub-features:** parent KNW-060. Children KNW-142.1 to KNW-142.2.
- **What it does:** A sticky note is a small text card with a color, sized for a short thought, created by clicking the board or double clicking empty space. Notes auto-size their text and grow to a limit.
- **Rules and edge cases:**
  1. A sticky note is a text node with `sticky: true` and a color from the sticky palette, so it shares editing with KNW-061 and needs no second editor.
  2. The default size is 180 by 180 pixels, and the text grows the height up to 480 pixels, after which the note scrolls internally with a visible scrollbar.
  3. The sticky palette has six colors that all pass the contrast check for body text, and a custom color must pass the same check before it is applied.
  4. Creating a sticky note places it so it does not overlap an existing note by more than 25 percent, searching nearby free space.
  5. Double clicking empty board creates a note in edit mode with the caret placed, so typing starts immediately.
  6. A note dragged onto another note does not merge, and a note dropped inside a frame joins that frame.
  7. Bulk conversion turns each sticky note in a frame into a page, keeping its text and its position (KNW-061 rule 6).
- **Data:** node `{id, type: 'text', sticky: true, color, x, y, width, height}`.
- **API and events:** board batch patch.
- **UI:** a sticky tool with a color choice, a note with a fold corner, and a resize handle at the lower corner only.
- **Repo placement:** `apps/web/src/components/canvas/StickyNote.tsx` (new), placement logic in `packages/core/src/canvas/placement.ts` (new), tests `packages/core/tests/canvas-placement.test.ts` (new).
- **Dependencies:** KNW-061, KNW-065.
- **Acceptance:**
  - [ ] A new note avoids overlapping an existing note by more than 25 percent.
  - [ ] Text growth stops at 480 pixels and the note scrolls.
  - [ ] A custom color failing contrast is refused with the ratio.
  - [ ] Bulk conversion keeps text and position.
- **Test plan:** unit test for placement against 20 occupied boxes; growth test at three text lengths; contrast test.
- **Sources:** `../research/figjam-inventory-04.md` (sticky notes, verified at the claim level), `../research/miro-inventory-03.md` (sticky notes, verified at the claim level).
- **Baseline:** [ ] no sticky note exists.
- **Arabic and RTL:** Note text follows its own direction, the fold corner mirrors to the reading end in RTL, and the sticky palette order follows the interface direction.

### KNW-143 [ ] Freehand to shape recognition

- **Parent / sub-features:** parent KNW-140. Children KNW-143.1 to KNW-143.2.
- **What it does:** A drawn stroke can be recognized as a rectangle, ellipse, triangle, line or arrow, and converted in place. Recognition is opt in per stroke and always reversible.
- **Rules and edge cases:**
  1. Recognition is offered as a suggestion chip after the stroke, never applied automatically, because a sketch is often meant as a sketch.
  2. A closed stroke with four dominant corners becomes a rectangle, and a closed stroke with smooth curvature becomes an ellipse, both within a tolerance of 12 percent of the stroke size.
  3. A stroke that does not match any shape keeps its freehand form and shows no chip.
  4. Converting keeps the stroke color and width as the shape stroke, and the original stroke stays in the undo history so the conversion is reversible.
  5. Recognition runs locally with no network call and completes in under 150 ms for a stroke of 500 points.
  6. A converted shape can be converted back to the original stroke through undo only, not through a second recognition, so the pipeline cannot loop.
  7. Recognition is disabled when the board has more than 2,000 nodes, and the tool states that, so a heavy board stays responsive.
- **Data:** none new; conversion replaces the node type in one patch.
- **API and events:** board batch patch.
- **UI:** a suggestion chip near the stroke with the shape name and a convert action, and a dismiss control.
- **Repo placement:** `packages/core/src/canvas/recognize.ts` (new), tests `packages/core/tests/canvas-recognize.test.ts` (new).
- **Dependencies:** KNW-140, KNW-141.
- **Acceptance:**
  - [ ] Recognition is never applied without the chip being accepted.
  - [ ] A hand drawn rectangle and circle are recognized within the stated tolerance.
  - [ ] Recognition completes in under 150 ms for 500 points.
  - [ ] Above 2,000 nodes the feature is off and stated.
- **Test plan:** fixture set of 30 hand drawn strokes with expected outcomes; timing test; heavy board test.
- **Sources:** `../research/excalidraw-inventory-01.md` (shape recognition, verified at the claim level).
- **Baseline:** [ ] no recognition exists.
- **Arabic and RTL:** Recognition is geometry only and has no direction behavior. The chip text is localized.

### KNW-144 [ ] Connectors that attach to shapes

- **Parent / sub-features:** parent KNW-066. Children KNW-144.1 to KNW-144.2.
- **What it does:** An arrow drawn between two shapes attaches to both, follows them when they move, and routes around them with an elbow when asked. It is the drawing side of the edge model in KNW-066.
- **Rules and edge cases:**
  1. Dropping an arrow endpoint on a shape creates a binding to that shape's nearest side, and the binding survives a resize of either shape.
  2. An arrow with one bound end and one free end is allowed and is drawn to the free point, which is useful for annotations.
  3. Elbow routing picks the shortest path with at most two bends and avoids overlapping the shape by an 8 pixel margin.
  4. Deleting a bound shape deletes its connectors in the same transaction, and undo restores both.
  5. A connector between two shapes already connected by a connector is allowed and offset, matching KNW-066 rule 5.
  6. An arrow drawn inside a frame is assigned to the frame that contains both endpoints, and a frame containing only one endpoint does not claim it.
  7. Labels on connectors are edited inline and never overlap the arrowhead, because the label plate is placed at the midpoint with a fixed inset.
- **Data:** edge `{id, from: {node_id, side, offset}, to: {node_id, side, offset} | point, routing: 'straight' | 'elbow', label?}`.
- **API and events:** board batch patch; emits `canvas.edge.updated`.
- **UI:** arrow tool with endpoint snapping to shape sides, a routing toggle, and an inline label field.
- **Repo placement:** `packages/core/src/canvas/connectors.ts` (new), tests `packages/core/tests/canvas-connectors.test.ts` (new).
- **Dependencies:** KNW-066, KNW-141.
- **Acceptance:**
  - [ ] A binding survives a resize of either shape.
  - [ ] One bound end and one free end is allowed.
  - [ ] Deleting a shape deletes its connectors and undo restores both.
  - [ ] An elbow route keeps the 8 pixel margin.
- **Test plan:** unit test for binding recomputation after resizes; elbow margin test; delete and undo test.
- **Sources:** `../research/excalidraw-inventory-01.md` (arrow binding, verified at the claim level), `../research/figjam-inventory-04.md` (connectors, verified at the claim level).
- **Baseline:** [~] the board has edges with a from and a to id and a label, with no sides, bindings or routing.
- **Arabic and RTL:** Arrow geometry does not mirror. Connector labels follow the board direction and stay centered on the midpoint.

### KNW-145 [ ] Text on shapes and free text

- **Parent / sub-features:** parent KNW-061. Children KNW-145.1 to KNW-145.2.
- **What it does:** Any shape or line can carry text, and free text can be placed anywhere without a container. Text on a shape wraps inside it and moves with it.
- **Rules and edge cases:**
  1. Text on a shape wraps to the shape's inner width minus an 8 pixel inset, and the shape grows vertically when text needs more room unless the user locked the size.
  2. A shape with text and a locked size that overflows shows a small overflow marker and keeps the text scrollable on edit.
  3. Free text has a fixed width set by the user, with a "fit to text" action, and it never reflows on board zoom.
  4. Text alignment is left, center or right per text object, and the default follows the board direction.
  5. A text object created by double clicking a shape inherits the shape's rotation, so the text stays readable on a rotated shape only when the rotation is under 45 degrees, and otherwise the text is drawn upright with a marker.
  6. Font size has five steps from 12 to 48, and a free value between 8 and 96, stored per text object.
  7. Text never uses a rich text toolbar in the first version: bold, italic, code and links are available through the same inline markdown shortcuts as a page.
- **Data:** text props on shape nodes `{text, text_align, font_size, text_locked}` and a `text` node type for free text.
- **API and events:** board batch patch.
- **UI:** inline editing with a caret, a small formatting popover with four actions, and a fit to text action.
- **Repo placement:** `apps/web/src/components/canvas/ShapeText.tsx` (new), wrapping in `packages/core/src/canvas/text-wrap.ts` (new), tests `packages/core/tests/canvas-text-wrap.test.ts` (new).
- **Dependencies:** KNW-141, KNW-061.
- **Acceptance:**
  - [ ] Text wraps inside the shape with the 8 pixel inset.
  - [ ] A locked size that overflows shows the marker and scrolls on edit.
  - [ ] Free text never reflows on zoom.
  - [ ] Text on a shape rotated over 45 degrees is drawn upright with a marker.
- **Test plan:** wrapping unit tests with Arabic and Latin text; rotation threshold test; overflow test.
- **Sources:** `../research/excalidraw-inventory-01.md` (text on shapes, verified at the claim level).
- **Baseline:** [~] canvas cards hold plain text with no wrapping rules, rotation or alignment.
- **Arabic and RTL:** Wrapping measures Arabic text by grapheme clusters so a word is never split inside a letter join, alignment defaults follow the board direction, and mixed text uses the Unicode bidi algorithm.

### KNW-146 [ ] Eraser and lasso

- **Parent / sub-features:** parent KNW-067. Children KNW-146.1 to KNW-146.2.
- **What it does:** The eraser removes strokes and whole objects under the pointer, and the lasso selects a freehand region of the board for moving, deleting or exporting.
- **Rules and edge cases:**
  1. The eraser has two modes: stroke erase, which removes a whole stroke or object it touches, and pixel erase, which splits a stroke into two strokes around the erased segment.
  2. Pixel erase never leaves a stroke with fewer than two points; a stroke erased to a single point is deleted.
  3. The lasso selects every node whose bounds intersect the drawn region, and a modifier switches to full containment, matching KNW-067 rule 1.
  4. A lasso around a frame does not select the frame's members unless the frame is also intersected.
  5. Erasing a shape with text deletes the text with it, and undo restores both in one step.
  6. Both tools work with a stylus and with a mouse, and palm rejection is specified in KNW-152.
  7. The eraser size is a board setting with three sizes, and the cursor previews the radius.
- **Data:** none new; erase produces a patch that deletes or replaces nodes.
- **API and events:** board batch patch.
- **UI:** eraser and lasso in the tool rail, a size control for the eraser, and a selection count after a lasso.
- **Repo placement:** `packages/core/src/canvas/erase.ts` (new), tests `packages/core/tests/canvas-erase.test.ts` (new).
- **Dependencies:** KNW-067, KNW-140.
- **Acceptance:**
  - [ ] Pixel erase splits a stroke and never leaves a one point stroke.
  - [ ] The lasso intersects by default and fully contains with a modifier.
  - [ ] Erasing a shape with text deletes both and undo restores both.
  - [ ] A lasso around a frame does not select its members.
- **Test plan:** unit tests for stroke splitting at three erase positions; lasso geometry test; delete and undo test.
- **Sources:** `../research/excalidraw-inventory-01.md` (eraser and lasso, verified at the claim level), repo `apps/web/src/ui/InkPad.tsx` (eraser exists for the pad).
- **Baseline:** [~] `InkPad` has a single mode eraser for review sketches; the board has neither tool.
- **Arabic and RTL:** Tools are geometry only. The lasso selection count uses the user's numeral system.

### KNW-147 [ ] Layers and z-order

- **Parent / sub-features:** parent KNW-060. Children KNW-147.1 to KNW-147.2.
- **What it does:** Every node has a z-order, with bring to front, send to back, forward and backward actions, and a layers panel that lists nodes in stacking order.
- **Rules and edge cases:**
  1. Z-order is a numeric key per node, and reordering rewrites only the moved node's key using the fractional scheme, so one move is one write.
  2. Highlighter strokes always render below text regardless of z-order, and a notice in the layers panel states this fixed rule.
  3. The layers panel lists nodes grouped by frame, and a node outside every frame appears under "Ungrouped".
  4. Selecting a row in the layers panel selects the node on the board and scrolls it into view.
  5. A locked node (PGS-009 style read only) appears in the list with a lock marker and cannot be reordered by drag.
  6. Reordering a frame reorders its members as a block, keeping their relative order.
  7. Z-order is stored per node and survives copy and paste into another board, normalized so the pasted set keeps its internal order.
- **Data:** `z` number on each node.
- **API and events:** board batch patch.
- **UI:** a layers panel with drag reorder, visibility toggles and the four order actions in the context menu.
- **Repo placement:** `apps/web/src/components/canvas/LayersPanel.tsx` (new), ordering in `packages/core/src/canvas/z-order.ts` (new), tests `packages/core/tests/canvas-z-order.test.ts` (new).
- **Dependencies:** KNW-067, KNW-140.
- **Acceptance:**
  - [ ] One reorder writes one node key.
  - [ ] Highlighter strokes stay below text.
  - [ ] A frame reorder keeps member relative order.
  - [ ] A pasted set keeps its internal order.
- **Test plan:** unit test for fractional key insertion at the ends and in the middle; frame reorder test; paste order test.
- **Sources:** `../research/excalidraw-inventory-01.md` (layer order, verified at the claim level), `../research/figjam-inventory-04.md` (bring to front, verified at the claim level).
- **Baseline:** [ ] no z-order control exists; nodes render in array order.
- **Arabic and RTL:** The layers panel follows the interface direction, and the stacking order is vertical so it does not mirror.

### KNW-148 [ ] Live cursors, laser pointer and follow mode

- **Parent / sub-features:** parent KNW-060. Children KNW-148.1 to KNW-148.2.
- **What it does:** On a shared board, collaborators see each other's cursors, can point with a laser that leaves no trace, and can follow one person's viewport during a walkthrough.
- **Rules and edge cases:**
  1. Cursors are sent at most 20 times per second per user and interpolated between positions, so a fast drag looks smooth without flooding the channel.
  2. A cursor label shows the collaborator's chosen display name and a color from a fixed palette, and the label hides after three seconds of no movement.
  3. The laser trail fades in 1.2 seconds and is never stored, so it cannot be found in the board data or an export.
  4. Follow mode pins the follower's viewport to the leader's and states whose view they are following, with a single action to stop following.
  5. Following never moves the leader's viewport, and a leader cannot tell who is following unless presence shows it, which is stated in the help text.
  6. A collaborator who disconnects has their cursor removed within two seconds, and a stale cursor is never left frozen on the board.
  7. Reduced motion disables cursor interpolation and laser trails, and follow mode jumps instead of gliding.
- **Data:** presence is ephemeral and never persisted.
- **API and events:** the collaboration channel carries `cursor`, `laser` and `follow` messages; no board write is involved.
- **UI:** remote cursors with labels, a laser tool, a follow control in the presence list, and a following banner.
- **Repo placement:** `apps/web/src/components/canvas/Presence.tsx` (new), throttling in `packages/core/src/collab/presence.ts` (new), tests `packages/core/tests/presence.test.ts` (new).
- **Dependencies:** KNW-060, COL-001.
- **Acceptance:**
  - [ ] Cursor messages never exceed 20 per second per user.
  - [ ] The laser leaves nothing in board data or exports.
  - [ ] Stopping follow is one action.
  - [ ] A disconnected cursor is removed within two seconds.
- **Test plan:** throttle test with a simulated fast drag; export inspection for laser data; disconnect test with two clients.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (collaboration and pointers, verified at the claim level), `../research/figjam-inventory-04.md` (cursor chat and follow, verified at the claim level).
- **Baseline:** [ ] no presence or laser exists.
- **Arabic and RTL:** Cursor labels render display names in their own direction, and the following banner follows the interface direction.

### KNW-149 [ ] Board to slide deck

- **Parent / sub-features:** parent KNW-073. Children KNW-149.1 to KNW-149.2.
- **What it does:** A board's frames become slides in a deck: each frame is one slide, in the presentation order, with its content rendered at slide resolution. The result is an editable deck, not a PDF.
- **Rules and edge cases:**
  1. Only frames become slides. Nodes outside every frame are offered as one extra "board overview" slide that the user can decline.
  2. Each slide is rendered at 1920 by 1080 with the frame's content scaled to fit and centered, and a frame with a different aspect ratio is letterboxed rather than cropped.
  3. Text stays editable in the deck where the target format allows it, and shapes and ink become images, with the report stating which parts are images.
  4. A frame with more than 200 nodes renders as one image on its slide with a note, because per element conversion would be unreadable.
  5. Slide order follows the presentation order from KNW-073, including an explicit order when one is set.
  6. The deck is created as a new deck in the learning workspace and never modifies an existing one.
  7. A board with zero frames is refused with a message that names the fix, which is to group content into frames.
- **Data:** link row `board_decks(board_id, deck_id, frame_ids JSON, at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvas/[id]/to-deck`; emits `deck.created`.
- **UI:** a convert dialog with the frame list, the overview slide option, and a report of what became images.
- **Repo placement:** `packages/core/src/canvas/to-deck.ts` (new), tests `packages/core/tests/canvas-to-deck.test.ts` (new).
- **Dependencies:** KNW-073, KNW-065.
- **Acceptance:**
  - [ ] Only frames become slides, and the overview slide is optional.
  - [ ] A mismatched aspect ratio is letterboxed, not cropped.
  - [ ] The report states which parts are images.
  - [ ] A board with zero frames is refused with the fix named.
- **Test plan:** conversion test on a three frame board; aspect ratio test; report accuracy test.
- **Sources:** `../research/figjam-inventory-04.md` (frame to slide behavior, verified at the claim level).
- **Baseline:** [ ] no deck conversion exists.
- **Arabic and RTL:** A frame whose text is Arabic renders right to left on the slide, and the letterboxing is symmetric so direction does not shift the content.

### KNW-150 [ ] Board export presets and print

- **Parent / sub-features:** parent KNW-074. Children KNW-150.1 to KNW-150.2.
- **What it does:** Beyond the formats in KNW-074, a board exports with named presets for common uses (a wide banner, a phone screenshot, a print sheet) and prints across pages with frame labels.
- **Rules and edge cases:**
  1. A preset is a named set of scale, background, margin and crop rules, and the built in presets are visible and copyable.
  2. The print preset paginates at A4 or Letter, chosen by the user's locale default with an override, with 10 mm margins and a frame label per page.
  3. A crop rule of "content bounds" trims empty space with a 24 pixel margin, and "selection" crops to the selection bounds exactly.
  4. A transparent background is allowed for PNG and SVG and refused for PDF with an explanation, because print assumes paper.
  5. The last used preset is remembered per board, and a preset that would exceed the pixel cap is refused with the computed size.
  6. Printing from the browser uses the same pagination as the PDF preset, so a print preview matches the exported file.
  7. A preset name is required and unique per user, with a suggested suffix on collision.
- **Data:** presets in the user settings store; no new table.
- **API and events:** the export endpoint from KNW-074 with a preset parameter.
- **UI:** a preset picker in the export dialog with a preview thumbnail, plus a save as preset action.
- **Repo placement:** `packages/core/src/canvas/presets.ts` (new), tests `packages/core/tests/canvas-presets.test.ts` (new).
- **Dependencies:** KNW-074.
- **Acceptance:**
  - [ ] The print preset paginates with 10 mm margins and frame labels.
  - [ ] A transparent background is refused for PDF with the reason.
  - [ ] Content bounds cropping trims with a 24 pixel margin.
  - [ ] A preset over the pixel cap is refused with the size.
- **Test plan:** golden output per built in preset on one fixture board; pagination test; refusal messages test.
- **Sources:** `../research/excalidraw-inventory-01.md` (export options, verified at the claim level).
- **Baseline:** [ ] the export dialog from KNW-074 has options but no presets or print pagination.
- **Arabic and RTL:** Print page labels follow the interface language at export time, and Arabic content keeps its direction in every preset.

### KNW-151 [ ] Import drawings from SVG and image

- **Parent / sub-features:** parent KNW-060. Children KNW-151.1 to KNW-151.2.
- **What it does:** An SVG file imports as editable shapes where the elements map cleanly, and as one image node where they do not. A raster image imports as an image node with its intrinsic size.
- **Rules and edge cases:**
  1. SVG elements that map to shapes are rect, circle, ellipse, line, polyline, polygon, path and text; anything else falls back to an image node with a notice naming the element.
  2. Scripts, external references and embedded foreign objects are stripped before import, and the import report states what was removed.
  3. An SVG over 2 MB or over 2,000 elements is imported as one image node with the size stated, because converting it would freeze the board.
  4. Text in an SVG keeps its font size and alignment but uses the board's font, and the report says fonts were replaced.
  5. A raster image keeps its intrinsic pixel size at 100 percent zoom, and a very large image over 8 MB is refused per KNW-064 rule 2.
  6. Imported nodes are placed at the viewport center, offset so a multi node import does not stack on one point.
  7. The import is one undo step for the whole file.
- **Data:** none new.
- **API and events:** `POST /api/canvas/[id]/import-svg`.
- **UI:** a drop target on the board and an import report panel.
- **Repo placement:** `packages/core/src/canvas/import-svg.ts` (new), tests `packages/core/tests/canvas-import-svg.test.ts` (new).
- **Dependencies:** KNW-141, KNW-064.
- **Acceptance:**
  - [ ] Unmappable elements fall back to an image node with the element named.
  - [ ] Scripts and external references are stripped and reported.
  - [ ] An SVG over 2,000 elements imports as one image with the size stated.
  - [ ] A whole file import is one undo step.
- **Test plan:** fixture SVGs including one with a script and one with 3,000 elements; undo test; font replacement report test.
- **Sources:** `../research/excalidraw-inventory-01.md` (SVG import, verified at the claim level).
- **Baseline:** [ ] no drawing import exists.
- **Arabic and RTL:** SVG text with Arabic content keeps its characters, and the board font replacement uses a font with Arabic coverage so the text does not turn into boxes.

### KNW-152 [ ] Stylus, pressure and palm rejection

- **Parent / sub-features:** parent KNW-140. Children KNW-152.1 to KNW-152.2.
- **What it does:** Drawing with a stylus uses pressure for width and supports palm rejection, so a hand resting on the screen does not draw. A device without a stylus falls back to mouse and touch with a stated behavior.
- **Rules and edge cases:**
  1. Pressure maps to width between 40 and 160 percent of the chosen width, and a device reporting no pressure draws at a constant width.
  2. Tilt is used only when the platform reports it, and a stylus with tilt widens the stroke up to 200 percent at maximum tilt, with a setting to turn tilt off.
  3. Palm rejection ignores pointer events whose `pointerType` is `touch` while a pen is active within the last two seconds, and the board states when rejection is active.
  4. Touch drawing is off by default on the board, so one finger pans and two fingers zoom, and a setting allows one finger drawing for devices without a stylus.
  5. A rejected touch that lands on a node still selects the node, because rejection applies to drawing only and never to selection.
  6. A stroke interrupted by a lost pointer capture (a palm, a system gesture) ends cleanly and does not leave a line to the last point.
  7. The pen latency budget is 16 ms from pointer move to painted point on the reference tablet profile, and a slower device drops points rather than lagging behind the pen.
- **Data:** `p` (pressure) and `t` (tilt) per point, both optional.
- **API and events:** none beyond the board patch.
- **UI:** a pen settings panel with pressure, tilt and touch drawing toggles, and a live latency indicator in the debug view.
- **Repo placement:** `apps/web/src/components/canvas/PointerInput.ts` (new), tests `apps/web/tests/canvas-pointer.test.ts` (new).
- **Dependencies:** KNW-140.
- **Acceptance:**
  - [ ] A device without pressure draws at constant width.
  - [ ] Palm rejection ignores touch while a pen is active and still allows selection.
  - [ ] A lost pointer capture ends the stroke cleanly.
  - [ ] Touch drawing is off by default and one finger pans.
- **Test plan:** pointer event tests with synthetic pen and touch sequences; capture loss test; latency measurement on the reference profile.
- **Sources:** `../research/excalidraw-inventory-01.md` (stylus and pressure, verified at the claim level), repo `apps/web/src/ui/InkPad.tsx` (pointer input for stylus, verified).
- **Baseline:** [~] `InkPad` accepts stylus pointer input with no pressure, tilt or palm rejection.
- **Arabic and RTL:** No direction behavior. The settings labels are localized.

### KNW-153 [ ] Whiteboard accessibility and RTL

- **Parent / sub-features:** parent KNW-079. Children KNW-153.1 to KNW-153.2.
- **What it does:** The drawing tools are usable without a pointer for the operations that can be expressed as data, and the board states clearly which operations require drawing.
- **Rules and edge cases:**
  1. Every shape and sticky note can be created, moved, resized, labeled and deleted from the keyboard and from the outline panel, with no drawing required.
  2. Freehand ink and the lasso are pointer only, and the tool rail states that in their accessible descriptions rather than hiding the limitation.
  3. A shape's accessible name is its text when it has text, and its shape kind plus position when it does not ("rectangle, second of three in frame Lesson 3").
  4. Sticky note colors have text names, and the color choice is announced, so color is not the only carrier.
  5. In RTL the tool rail, the layers panel and the export dialog mirror, while drawing coordinates do not.
  6. Arabic text inside shapes wraps by grapheme cluster and uses the Arabic font stack, and a shape sized for Latin text may need a manual resize, which the overflow marker makes visible.
  7. Reduced motion removes the laser trail and cursor interpolation and settles the board without animation.
- **Data:** none.
- **API and events:** none.
- **UI:** keyboard reachable tools, accessible names per shape, stated pointer only limits, mirrored panels.
- **Repo placement:** `apps/web/src/components/canvas/ToolRail.tsx` (new), tests `apps/web/tests/canvas-tools-a11y.test.ts` (new).
- **Dependencies:** KNW-079, KNW-141, KNW-142.
- **Acceptance:**
  - [ ] A shape can be created and edited with the keyboard alone.
  - [ ] Pointer only tools state that limitation in their description.
  - [ ] A shape's accessible name includes its text or its kind and position.
  - [ ] RTL mirrors the three panels and not the coordinates.
- **Test plan:** keyboard only script that builds a three shape board; axe pass on the tool rail; RTL visual check.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility, verified at the claim level), `../research/gap3-rtl-arabic-locale.md` (RTL, verified at the claim level).
- **Baseline:** [ ] the board has no drawing tools and no accessibility affordances beyond native focus.
- **Arabic and RTL:** This entry is the direction authority for the drawing tools: mirrored panels, unmoved coordinates, grapheme aware Arabic wrapping, and a font stack with Arabic coverage.
