# 06.185 Page designer: a block that holds a video

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The list of block kinds is DSG-8800 and fitting an image into a block is DSG-6400. Blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-18500 A block that holds a video

- **Parent / sub-features:** child of DSG-8800, children DSG-18500.1 (the block), DSG-18500.2 (the reader), DSG-18500.3 (limits)
- **What it does:** Keeps a video in a block still until the reader starts it and never plays on its own.
- **Rules and edge cases:**
  - 1. A video block shows one still frame and a control to start it and the app never plays it on its own.
  - 2. The app plays the video when the reader starts it and the app never starts it for a scroll.
  - 3. The app keeps the block's own place and its own size on the page.
  - 4. The app never loads the video before the reader opens the page.
  - 5. The app keeps a caption under the video where the user wrote one, on the rule in DSG-15500.
  - 6. The app never shows a line about a video.
  - 7. A video the user may not watch shows one line saying so and the app never leaves a blank block, on the rule in DSG-4200.
- **Data:** the block and the video's own address.
- **API and events:** none.
- **UI:** the video block; states: still, playing.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, block kinds (path unknown at 37105ab).
- **Dependencies:** DSG-8800, DSG-6400, DSG-15500.
- **Acceptance:**
  - [ ] Still frame shown.
  - [ ] Starts only by the reader.
  - [ ] Place and size kept.
  - [ ] Not loaded before the page.
  - [ ] Caption kept.
- **Test plan:** unit (video block render), manual script (open a page with a video block and scroll past it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks at commit 37105ab and no rule covers a block that holds a video.
- **Arabic and RTL:** The block keeps the page's own direction and its controls sit at the block's own side.

### DSG-18501 A video block a guest cannot play

- **Parent / sub-features:** child of DSG-18500, children DSG-18501.1 (the guest), DSG-18501.2 (the block), DSG-18501.3 (limits)
- **What it does:** Keeps a guest's page readable when the video is not theirs to watch.
- **Rules and edge cases:**
  - 1. A guest who may not watch a video sees one line about it and the app never shows the still frame.
  - 2. The app keeps the block's own place on the page for the guest.
  - 3. The app never shows the video's own address to a guest.
  - 4. The app never starts a video the guest may not watch.
  - 5. The app keeps the page's other blocks as they were.
  - 6. The app never shows a line about access on the video itself.
  - 7. A guest whose access ends cannot start a video already loaded.
- **Data:** none.
- **API and events:** none.
- **UI:** the video block; states: allowed, not allowed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18500, DSG-4200.
- **Acceptance:**
  - [ ] One line for the guest.
  - [ ] Place kept.
  - [ ] No address shown.
  - [ ] Not started.
  - [ ] Other blocks kept.
- **Test plan:** unit (guest video access), manual script (open a page with a video as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest and a video block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18502 A video block whose address stops working

- **Parent / sub-features:** child of DSG-18500, children DSG-18502.1 (the address), DSG-18502.2 (the block), DSG-18502.3 (limits)
- **What it does:** Keeps a dead video from taking the page's other blocks down with it.
- **Rules and edge cases:**
  - 1. A video whose address stops working shows one line in its own block and the app never shows a broken player.
  - 2. The app keeps the page's other blocks readable.
  - 3. The app never fetches the video from another service to fix it.
  - 4. The app keeps the block's own caption where the user wrote it.
  - 5. The app never shows a line about a network.
  - 6. The app keeps the block's own place so the user can replace the video.
  - 7. A video that fails twice on one page shows the line for that reader from then on.
- **Data:** none.
- **API and events:** none.
- **UI:** the video block; states: works, dead.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18500.
- **Acceptance:**
  - [ ] One line in the block.
  - [ ] Other blocks readable.
  - [ ] Caption kept.
  - [ ] Place kept.
  - [ ] Line stays after two failures.
- **Test plan:** unit (dead video), manual script (point a video block at an address that does not resolve).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a video whose address stops working at commit 37105ab.
- **Arabic and RTL:** The line follows the block's direction.

### DSG-18503 A video block in a page a guest prints

- **Parent / sub-features:** child of DSG-18500, children DSG-18503.1 (the sheet), DSG-18503.2 (the block), DSG-18503.3 (limits)
- **What it does:** Keeps a printed page honest about a video it cannot print.
- **Rules and edge cases:**
  - 1. A video block on a printed sheet shows its still frame and its caption and the app never prints a player, on the rule in DSG-9500.
  - 2. The app never prints a control that does nothing on paper.
  - 3. The app keeps the block's own size on the sheet, on the rule in DSG-17700.
  - 4. The app never prints the video's own address.
  - 5. The app never shows a line about a video on the sheet.
  - 6. The app keeps the block in its own place among the page's blocks.
  - 7. A page printed twice gives the same still frame.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: video block.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-18500, DSG-9500, DSG-17700.
- **Acceptance:**
  - [ ] Still frame printed.
  - [ ] No player printed.
  - [ ] Size kept.
  - [ ] No address printed.
  - [ ] Same frame twice.
- **Test plan:** unit (print styles), manual script (print a page with a video block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a video block on a printed sheet at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18504 What a video block never does

- **Parent / sub-features:** child of DSG-18500, children DSG-18504.1 (no autoplay), DSG-18504.2 (no report), DSG-18504.3 (limits)
- **What it does:** Keeps a video from playing by itself, tracking a reader or leaving the app.
- **Rules and edge cases:**
  - 1. A video block never plays on its own, in a list or in a preview.
  - 2. The app never plays a video's sound while another block is being read.
  - 3. The app never reports how long a reader watched a video.
  - 4. The app never sends a reader to another app to watch a video.
  - 5. The app never keeps a video playing after the reader leaves the page.
  - 6. The app never counts a video as a picture in a page's own count of blocks, on the rule in DSG-8800.
  - 7. The help states in one sentence that a video plays only when the reader starts it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18500, DSG-8800.
- **Acceptance:**
  - [ ] No autoplay.
  - [ ] No sound from another block.
  - [ ] Nothing reported.
  - [ ] Stays in the app.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a page with a video and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a video block may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
