# 06.245 Page designer: a block that holds a diagram of boxes and arrows

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a chart is DSG-206, a block's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24500 A block that holds a diagram of boxes and arrows

- **Parent / sub-features:** child of DSG-9200, children DSG-24500.1 (the diagram), DSG-24500.2 (the reader), DSG-24500.3 (limits)
- **What it does:** Lets a user draw boxes and join them with arrows in a block, and never turns the drawing into words the page then treats as text.
- **Rules and edge cases:**
  - 1. A diagram shows its own boxes and arrows as the user drew them, on the rule in DSG-9200.
  - 2. The app never moves a box the user placed, on the rule in DSG-24502.
  - 3. A reader who opens the page sees the diagram at the page's own width, on the rule in DSG-206.
  - 4. The app never counts a box's own words in the block's own count of words twice, on the rule in DSG-16104.
  - 5. A diagram printed keeps its own boxes and arrows, on the rule in DSG-20104.
  - 6. The app never turns a diagram into an image without the user's say, on the rule in DSG-24504.
  - 7. A diagram whose arrows the user deletes leaves the boxes where they are.
- **Data:** the block's own diagram.
- **API and events:** none.
- **UI:** the page; states: with a diagram.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's diagram.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Boxes as drawn.
  - [ ] Arrows as drawn.
  - [ ] Nothing moved.
  - [ ] Printed whole.
  - [ ] Not turned into an image.
- **Test plan:** unit (diagram stored), manual script (draw three boxes and join them).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a diagram.
- **Arabic and RTL:** The diagram follows the page's own direction.

### DSG-24501 A diagram on a narrow screen

- **Parent / sub-features:** child of DSG-24500, children DSG-24501.1 (the screen), DSG-24501.2 (the reader), DSG-24501.3 (limits)
- **What it does:** Keeps a diagram readable on a phone, and never shrinks its own words below what a reader can read.
- **Rules and edge cases:**
  - 1. A diagram wider than a phone's screen scrolls within its own block, on the rule in DSG-24500.
  - 2. The app never shrinks a box's own words to fit the screen.
  - 3. A reader who scrolls a diagram keeps the page's own place.
  - 4. The app never breaks a box's own words across two lines inside a small box.
  - 5. A diagram opened large shows at its own size, on the rule in DSG-24503.
  - 6. The app never turns a diagram sideways on its own.
  - 7. A diagram printed on a phone's own printer keeps every box, on the rule in DSG-17700.
- **Data:** the block's own diagram.
- **API and events:** none.
- **UI:** the page; states: narrow, wide.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's diagram.
- **Dependencies:** DSG-24500.
- **Acceptance:**
  - [ ] Scrolls.
  - [ ] Words not shrunk.
  - [ ] Place kept.
  - [ ] Nothing broken.
  - [ ] Printed whole.
- **Test plan:** unit (diagram width), manual script (open a page with a wide diagram on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a diagram on a narrow screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24502 A box the user moves inside a diagram

- **Parent / sub-features:** child of DSG-24500, children DSG-24502.1 (the move), DSG-24502.2 (the user), DSG-24502.3 (limits)
- **What it does:** Lets a user move a box and keeps its arrows joined to it, and never leaves an arrow pointing at nothing.
- **Rules and edge cases:**
  - 1. A box moved takes its own arrows with it, on the rule in DSG-24500.
  - 2. The app never leaves an arrow's own end behind.
  - 3. A user who moves a box over another sees both, on the rule in DSG-24504.
  - 4. The app never snaps a box to a place the user did not pick, on the rule in DSG-24500.
  - 5. A box moved to the diagram's own edge stays inside it.
  - 6. The app never changes a box's own words through a move.
  - 7. A move the user cancels leaves every box where it was, on the rule in DSG-24500.
- **Data:** the block's own diagram.
- **API and events:** none.
- **UI:** the page; states: box moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's diagram.
- **Dependencies:** DSG-24500.
- **Acceptance:**
  - [ ] Arrows follow.
  - [ ] Nothing left behind.
  - [ ] Both boxes kept.
  - [ ] Edge respected.
  - [ ] Words unchanged.
- **Test plan:** unit (arrow ends), manual script (move a box and read its arrows).
- **Sources:** our design.
- **Baseline:** no rule covers a box moved inside a diagram at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24503 A diagram a reader copies

- **Parent / sub-features:** child of DSG-24500, children DSG-24503.1 (the copy), DSG-24503.2 (the reader), DSG-24503.3 (limits)
- **What it does:** Lets a reader copy a diagram as an image, and never gives them a half drawn one.
- **Rules and edge cases:**
  - 1. A copied diagram arrives as an image with every box and arrow, on the rule in DSG-24500.
  - 2. The app never copies only the part the reader can see, on the rule in DSG-24501.
  - 3. A reader who copies a diagram with words gets the words inside the boxes, on the rule in DSG-21304.
  - 4. The app never adds the page's own name to the image.
  - 5. A diagram copied from a guest's own view arrives the same, on the rule in DSG-21503.
  - 6. The app never copies a diagram as text alone.
  - 7. The app never changes the diagram's own colours in the copy, on the rule in DSG-9200.
- **Data:** the block's own diagram.
- **API and events:** none.
- **UI:** the page; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's diagram.
- **Dependencies:** DSG-24500.
- **Acceptance:**
  - [ ] Whole diagram.
  - [ ] Nothing cut.
  - [ ] Words inside.
  - [ ] Same for guest.
  - [ ] Colours kept.
- **Test plan:** unit (copy payload), manual script (copy a diagram and paste it elsewhere).
- **Sources:** our design.
- **Baseline:** no rule covers a diagram a reader copies at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24504 What a diagram never changes

- **Parent / sub-features:** child of DSG-24500, children DSG-24504.1 (the limits), DSG-24504.2 (the reader), DSG-24504.3 (limits)
- **What it does:** Keeps a diagram a drawing in one block, and never a change to the page's own text or to what a search finds.
- **Rules and edge cases:**
  - 1. A diagram never changes the page's other blocks, on the rule in DSG-21101.
  - 2. A diagram never changes the page's own count of words beyond its own boxes, on the rule in DSG-16104.
  - 3. A diagram never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 4. A diagram never changes what a search inside the page finds beyond its own box words, on the rule in DSG-21101.
  - 5. A diagram never changes the page's own outline, on the rule in DSG-14500.
  - 6. A diagram never reaches another page, on the rule in DSG-9400.
  - 7. A diagram never changes what a guest sees beyond its own drawing, on the rule in DSG-21503.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any diagram.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's diagram.
- **Dependencies:** DSG-24500.
- **Acceptance:**
  - [ ] Other blocks untouched.
  - [ ] Count honest.
  - [ ] History honest.
  - [ ] Search unchanged beyond its words.
  - [ ] Nothing crosses pages.
- **Test plan:** unit (no stored change beyond the block), manual script (draw a diagram and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a diagram never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
