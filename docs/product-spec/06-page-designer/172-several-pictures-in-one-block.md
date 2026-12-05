# 06.172 Page designer: several pictures in one block

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture block is DSG-11700 and an image that is too wide is DSG-11700's own rule set. Blocks are written through `packages/db/src/repos/canvas.ts`.

### DSG-17200 Several pictures in one block

- **Parent / sub-features:** child of DSG-11700, children DSG-17200.1 (the pictures), DSG-17200.2 (the block), DSG-17200.3 (limits)
- **What it does:** Holds more than one picture in a single block and keeps their order and their own sizes.
- **Rules and edge cases:**
  - 1. Pictures in one block keep the order the user put them in and the app never sorts them by size or name.
  - 2. The app keeps each picture's own crop and its own caption, on the rule in DSG-6400.
  - 3. The app never stretches a picture to match another's shape.
  - 4. The app never shows a picture twice in the block.
  - 5. The app keeps the block's own height and the app never grows it past the page's limit, on the rule in DSG-12800.
  - 6. The app never shows a line about a block holding several pictures.
  - 7. The app keeps the pictures whole when one of them is removed and the app never reorders the rest.
- **Data:** blocks.pictures as a list per block, migration 040.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` with `pictures`.
- **UI:** the picture block; states: one picture, several.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, picture block (path unknown at 37105ab).
- **Dependencies:** DSG-11700, DSG-6400, DSG-12800.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Crops and captions kept.
  - [ ] No stretching.
  - [ ] No duplicate.
  - [ ] Rest reordered after a removal.
- **Test plan:** unit (several pictures), manual script (add three pictures to one block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds one source per block at commit 37105ab.
- **Arabic and RTL:** The pictures run in the page's direction and the app never mirrors a picture's own content.

### DSG-17201 Several pictures on a narrow screen

- **Parent / sub-features:** child of DSG-17200, children DSG-17201.1 (the screen), DSG-17201.2 (the pictures), DSG-17201.3 (limits)
- **What it does:** Keeps pictures readable in a block on a phone, one under another instead of tiny.
- **Rules and edge cases:**
  - 1. Pictures in a block on a narrow screen stack one under another and the app never shrinks them into a row of thumbnails.
  - 2. The app keeps each picture's order when they stack.
  - 3. The app never crops a picture to make the stack shorter.
  - 4. The app keeps the block's captions under their own pictures.
  - 5. The app never hides a picture to save room.
  - 6. The app never shows a line about a narrow screen.
  - 7. The app keeps the block's place on the page and the app never moves it when the pictures stack.
- **Data:** none.
- **API and events:** none.
- **UI:** the picture block; states: side by side, stacked.
- **Repo placement:** web page body (path unknown), web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-17200, DSG-5400, DSG-12100.
- **Acceptance:**
  - [ ] Pictures stack.
  - [ ] Order kept.
  - [ ] Nothing cropped.
  - [ ] Captions matched.
  - [ ] Place kept.
- **Test plan:** UI (a phone viewport with several pictures), manual script (open a page with a picture block on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's text styles at commit 37105ab and no rule covers several pictures on a phone.
- **Arabic and RTL:** The stack follows the page's direction.

### DSG-17202 One picture of several that will not load

- **Parent / sub-features:** child of DSG-17200, children DSG-17202.1 (the failure), DSG-17202.2 (the others), DSG-17202.3 (limits)
- **What it does:** Keeps the other pictures readable when one in the block fails to load.
- **Rules and edge cases:**
  - 1. A picture that fails to load leaves the others in place and the app never empties the block.
  - 2. The app shows the failed picture's own space as empty and the app never fills it with another picture.
  - 3. The app says in one line that a picture did not load and the app never lists which one.
  - 4. The app keeps the failed picture's caption and its place for a later load.
  - 5. The app never removes the failed picture from the block.
  - 6. The app never retries on its own more than once.
  - 7. The app keeps the block's own height and the app never shrinks it for a failed picture.
- **Data:** blocks.pictures kept.
- **API and events:** none.
- **UI:** the picture block; states: all loaded, one failed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17200, DSG-11700.
- **Acceptance:**
  - [ ] Other pictures kept.
  - [ ] Space left empty.
  - [ ] One line shown.
  - [ ] Caption kept.
  - [ ] Height kept.
- **Test plan:** unit (failed picture), manual script (break one picture's file and open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers one failed picture in a block at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### DSG-17203 Several pictures read by a screen reader

- **Parent / sub-features:** child of DSG-17200, children DSG-17203.1 (the reading), DSG-17203.2 (the descriptions), DSG-17203.3 (limits)
- **What it does:** Keeps a screen reader reading each picture's description once and in order.
- **Rules and edge cases:**
  - 1. A screen reader reads each picture's own description and the app never reads the block as one picture.
  - 2. The app reads the pictures in their order and the app never reads them by their file names.
  - 3. The app reads a caption after its own picture and the app never reads all captions together, on the rule in DSG-15503.
  - 4. The app never reads a picture without a description as unlabelled more than once.
  - 5. The app keeps the reading order in the page's own direction, on the rule in DSG-6200.
  - 6. The app never shows a line about a picture's description.
  - 7. The app never adds a description of its own to a picture the user left without one.
- **Data:** each picture's own description.
- **API and events:** none.
- **UI:** the picture block; states: described, not described.
- **Repo placement:** web page body (path unknown).
- **Dependencies:** DSG-17200, DSG-15503, DSG-6200.
- **Acceptance:**
  - [ ] Each description read once.
  - [ ] Order kept.
  - [ ] Caption after its picture.
  - [ ] No file names read.
  - [ ] No description invented.
- **Test plan:** accessibility review, manual script (read a page with several pictures aloud).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers reading several pictures at commit 37105ab.
- **Arabic and RTL:** The reading order follows the page's direction and each description keeps its own.

### DSG-17204 What several pictures in one block never do

- **Parent / sub-features:** child of DSG-17200, children DSG-17204.1 (no slide show), DSG-17204.2 (no report), DSG-17204.3 (limits)
- **What it does:** Keeps a block of pictures from turning into a slide show, a gallery page or a report.
- **Rules and edge cases:**
  - 1. A block of several pictures never plays them as a slide show and the app never moves from one to the next on its own.
  - 2. The app never opens a full screen gallery from the block, on the rule in DSG-12000.
  - 3. The app never counts the pictures as blocks in the page's count, on the rule in DSG-4900.
  - 4. The app never reports how many pictures a page holds and never counts picture views.
  - 5. The app never tells a reader how many pictures a block has.
  - 6. The app never copies a block's pictures into another page on its own, on the rule in DSG-9400.
  - 7. The help states in one sentence that one block can hold several pictures.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17200, DSG-4900, DSG-9400.
- **Acceptance:**
  - [ ] No slide show.
  - [ ] No gallery opened.
  - [ ] Counted as one block.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (add several pictures and read the page's count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a block of pictures may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
