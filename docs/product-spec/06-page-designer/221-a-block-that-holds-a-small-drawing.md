# 06.221 Page designer: a block that holds a small drawing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture in a block is DSG-11803, a chart block is DSG-20600, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-22100 A block that holds a small drawing

- **Parent / sub-features:** child of DSG-11803, children DSG-22100.1 (the drawing), DSG-22100.2 (the reader), DSG-22100.3 (limits)
- **What it does:** Lets a user draw a few lines inside a block, and never lets the drawing stand in for text the page needs.
- **Rules and edge cases:**
  - 1. A drawing block sits where the user put it and the app never moves it to the end of the page.
  - 2. The app never shows a drawing as a picture the reader can open in a larger view.
  - 3. The app never reads the drawing and never turns its lines into text.
  - 4. The app never lets a drawing's own lines leave the block's own edge.
  - 5. A drawing keeps its own size and the app never stretches it to the page's width.
  - 6. The app never counts a drawing in the block's own count of words, on the rule in DSG-16100.
  - 7. A block the user deletes takes its drawing with it and the app never keeps the drawing alone.
- **Data:** the block's own drawing.
- **API and events:** none.
- **UI:** the page; states: with a drawing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's drawing.
- **Dependencies:** DSG-11803.
- **Acceptance:**
  - [ ] In place.
  - [ ] No larger view.
  - [ ] Nothing read.
  - [ ] Lines inside.
  - [ ] Removed with the block.
- **Test plan:** unit (drawing stored), manual script (draw a few lines in a block and reload the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's content at commit 37105ab and no rule covers a drawing.
- **Arabic and RTL:** A drawing keeps its own left to right coordinates inside a right to left page.

### DSG-22101 A drawing the user makes with a finger

- **Parent / sub-features:** child of DSG-22100, children DSG-22101.1 (the finger), DSG-22101.2 (the user), DSG-22101.3 (limits)
- **What it does:** Lets a user draw with a finger on a phone, and never lets a scroll or a page turn leave a line behind.
- **Rules and edge cases:**
  - 1. A finger that draws in the block makes a line and the app never scrolls the page under it, on the rule in DSG-16202.
  - 2. A finger that moves outside the block stops drawing and the app never adds a line across the page.
  - 3. The app never takes a page turn as a drawing gesture.
  - 4. A drawing made with a finger keeps its own lines when the phone is turned.
  - 5. The app never smooths a line into a shape the user did not draw.
  - 6. A user who draws with a pen and then a finger gets one drawing and the app never keeps two.
  - 7. The app never stores each stroke as a separate block, on the rule in DSG-22100.
- **Data:** the block's own drawing.
- **API and events:** none.
- **UI:** the page; states: drawing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's drawing.
- **Dependencies:** DSG-22100.
- **Acceptance:**
  - [ ] Page does not scroll.
  - [ ] Lines inside the block.
  - [ ] One drawing.
  - [ ] No invented shapes.
  - [ ] One block.
- **Test plan:** unit (finger drawing), manual script (draw on a phone with a finger and scroll afterwards).
- **Sources:** our design.
- **Baseline:** no rule covers a drawing made with a finger at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22102 A drawing and a picture side by side

- **Parent / sub-features:** child of DSG-22100, children DSG-22102.1 (the pair), DSG-22102.2 (the reader), DSG-22102.3 (limits)
- **What it does:** Keeps a drawing and a picture each in their own block, and never merges them into one.
- **Rules and edge cases:**
  - 1. A drawing beside a picture stays in its own block and the app never merges the two, on the rule in DSG-11803.
  - 2. The app never puts a drawing's own lines over a picture.
  - 3. A reader who copies the picture gets the picture alone and the app never adds the drawing.
  - 4. The app never shows a drawing in a picture's own larger view.
  - 5. A picture the user removes leaves the drawing where it was.
  - 6. The app never counts the two as one block in the page's own outline, on the rule in DSG-14500.
  - 7. A caption under the picture belongs to the picture and the app never shows it under the drawing, on the rule in DSG-15500.
- **Data:** the two blocks' own content.
- **API and events:** none.
- **UI:** the page; states: drawing and picture.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-22100.
- **Acceptance:**
  - [ ] Two blocks.
  - [ ] Nothing overlaid.
  - [ ] Copy gives the picture.
  - [ ] Outline counts two.
  - [ ] Caption stays.
- **Test plan:** unit (two blocks), manual script (place a drawing next to a picture and copy the picture).
- **Sources:** our design.
- **Baseline:** no rule covers a drawing beside a picture at commit 37105ab.
- **Arabic and RTL:** Both blocks keep their own place for the page's direction.

### DSG-22103 A drawing a guest sees

- **Parent / sub-features:** child of DSG-22100, children DSG-22103.1 (the guest), DSG-22103.2 (the drawing), DSG-22103.3 (limits)
- **What it does:** Shows a guest the drawing as the page's owner made it, and never lets a guest add to it.
- **Rules and edge cases:**
  - 1. A guest sees the drawing whole and the app never shows it cut to the guest view's own width.
  - 2. The app never gives a guest a control to draw on the block, on the rule in DSG-19102.
  - 3. The app never shows a drawing to a guest before the whole page is ready, on the rule in DSG-20900.
  - 4. A guest who prints the page prints the drawing, on the rule in DSG-22100.
  - 5. The app never counts a guest's own reading of the drawing as a change to the page.
  - 6. A drawing the owner changes while a guest reads shows the old one until the guest reloads, on the rule in DSG-18100.
  - 7. The app never shows the drawing's own size to the guest.
- **Data:** the block's own drawing.
- **API and events:** none.
- **UI:** the guest view; states: with a drawing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the drawing; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-22100.
- **Acceptance:**
  - [ ] Whole drawing.
  - [ ] No drawing control.
  - [ ] Nothing before ready.
  - [ ] Printed with the page.
  - [ ] Old drawing until reload.
- **Test plan:** unit (guest view), manual script (open a guest link to a page with a drawing).
- **Sources:** our design.
- **Baseline:** no rule covers a drawing in a guest view at commit 37105ab.
- **Arabic and RTL:** The guest view follows the guest's own direction.

### DSG-22104 What a drawing never carries

- **Parent / sub-features:** child of DSG-22100, children DSG-22104.1 (the limits), DSG-22104.2 (the reader), DSG-22104.3 (limits)
- **What it does:** Keeps a drawing a few lines in a block, and never a place the app hides words or sends anything.
- **Rules and edge cases:**
  - 1. A drawing never holds words the page's text needs and the app never treats a drawing as the page's own text.
  - 2. A drawing never reaches a search inside the page, on the rule in DSG-21101.
  - 3. A drawing never leaves the app and is never sent anywhere for reading.
  - 4. A drawing never appears in the page's own word count, on the rule in DSG-16104.
  - 5. A drawing never appears in the page's own history as a change of its own, on the rule in DSG-4300.
  - 6. A drawing never carries the reader's own name or the app's own mark.
  - 7. A drawing never survives into a copy of the block's text, on the rule in DSG-22102.
- **Data:** the block's own drawing.
- **API and events:** none.
- **UI:** the page; states: any drawing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the drawing.
- **Dependencies:** DSG-22100.
- **Acceptance:**
  - [ ] No words inside.
  - [ ] Not searched.
  - [ ] Nothing sent.
  - [ ] Count unchanged.
  - [ ] Copy holds text only.
- **Test plan:** unit (drawing has no other effect), manual script (copy a page holding a drawing).
- **Sources:** our design.
- **Baseline:** no rule covers what a drawing never carries at commit 37105ab.
- **Arabic and RTL:** Direction independent.
