# 06.395 Page designer: the ink pad drawing surface

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The surface is `InkPad` in `apps/web/src/ui/InkPad.tsx`, used by the sketch card in `apps/web/app/review/page.tsx`, and each change is posted to `apps/web/src/server/handlers/review/attempt-image/route.ts`. Boards are DSG-39300 to DSG-39404 and a picture stored for a listing is MKT-38600.

### DSG-39500 A drawing that exports with no background

- **Parent / sub-features:** child of DSG-39400, children DSG-39500.1 (the export), DSG-39500.2 (the colors), DSG-39500.3 (limits)
- **What it does:** Records that `toDataURL('image/png')` is taken from a canvas that was never filled, so the picture is transparent, and sets what a saved drawing looks like on a white page.
- **Rules and edge cases:**
  - 1. A saved drawing carries its own background, so the default light pen is visible on any page it is shown on.
  - 2. The dark look on screen is not part of the saved picture, and the saved picture is checked on white and on dark.
  - 3. The app never saves strokes that cannot be seen on the page they are shown on.
  - 4. The background is filled once at setup and again after a clear.
  - 5. A picture loaded back keeps its background and is not filled twice.
  - 6. The saved picture's size in pixels is the size shown on screen times the screen's pixel ratio.
  - 7. A test saves one stroke and reads a corner pixel that is not transparent.
- **Data:** the picture's pixels.
- **API and events:** the change callback receives the PNG data URL.
- **UI:** the pad; states: drawn.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` for the setup effect and `handleClear`.
- **Dependencies:** DSG-39400.
- **Acceptance:**
  - [ ] Own background.
  - [ ] Checked on both.
  - [ ] Strokes always visible.
  - [ ] Fill after clear.
  - [ ] Corner pixel set.
- **Test plan:** component test (draw, export, read the corner), manual script (open a saved attempt on a white page).
- **Sources:** `apps/web/src/ui/InkPad.tsx`.
- **Baseline:** `[ ]` the setup effect sets size, scale, `lineCap` and `lineJoin` and never calls `fillRect`; the dark fill is the CSS `bg-neutral-900/80` on the canvas element, and the default pen is `#e2e8f0`, at commit 37105ab.
- **Arabic and RTL:** The picture is not mirrored for right to left.

### DSG-39501 A tap that leaves no ink

- **Parent / sub-features:** child of DSG-39500, children DSG-39501.1 (the tap), DSG-39501.2 (the placeholder), DSG-39501.3 (limits)
- **What it does:** Records that a press starts a path with `moveTo` and draws only on move, so a tap with no movement marks the pad as having content but draws nothing.
- **Rules and edge cases:**
  - 1. A tap with no movement draws a dot of the chosen width.
  - 2. The placeholder goes away only when ink is on the pad.
  - 3. A press that leaves no ink does not add an undo step or send a change.
  - 4. Clear turns the placeholder back on, as it does now.
  - 5. Undo back to the empty pad turns the placeholder back on too.
  - 6. A second finger or a second pointer during a stroke is ignored.
  - 7. A pointer cancel ends the stroke as a lift does, and keeps what was drawn.
- **Data:** none stored beyond the picture.
- **API and events:** the change callback runs once per stroke that left ink.
- **UI:** the pad; states: empty, tapped.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` for `startDrawing`, `stopDrawing` and `handleUndo`.
- **Dependencies:** DSG-39500.
- **Acceptance:**
  - [ ] Tap draws a dot.
  - [ ] Placeholder tracks ink.
  - [ ] No empty steps.
  - [ ] Undo restores placeholder.
  - [ ] One pointer per stroke.
- **Test plan:** component test (pointer down and up with no move, then undo to empty), manual script (tap the pad with a finger and a stylus).
- **Sources:** `apps/web/src/ui/InkPad.tsx`.
- **Baseline:** `[x]` `onPointerCancel` calls `stopDrawing` and the clear button turns `hasContent` off; `[ ]` `startDrawing` sets `hasContent` true on any press, `handleUndo` never sets it back to false, and no code draws a dot, at commit 37105ab.
- **Arabic and RTL:** The placeholder is translated.

### DSG-39502 Undo that holds twenty strokes

- **Parent / sub-features:** child of DSG-39500, children DSG-39502.1 (the history), DSG-39502.2 (the memory), DSG-39502.3 (limits)
- **What it does:** Records that each stroke keeps a full copy of the pad's pixels and that the list keeps the last 20 plus the one before, and sets what the person is told.
- **Rules and edge cases:**
  - 1. Undo steps back through the last 20 strokes, and the 21st older one is gone.
  - 2. The pad shows how many steps are left, or the Undo button turns off at the start.
  - 3. Each copy is the full pad size, so a large pad on a sharp screen holds a lot of memory, and the limit is set by the owner of 06.05.
  - 4. A clear starts a new history with one empty copy, so Undo after a clear does nothing.
  - 5. The app never lets undo replay a stroke from before the clear.
  - 6. Undo sends the new picture through the change callback so the saved copy matches the screen.
  - 7. A read-only pad hides the buttons and ignores undo.
- **Data:** the list of pixel copies, held on the page only.
- **API and events:** the change callback on undo.
- **UI:** the pad; states: no steps left.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` for `history`.
- **Dependencies:** DSG-39500.
- **Acceptance:**
  - [ ] Twenty strokes back.
  - [ ] Button off at start.
  - [ ] Memory limit named.
  - [ ] Nothing before a clear.
  - [ ] Saved copy matches.
- **Test plan:** component test (draw 25 strokes and undo 25 times), manual script (clear, then press Undo).
- **Sources:** `apps/web/src/ui/InkPad.tsx`.
- **Baseline:** `[x]` `setHistory((prev) => [...prev.slice(-20), snapshot])`, `disabled={history.length <= 1}` and a fresh one-entry history in `handleClear` are in the file; `[ ]` no cap on pad size or pixel ratio is set, at commit 37105ab.
- **Arabic and RTL:** The button words are translated.

### DSG-39503 Every stroke saved as a new picture

- **Parent / sub-features:** child of DSG-39500, children DSG-39503.1 (the save), DSG-39503.2 (the failure), DSG-39503.3 (limits)
- **What it does:** Records that the sketch card posts the whole PNG after every stroke, undo and clear, to an append-only log, and sets how many rows and how much size that may make.
- **Rules and edge cases:**
  - 1. The card saves the picture after the person stops for a moment or leaves the card, not after each stroke.
  - 2. Only the latest picture per card matters to the reader, and `GET` already returns the latest one.
  - 3. The log stays append-only, and a limit on rows kept per card is set by the owner of the log.
  - 4. The data URL is limited to 8 million characters by the route, and a bigger picture shows the person a plain message.
  - 5. A failed save is shown on the card, since the card sends it with `void` and no catch today.
  - 6. The card never claims a picture is saved before the server answered ok.
  - 7. A revealed card is read-only, and sends nothing more.
- **Data:** the attempt-image rows.
- **API and events:** `POST /api/review/attempt-image`.
- **UI:** the sketch card; states: saving, saved, save failed.
- **Repo placement:** `apps/web/app/review/page.tsx` for `SketchView` and the route file.
- **Dependencies:** DSG-39500.
- **Acceptance:**
  - [ ] Saved after a pause.
  - [ ] Latest one read.
  - [ ] Row limit left to its owner.
  - [ ] Too big said plainly.
  - [ ] Failure shown.
- **Test plan:** component test (draw ten strokes fast and count posts), manual script (cut the connection and draw).
- **Sources:** `apps/web/app/review/page.tsx`, `apps/web/src/server/handlers/review/attempt-image/route.ts`.
- **Baseline:** `[x]` the route limits `imageData` to `8 * 1024 * 1024` characters and `GET` reads `getLatestCardAttemptImage`; `[ ]` `onChange` runs `void apiSend(...)` on each call, so one post per stroke and no error shown, at commit 37105ab.
- **Arabic and RTL:** The saved line is translated.

### DSG-39504 Limits of the ink pad

- **Parent / sub-features:** child of DSG-39500, children DSG-39504.1 (the limits), DSG-39504.2 (the person), DSG-39504.3 (checks)
- **What it does:** Holds the limits for the pad, and the points about resizing and labels.
- **Rules and edge cases:**
  - 1. The pad's width is read once at setup, so a window resize leaves the drawing at the old size, and a resize watcher redraws it at the new one.
  - 2. A change of `initialDataUrl` or `height` resets the pad, and the card never changes either while a person is drawing.
  - 3. Colors and widths are named buttons with a text label and a pressed state, not a title alone.
  - 4. The pen colors are told apart by name as well as by color.
  - 5. There is no eraser tool, and Clear is the only way to remove ink other than Undo.
  - 6. The pad works with touch, mouse and stylus, and sets `touchAction: none` so the page does not scroll under a stroke.
  - 7. A reader who reports a lost drawing finds the last saved picture in the log.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the pad.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx`.
- **Dependencies:** DSG-39500.
- **Acceptance:**
  - [ ] Resize handled.
  - [ ] No reset while drawing.
  - [ ] Labels and pressed state.
  - [ ] Names for colors.
  - [ ] Touch scroll blocked.
- **Test plan:** component test (resize the container, then draw), manual script (turn a tablet and draw).
- **Sources:** `apps/web/src/ui/InkPad.tsx`.
- **Baseline:** `[x]` the canvas style sets `touchAction: 'none'` and the color buttons carry `title={c.label}`; `[ ]` `rect.width` is read once in the effect, no `ResizeObserver` or `aria-pressed` is used, and the width buttons have text but no pressed attribute, at commit 37105ab.
- **Arabic and RTL:** The controls are translated; the buttons keep their order.
