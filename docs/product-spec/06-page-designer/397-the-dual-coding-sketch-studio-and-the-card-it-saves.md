# 06.397 Page designer: the dual coding sketch studio and the card it saves

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The studio is `DualCodingCanvasStudio` in `apps/web/src/components/DualCodingCanvasStudio.tsx`, which draws a 600 by 400 vector sketch and posts a card to `/api/cards`. The free board is DSG-39400 to DSG-39404, the pen pad is DSG-39500 to DSG-39504, and the mind map is DSG-39600 to DSG-39604.

### DSG-39700 A sketch that is not in the saved card

- **Parent / sub-features:** child of DSG-39500, children DSG-39700.1 (the save), DSG-39700.2 (the picture), DSG-39700.3 (limits)
- **What it does:** Records that Save sends the concept, the verbal text and a tag but not the drawn elements, and sets the rule that the sketch is part of the card.
- **Rules and edge cases:**
  - 1. A saved card holds the sketch as a picture or as its element list, and the card shows it on review.
  - 2. The app never says a card was dual coded when the card holds no image.
  - 3. A studio with no elements saves a text card, and the card says no sketch was added.
  - 4. The picture is an SVG made from the elements at 600 by 400, with its own white background.
  - 5. The card's size stays inside the card size limit, set by the owner of 06.199.
  - 6. The anchor note in the card's back names the modality, as it does now, and is not shown to the reader as text.
  - 7. A test draws a rectangle, saves, and finds it in the saved card.
- **Data:** the card's content and its picture.
- **API and events:** `POST /api/cards` with the picture.
- **UI:** the studio; states: saved with sketch, saved without.
- **Repo placement:** `apps/web/src/components/DualCodingCanvasStudio.tsx` for `handleSaveCard`.
- **Dependencies:** DSG-39500.
- **Acceptance:**
  - [ ] Sketch in the card.
  - [ ] No false claim.
  - [ ] No-sketch card said.
  - [ ] White background.
  - [ ] Within the size limit.
- **Test plan:** component test (draw, save, read the posted body), manual script (draw and then open the saved card).
- **Sources:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Baseline:** `[ ]` the post body has `deckId`, `type: 'basic'`, `content.basic.front` and `back` with a `<!-- dual-code-anchor: ... -->` note, and `tags`; `elements` is not in it, at commit 37105ab.
- **Arabic and RTL:** The sketch is not mirrored, and the words in the card keep their direction.

### DSG-39701 A save that fails and says nothing

- **Parent / sub-features:** child of DSG-39700, children DSG-39701.1 (the failure), DSG-39701.2 (the deck), DSG-39701.3 (limits)
- **What it does:** Records that the `catch` in `handleSaveCard` is empty and that the deck falls back to the first deck or to id 1, and sets what the person is told.
- **Rules and edge cases:**
  - 1. A failed save shows a plain line under the Save button and keeps the sketch and the words.
  - 2. The studio never closes after a failed save.
  - 3. A person with no decks is told to make one first, and the save is off.
  - 4. The deck falls back to the first deck only when the person has not chosen, and the choice is shown before saving.
  - 5. The app never saves into a deck id that is not in the list.
  - 6. A concept that is empty keeps Save off, as the code does now.
  - 7. A second press while saving is ignored, as `isSaving` does now.
- **Data:** none stored on failure.
- **API and events:** `POST /api/cards` and `GET /api/decks`.
- **UI:** the studio; states: save failed, no decks.
- **Repo placement:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Dependencies:** DSG-39700.
- **Acceptance:**
  - [ ] Failure shown.
  - [ ] Studio stays open.
  - [ ] No decks said.
  - [ ] Chosen deck shown.
  - [ ] No id outside the list.
- **Test plan:** component test (a failing post, an empty deck list), manual script (stop the server and press Save).
- **Sources:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Baseline:** `[x]` Save returns early when `isSaving` or the concept is blank; `[ ]` `catch { // fallback }` has no body and `effectiveDeckId` ends in `decksData?.decks?.[0]?.id ?? 1`, at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### DSG-39702 A preset that wipes the drawing

- **Parent / sub-features:** child of DSG-39700, children DSG-39702.1 (the preset), DSG-39702.2 (the undo), DSG-39702.3 (limits)
- **What it does:** Records that the flow, matrix and hierarchy presets replace every element and that Undo removes one element at a time, and sets what a preset may remove.
- **Rules and edge cases:**
  - 1. A preset on a sketch that has elements asks once whether to replace them or add the preset beside them.
  - 2. A preset on an empty sketch applies at once.
  - 3. A preset can be undone as one step, which brings the old sketch back.
  - 4. The app never loses a person's drawing without a way back for at least one step.
  - 5. Clear can be undone once, and the studio keeps the cleared elements until the next change.
  - 6. The preset elements have ids that do not repeat when a preset is added beside others.
  - 7. A test applies a preset on a drawing and undoes it and finds the drawing back.
- **Data:** the element list and one saved earlier list.
- **API and events:** none.
- **UI:** the preset buttons; states: replace or add.
- **Repo placement:** `apps/web/src/components/DualCodingCanvasStudio.tsx` for `handleApplyPreset`, `handleUndo` and `handleClear`.
- **Dependencies:** DSG-39700.
- **Acceptance:**
  - [ ] One question over a drawing.
  - [ ] Empty applies at once.
  - [ ] Preset undone as one step.
  - [ ] Clear undone once.
  - [ ] Preset ids unique.
- **Test plan:** component test (draw, apply a preset, undo), manual script (clear and undo).
- **Sources:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Baseline:** `[x]` Undo is `setElements((prev) => prev.slice(0, -1))`; `[ ]` `handleApplyPreset` calls `setElements([...])` with fixed ids such as `b1`, `a1` and `c1`, and `handleClear` is `setElements([])`, so a preset or a clear cannot be undone, at commit 37105ab.
- **Arabic and RTL:** The button words are translated.

### DSG-39703 A boost figure built from fixed numbers

- **Parent / sub-features:** child of DSG-39700, children DSG-39703.1 (the figure), DSG-39703.2 (the claim), DSG-39703.3 (limits)
- **What it does:** Records that the studio calls `analyzeDualCoding` with a verbal retention of 0.7 and a visual retention of 0.78 as constants and shows the result as a Retention Boost percentage, and sets how it is worded.
- **Rules and edge cases:**
  - 1. The figure is shown as an estimate from a model, and the label says so.
  - 2. The two inputs are not described as the person's own results.
  - 3. The figure changes only when the sketch goes from none to some, since that is the only input that varies with drawing.
  - 4. A person who wants their own numbers can set them, and the figure then uses them, in a later change.
  - 5. The app never promises a gain in marks from a sketch.
  - 6. The formula `1 - (1 - Rv)(1 - Rimg)` is shown in the help text.
  - 7. A test draws one element and finds the figure move once and not again.
- **Data:** the two retention constants.
- **API and events:** none.
- **UI:** the studio header badge.
- **Repo placement:** `apps/web/src/components/DualCodingCanvasStudio.tsx` and `packages/core/src` for `analyzeDualCoding`.
- **Dependencies:** DSG-39700.
- **Acceptance:**
  - [ ] Labeled as an estimate.
  - [ ] Inputs not claimed as personal.
  - [ ] Moves only on first sketch.
  - [ ] No promise of marks.
  - [ ] Formula in help.
- **Test plan:** component test (empty sketch, one element, five elements), manual script (read the badge before and after drawing).
- **Sources:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Baseline:** `[x]` the call passes `verbalRetention: 0.7` and `visualRetention: 0.78` and `hasDiagram: elements.length > 0`; `[ ]` the badge reads `Retention Boost` with a percentage and no word for an estimate, and I did not read `analyzeDualCoding` itself, at commit 37105ab.
- **Arabic and RTL:** The percentage uses the reader's digits.

### DSG-39704 Limits of the sketch studio

- **Parent / sub-features:** child of DSG-39700, children DSG-39704.1 (the limits), DSG-39704.2 (the person), DSG-39704.3 (checks)
- **What it does:** Holds the limits for the sketch studio, and what the tools leave out.
- **Rules and edge cases:**
  - 1. The tool type lists a text tool, and the toolbar has pen, rectangle, circle and arrow buttons only, so the text tool is either added or removed from the type.
  - 2. A stroke that leaves the drawing area ends at the edge, since the studio has no mouse leave handler today.
  - 3. Mouse and touch events are used, and pointer events replace both so a pen works.
  - 4. A touch with more than one finger is ignored while drawing.
  - 5. The pen keeps every point of a stroke, and a long stroke is thinned to a stated number of points.
  - 6. The stroke width is 3 and fixed, and the spec leaves a width choice to a later change.
  - 7. A shape of no size is not kept.
- **Data:** the element list, held on the page.
- **API and events:** none.
- **UI:** the studio; states: stroke left the area.
- **Repo placement:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Dependencies:** DSG-39700.
- **Acceptance:**
  - [ ] Text tool settled.
  - [ ] Edge ends a stroke.
  - [ ] Pen supported.
  - [ ] Multi-touch ignored.
  - [ ] Long strokes thinned.
- **Test plan:** component test (drag out of the area, a zero size rectangle), manual script (draw with a stylus).
- **Sources:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Baseline:** `[x]` `strokeWidth` is the constant 3, ids are `elem-${Date.now()}-` plus a random part, and the handlers are `onMouseDown`, `onMouseMove`, `onMouseUp`, `onTouchStart`, `onTouchMove` and `onTouchEnd`; `[ ]` `ToolType` includes `'text'` with no button or renderer, and `handleEndDraw` keeps any element with at least one point, at commit 37105ab.
- **Arabic and RTL:** The tool labels are translated.
