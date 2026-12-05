# 06.205 Page designer: a page edited with a pen

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block kinds are DSG-8800, moving a block by keyboard is DSG-7901, and the undo step is DSG-11700.

### DSG-20500 A page edited with a pen

- **Parent / sub-features:** child of DSG-8800, children DSG-20500.1 (the pen), DSG-20500.2 (the page), DSG-20500.3 (limits)
- **What it does:** Lets a user pick a block and place it with a pen, without turning the pen into a mouse or changing the page's own layout.
- **Rules and edge cases:**
  - 1. A pen tap picks a block and the app never treats the tap as a drag.
  - 2. The app never moves a block because the pen rested on it, and it waits for the pen to leave the glass first.
  - 3. A pen that hovers over a block shows no tooltip the app would not show for a finger.
  - 4. The app never changes the block's own size because the pen pressed harder.
  - 5. A page with a pen and a finger both in use follows the last one that touched a block and the app never applies both.
  - 6. The app never keeps the pen's own pressure, tilt or speed anywhere, on the rule in DSG-8800.
  - 7. Placing a block with a pen is one step the user can undo, on the rule in DSG-11700.
- **Data:** none about the pen.
- **API and events:** none.
- **UI:** the page; states: pen, finger.
- **Repo placement:** `apps/web/src/components` for the editor surface; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-8800.
- **Acceptance:**
  - [ ] Tap picks.
  - [ ] Resting pen moves nothing.
  - [ ] No pressure used.
  - [ ] Nothing about the pen stored.
  - [ ] Undo works.
- **Test plan:** unit (pen tap and pen rest), manual script (place a block with a pen on a tablet).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components` holds the editor surface at commit 37105ab and no rule covers a pen.
- **Arabic and RTL:** The pen follows the page's own direction and places a block where the user pointed.

### DSG-20501 A pen that draws inside a block

- **Parent / sub-features:** child of DSG-20500, children DSG-20501.1 (the drawing), DSG-20501.2 (the reader), DSG-20501.3 (limits)
- **What it does:** Keeps a pen's stroke inside the block the user drew it in, and never turns a stroke into a picture the app stores on its own.
- **Rules and edge cases:**
  - 1. A stroke drawn in a block stays in that block and the app never draws it across the page.
  - 2. The app never turns a stroke into an image the user did not ask to keep, and never stores it as a picture.
  - 3. A stroke the user draws over a text block never changes the block's own text.
  - 4. The app never reads a stroke as a letter and never converts it to text.
  - 5. A block that holds no drawing surface refuses the stroke and the app says so in one line.
  - 6. The app never smooths a stroke the user drew by hand into a shape.
  - 7. A stroke is one step the user can undo, on the rule in DSG-11700.
- **Data:** the stroke, only where the block keeps one.
- **API and events:** none.
- **UI:** the block; states: stroke drawn, no stroke.
- **Repo placement:** `apps/web/src/components` for the drawing surface; db repo `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-20500.
- **Acceptance:**
  - [ ] Stroke stays in its block.
  - [ ] No image stored.
  - [ ] Text unchanged.
  - [ ] No letter read.
  - [ ] Undo works.
- **Test plan:** unit (stroke bounds), manual script (draw across two blocks with a pen).
- **Sources:** our design.
- **Baseline:** no rule covers a pen stroke inside a block at commit 37105ab; blocks are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** A stroke is drawn where the user put it and the app never mirrors it.

### DSG-20502 A page with no pen and a page with one

- **Parent / sub-features:** child of DSG-20500, children DSG-20502.1 (the device), DSG-20502.2 (the reader), DSG-20502.3 (limits)
- **What it does:** Keeps a page the same whether the reader has a pen or not, and never hides a control from a reader without one.
- **Rules and edge cases:**
  - 1. A reader without a pen sees every control a reader with one sees and the app never hides a tool for lack of a pen.
  - 2. The app never says a page needs a pen.
  - 3. A tool that only works with a pen is offered to a reader without one and the app explains it in one line when they use it.
  - 4. The app never changes a page's own layout to suit a pen.
  - 5. The page opens the same way on a device with a pen and one without.
  - 6. The app never asks a reader to connect a pen.
  - 7. A reader who connects a pen mid session sees the page as it was and the app never reloads it.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: pen present, no pen.
- **Repo placement:** `apps/web/src/components` for the editor surface.
- **Dependencies:** DSG-20500.
- **Acceptance:**
  - [ ] Same controls.
  - [ ] Nothing says a pen is needed.
  - [ ] One line on use.
  - [ ] Layout same.
  - [ ] Nothing asked.
- **Test plan:** unit (controls with and without a pen), manual script (open one page on two devices).
- **Sources:** our design.
- **Baseline:** no rule covers a device without a pen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-20503 A pen stroke on a block a guest reads

- **Parent / sub-features:** child of DSG-20500, children DSG-20503.1 (the guest), DSG-20503.2 (the stroke), DSG-20503.3 (limits)
- **What it does:** Keeps a guest from drawing on a page and never shows them a stroke the owner did not keep.
- **Rules and edge cases:**
  - 1. A guest cannot draw on a page and the app never shows them a pen control, on the rule in DSG-4200.
  - 2. A guest never sees a stroke the owner drew and then undid.
  - 3. A stroke the owner kept is drawn for a guest on their next load and the app never streams it to a page already open.
  - 4. The app never shows a guest the pen's own line width or colour settings.
  - 5. A guest who prints the page prints the strokes the owner kept, on the rule in DSG-19503.
  - 6. The app never tells the owner that a guest looked at a stroke.
  - 7. A guest's own selection of text in a block is not a stroke and the app never treats it as one.
- **Data:** the strokes the owner kept.
- **API and events:** none.
- **UI:** the guest view; states: stroke shown, no stroke.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's own state; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20501, DSG-4200.
- **Acceptance:**
  - [ ] No pen for a guest.
  - [ ] Undone stroke hidden.
  - [ ] Kept stroke shown.
  - [ ] Nothing about the pen shown.
  - [ ] Nothing reported.
- **Test plan:** unit (guest render of strokes), manual script (draw a stroke and open the guest link).
- **Sources:** our design.
- **Baseline:** no rule covers a pen stroke in a guest view at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** Direction independent.

### DSG-20504 A pen that stops working mid edit

- **Parent / sub-features:** child of DSG-20500, children DSG-20504.1 (the loss), DSG-20504.2 (the user), DSG-20504.3 (limits)
- **What it does:** Keeps a user's work when a pen stops answering, and never loses the block they were placing.
- **Rules and edge cases:**
  - 1. A pen that stops answering leaves the block where it was last placed and the app never drops it.
  - 2. The app keeps the page's own save state and never marks the page unsaved because the pen went.
  - 3. A stroke cut off by the pen stopping is kept as far as it was drawn and the app never completes it.
  - 4. The user can carry on with a finger and the app never asks them to reconnect the pen.
  - 5. The app never shows a message about the pen during an edit, and shows one line only if work was lost.
  - 6. The app never reloads the page to recover from a pen that stopped.
  - 7. A block placed before the pen stopped stays where it is and the app never moves it back, on the rule in DSG-20500.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: pen working, pen lost.
- **Repo placement:** `apps/web/src/components` for the editor surface; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-20500.
- **Acceptance:**
  - [ ] Block kept.
  - [ ] Save state kept.
  - [ ] Stroke kept as drawn.
  - [ ] Finger works.
  - [ ] No reload.
- **Test plan:** unit (pen loss), manual script (disconnect a pen mid edit).
- **Sources:** our design.
- **Baseline:** no rule covers a pen that stops working at commit 37105ab.
- **Arabic and RTL:** Direction independent.
