# 06.135 Page designer: a page at a chosen width

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Page rows are read and written in `packages/db/src/repos/canvas.ts` and block appearance comes from `packages/core/src/design-tokens/index.ts`. The block model is DSG-4000 and the page menu is DSG-1200.

### DSG-13500 A page given a narrower width

- **Parent / sub-features:** child of DSG-13500, children DSG-13500.1 (the layout), DSG-13500.2 (the block), DSG-13500.3 (limits)
- **What it does:** Lets the user make a page narrower so long lines of text read at a comfortable measure, with the blocks keeping their order.
- **Rules and edge cases:**
  - 1. A page given a narrower width keeps every block in its order and the app never moves a block to another page.
  - 2. The app lays the page out at the chosen width and text inside a block wraps at that width.
  - 3. A block that is wider than the chosen width is cut at the page edge and the app never scales it down to fit.
  - 4. The app keeps the chosen width with the page and lays the page out at it the next time the page is opened.
  - 5. The app never changes a block's own text size, colour or spacing when the page's width changes.
  - 6. A chosen width applies to that page only and the app never applies it to another page, on the rule in DSG-12000.
  - 7. The app never shows a line about a block that does not fit the chosen width.
- **Data:** pages.width (smallint, 480 to 1200, proposal), migration 040, stored on the page row beside the page's title.
- **API and events:** PATCH `/api/pages/:id` takes `width`; emits `page.updated` with the page id and the new width.
- **UI:** the page menu carries a width control with three steps and a number; states: default, changed, saving, offline (the control shows the saved width and says nothing).
- **Repo placement:** core page module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-1200, `packages/core/src/design-tokens/index.ts`.
- **Acceptance:**
  - [ ] Block order kept.
  - [ ] Text wraps at the chosen width.
  - [ ] A wide block is cut, not scaled.
  - [ ] Width kept on reopen.
  - [ ] Other pages unchanged.
- **Test plan:** unit (page layout at each step), UI (menu control), visual check at three widths, manual script (narrow a page, reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads and writes page rows at commit 37105ab and no width is stored with a page there.
- **Arabic and RTL:** The width control shows Arabic numerals under the rule in the numbers research file, and the page's margin sits on the right in a right to left document.

### DSG-13501 A page given a wider width

- **Parent / sub-features:** child of DSG-13500, children DSG-13501.1 (the layout), DSG-13501.2 (the window), DSG-13501.3 (limits)
- **What it does:** Lets the user widen a page so a table or a wide image has room, without the page spilling past the window.
- **Rules and edge cases:**
  - 1. A page given a wider width lays its blocks out at that width up to the window's own width.
  - 2. In a window narrower than the chosen width the page lays out at the window's width and the app never adds a sideways scroll to the page body.
  - 3. The app keeps the chosen width with the page and lays the page out at it again in a wider window.
  - 4. A block that is narrower than the page stays at its own width and the app never stretches it.
  - 5. The app never changes the order of blocks when the page grows wider.
  - 6. A wider width never changes how a page prints, on the rule in DSG-9500.
  - 7. The app never shows a line about a page being wider than the window.
- **Data:** pages.width (smallint, same column as DSG-13500), migration 040.
- **API and events:** PATCH `/api/pages/:id` with `width`; emits `page.updated`.
- **UI:** the page menu width control; states: default, wider, saving, window too narrow.
- **Repo placement:** core page module (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown).
- **Dependencies:** DSG-13500, DSG-9500.
- **Acceptance:**
  - [ ] Page fills the window up to the chosen width.
  - [ ] No sideways scroll on the body.
  - [ ] Narrow block not stretched.
  - [ ] Order kept.
  - [ ] Printing unchanged.
- **Test plan:** unit (layout at a width wider than the window), visual check at two window sizes, manual script (widen a page with a table).
- **Sources:** our design.
- **Baseline:** `[ ]` no page width exists at commit 37105ab, so no layout rule for a wide page exists either.
- **Arabic and RTL:** A wide page keeps its margin on the right in a right to left document.

### DSG-13502 The width a new page starts with

- **Parent / sub-features:** child of DSG-13500, children DSG-13502.1 (the default), DSG-13502.2 (a copied page), DSG-13502.3 (limits)
- **What it does:** Gives every new page the same width so two pages made a minute apart look alike.
- **Rules and edge cases:**
  - 1. A new page starts at the app's own width and the app never asks the user to choose one first.
  - 2. A page made from a template takes the template's width and the app never resets it to the app's own.
  - 3. A page copied from another page takes that page's width, on the rule in DSG-13100.
  - 4. A page whose stored width is missing lays out at the app's own width and the app never shows a line about it.
  - 5. The app never writes a width to a page the user has not changed.
  - 6. The app keeps one width per page and never a width for the whole account.
  - 7. A page's width survives the page being renamed, moved or archived.
- **Data:** pages.width (nullable smallint, null means the app's own width), migration 040.
- **API and events:** POST `/api/pages` accepts an optional `width`; emits `page.created`.
- **UI:** no control on creation; the page opens at the app's own width.
- **Repo placement:** core page module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13500, DSG-13100.
- **Acceptance:**
  - [ ] New page at the app's width.
  - [ ] Template width kept.
  - [ ] Copied page keeps its width.
  - [ ] Missing width falls back.
  - [ ] Nothing written until changed.
- **Test plan:** unit (page created with and without a width), handler test (POST without width), manual script (copy a wide page).
- **Sources:** our design.
- **Baseline:** `[ ]` page creation at commit 37105ab stores a title and blocks and no width.
- **Arabic and RTL:** Direction independent; the fallback width is the same in both directions.

### DSG-13503 A block that does not fit the page

- **Parent / sub-features:** child of DSG-13500, children DSG-13503.1 (the cut), DSG-13503.2 (the words), DSG-13503.3 (limits)
- **What it does:** Keeps a page readable when one block is wider than the page, without hiding the block's text from the user.
- **Rules and edge cases:**
  - 1. A block wider than the page is cut at the page edge and the app never draws it over the page's margin.
  - 2. The app never scales a wide block down, so its text keeps the size the user chose.
  - 3. A user who opens the block for editing sees the whole block and the app never keeps the cut while editing.
  - 4. A cut block never takes the next block's place and the page keeps its order.
  - 5. The app never shows a line about a cut block and never asks the user to widen the page.
  - 6. A block that fits after the page is widened draws whole again with no action from the user.
  - 7. The app never changes a block's own width when the page's width changes.
- **Data:** none beyond pages.width and the block's own fields.
- **API and events:** none.
- **UI:** the page body; states: fits, cut, editing the block.
- **Repo placement:** core page module (new), web component for the block frame (path unknown).
- **Dependencies:** DSG-13500, DSG-4000.
- **Acceptance:**
  - [ ] Cut at the page edge.
  - [ ] Text size kept.
  - [ ] Whole block while editing.
  - [ ] Order kept.
  - [ ] Redraws when widened.
- **Test plan:** unit (block wider than the page), visual check at two widths, manual script (widen a page holding a table).
- **Sources:** our design.
- **Baseline:** `[ ]` no page width and no cut rule exist at commit 37105ab.
- **Arabic and RTL:** The cut falls on the left edge in a right to left document.

### DSG-13504 What a page's width never does

- **Parent / sub-features:** child of DSG-13500, children DSG-13504.1 (no shared width), DSG-13504.2 (no message), DSG-13504.3 (limits)
- **What it does:** Keeps a page's width from becoming a setting for the account or a message to the user.
- **Rules and edge cases:**
  - 1. The app never applies one page's width to another page, on the rule in DSG-13500.
  - 2. The app never changes the width of a page the user has not opened.
  - 3. The app never shows a message, a badge or a tip about width.
  - 4. The app never reports a page's width to anyone and never sends it to a service.
  - 5. The app never changes a page's width to fit a printout or an export.
  - 6. A page whose width the user has set never has it changed by an update to the app.
  - 7. The help states in one sentence that a page's width belongs to that page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-13500.
- **Acceptance:**
  - [ ] Width stays with its page.
  - [ ] No message about width.
  - [ ] Nothing reported.
  - [ ] Export does not change it.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no message path exists, manual script (set a width, update the app).
- **Sources:** our design.
- **Baseline:** `[ ]` no width setting or help sentence exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
