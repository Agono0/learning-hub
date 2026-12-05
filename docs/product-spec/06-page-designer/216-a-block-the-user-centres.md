# 06.216 Page designer: a block the user centres

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user indents is DSG-21400, a block's own settings live in `packages/db/src/repos/canvas.ts`, and a caption under a picture is DSG-15500.

### DSG-21600 A block the user centres

- **Parent / sub-features:** child of DSG-21400, children DSG-21600.1 (the block), DSG-21600.2 (the reader), DSG-21600.3 (limits)
- **What it does:** Sets a block in the middle of the page's own width, and never moves the blocks above and below it.
- **Rules and edge cases:**
  - 1. A centred block sits in the middle of the page's own width and the app never moves the blocks beside it.
  - 2. The app never stores the centring as spaces in front of the text and keeps it as the block's own setting.
  - 3. A block too wide for the page keeps its own width and the app never squeezes it to centre it.
  - 4. The app never centres a block on a screen too narrow for the middle to be told apart from the edge, on the rule in DSG-14902.
  - 5. A centred block keeps its own text and its own place in the page.
  - 6. The app never centres a block's own note with the block, on the rule in DSG-4400.
  - 7. The app never shows the centring to the page's other readers as a change, on the rule in DSG-21603.
- **Data:** the block's own alignment.
- **API and events:** none.
- **UI:** the page; states: at the edge, centred.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; `apps/web/app/globals.css` for the page's width.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] Centred only.
  - [ ] Others unmoved.
  - [ ] Stored as a setting.
  - [ ] Wide block kept.
  - [ ] Note unmoved.
- **Test plan:** unit (alignment stored), manual script (centre a short block and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's settings at commit 37105ab and no rule covers a centred block.
- **Arabic and RTL:** The middle is the page's own middle in either direction.

### DSG-21601 A centred block beside an indented one

- **Parent / sub-features:** child of DSG-21600, children DSG-21601.1 (the pair), DSG-21601.2 (the reader), DSG-21601.3 (limits)
- **What it does:** Keeps a centred block and an indented block each in their own place, and never lets one setting win over the other.
- **Rules and edge cases:**
  - 1. A centred block and an indented block each keep their own setting and the app never applies one to the other, on the rule in DSG-21400.
  - 2. The app never lets an indent override a centring on the same block.
  - 3. A block the user centres and then indents ends up indented and the app never keeps both settings.
  - 4. The app never shows the two blocks' own text at different widths on the same page, on the rule in DSG-21402.
  - 5. A block whose own width the user set keeps it under either setting.
  - 6. The app never changes the page's own order when the two settings meet.
  - 7. A reader who copies the page sees both settings kept, on the rule in DSG-21603.
- **Data:** the blocks' own alignment and indent.
- **API and events:** none.
- **UI:** the page; states: both settings on one page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' settings.
- **Dependencies:** DSG-21600.
- **Acceptance:**
  - [ ] Each setting kept.
  - [ ] No override.
  - [ ] One setting per block.
  - [ ] Order unchanged.
  - [ ] Copy keeps both.
- **Test plan:** unit (both settings together), manual script (centre one block and indent the next).
- **Sources:** our design.
- **Baseline:** no rule covers a centred block beside an indented one at commit 37105ab.
- **Arabic and RTL:** Both settings measure from the page's own beginning edge.

### DSG-21602 A centred block on a narrow screen

- **Parent / sub-features:** child of DSG-21600, children DSG-21602.1 (the screen), DSG-21602.2 (the reader), DSG-21602.3 (limits)
- **What it does:** Keeps a centred block readable on a narrow screen, and never lets the centring cut a line short.
- **Rules and edge cases:**
  - 1. A centred block on a narrow screen keeps the page's own margins and the app never narrows it further.
  - 2. The app never lets a centred block's own text touch the screen's edge.
  - 3. A block whose own width is wider than the screen scrolls sideways and the app never shrinks its text, on the rule in DSG-21003.
  - 4. The app never wraps a centred block's line at a different word than the same block at the edge.
  - 5. A centred heading on a narrow screen stays on one line if it fits.
  - 6. The app never shows a centred block half off the screen.
  - 7. The reader's own text size does not break the centring, on the rule in DSG-21000.
- **Data:** the block's own alignment.
- **API and events:** none.
- **UI:** the page; states: narrow screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; `apps/web/app/globals.css` for the margins.
- **Dependencies:** DSG-21600.
- **Acceptance:**
  - [ ] Margins kept.
  - [ ] Never at the edge.
  - [ ] Wide block scrolls.
  - [ ] Same wrapping.
  - [ ] Never half off.
- **Test plan:** unit (narrow width), manual script (open a centred block on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a centred block on a narrow screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21603 A centred block in a copy or printout

- **Parent / sub-features:** child of DSG-21600, children DSG-21603.1 (the copy), DSG-21603.2 (the reader), DSG-21603.3 (limits)
- **What it does:** Carries a block's centring into a copy and a printout, and never turns it into a column of spaces.
- **Rules and edge cases:**
  - 1. A copy of the page keeps the block's centring as its own setting and the app never copies spaces.
  - 2. A printed page shows the block centred on the sheet, on the rule in DSG-20104.
  - 3. The app never centres a block on a sheet narrower than the page's own width, on the rule in DSG-17700.
  - 4. A reader who copies the block's text alone gets no spaces in front of it.
  - 5. The app never lets the centring turn into a quote in a page the text is pasted into.
  - 6. A page exported with a centred block keeps the block's own setting, on the rule in DSG-17802.
  - 7. The app never shows the centring differently in a guest view, on the rule in DSG-21503.
- **Data:** the block's own alignment.
- **API and events:** none.
- **UI:** the page; states: copied, printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-21600.
- **Acceptance:**
  - [ ] Copy keeps the setting.
  - [ ] No spaces.
  - [ ] Print centred.
  - [ ] Sheet width respected.
  - [ ] Guest sees the same.
- **Test plan:** unit (copy with a centred block), manual script (print a page with a centred block).
- **Sources:** our design.
- **Baseline:** no rule covers a centred block in a copy or printout at commit 37105ab.
- **Arabic and RTL:** The block sits in the sheet's own middle for the page's direction.

### DSG-21604 Removing the centring

- **Parent / sub-features:** child of DSG-21600, children DSG-21604.1 (the change), DSG-21604.2 (the user), DSG-21604.3 (limits)
- **What it does:** Puts a centred block back at the page's edge in one step, and never leaves a block centred by a step the user did not make.
- **Rules and edge cases:**
  - 1. One control returns the block to the page's edge and the app never asks the user to step it across.
  - 2. The block keeps its own text and its own place in the page.
  - 3. The app never removes the centring from a block the user did not pick.
  - 4. The app never counts the change as a change to the block's own text, on the rule in DSG-21304.
  - 5. A removal the user undoes puts the block back in the middle.
  - 6. The app never keeps an empty setting on the block after the removal.
  - 7. The app never shows the removal to the page's other readers.
- **Data:** the block's own alignment.
- **API and events:** none.
- **UI:** the page; states: centred, at the edge.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings.
- **Dependencies:** DSG-21600.
- **Acceptance:**
  - [ ] One step.
  - [ ] Text kept.
  - [ ] Only the chosen block.
  - [ ] Undo restores it.
  - [ ] Nothing left behind.
- **Test plan:** unit (centring removed), manual script (centre a block, remove it, undo).
- **Sources:** our design.
- **Baseline:** no rule covers removing a block's centring at commit 37105ab.
- **Arabic and RTL:** Direction independent.
