# 06.152 Page designer: a divider between parts of a page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block model is DSG-4000 and a spacer block is DSG-12400. Blocks are stored through `packages/db/src/repos/canvas.ts` and printing is DSG-9500.

### DSG-15200 A divider placed between two blocks

- **Parent / sub-features:** child of DSG-4000, children DSG-15200.1 (the line), DSG-15200.2 (the page), DSG-15200.3 (limits)
- **What it does:** Puts a thin line between parts of a page, so a reader sees where one part ends and the next begins.
- **Rules and edge cases:**
  - 1. A divider draws one thin line across the page's own column and the app never draws a box around it.
  - 2. The app takes the line's colour from the page's own text tokens and the app never uses a colour of its own, on the rule in DSG-9200.
  - 3. A divider sits in the page's order like any block and moves with the arrow keys, on the rule in DSG-12200.
  - 4. The app never adds a divider between two blocks on its own.
  - 5. The app never puts text inside a divider and never lets the user type into it.
  - 6. The app keeps a divider with the page and draws it again the next time the page is opened.
  - 7. The app never shows a line about a divider.
- **Data:** blocks.kind `divider`, blocks.body empty, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the kind; emits `block.created`.
- **UI:** the block kind picker carries a divider entry; states: placed, moved.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-9200, DSG-12200.
- **Acceptance:**
  - [ ] One thin line.
  - [ ] Colour from tokens.
  - [ ] Moves with the arrow keys.
  - [ ] Nothing typed into it.
  - [ ] Kept on reopen.
- **Test plan:** unit (divider kind), UI (placing the block), visual check in both modes, manual script (move a divider).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no divider kind and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** The line runs the width of the page in both directions and its colour follows the mode's tokens.

### DSG-15201 A divider with text on it

- **Parent / sub-features:** child of DSG-15200, children DSG-15201.1 (the label), DSG-15201.2 (the words), DSG-15201.3 (limits)
- **What it does:** Lets the user put a short word on a divider, so a page can name a part without a heading block.
- **Rules and edge cases:**
  - 1. A divider with a word draws the word in the middle of the line and the app never puts it at an end.
  - 2. The app keeps the line on both sides of the word and never breaks the line where the word sits.
  - 3. The app never lets the word run longer than the app's own limit of forty characters, proposal.
  - 4. The app never turns the word into a heading and never adds it to the page's outline, on the rule in DSG-14500.
  - 5. A divider with no word draws a plain line and the app never shows an empty gap.
  - 6. The app never prints the word in a colour of its own, on the rule in DSG-9200.
  - 7. The app never shows a line about a divider's word.
- **Data:** blocks.body json holding an optional word, migration 040.
- **API and events:** PATCH `/api/blocks/:id`.
- **UI:** the divider block; states: plain line, line with a word.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-15200, DSG-14500, DSG-9200.
- **Acceptance:**
  - [ ] Word centred.
  - [ ] Line on both sides.
  - [ ] Limit respected.
  - [ ] Not in the outline.
  - [ ] Plain line when empty.
- **Test plan:** unit (label round trip), visual check of a labelled divider, manual script (type a long word).
- **Sources:** our design.
- **Baseline:** `[ ]` no divider kind exists at commit 37105ab.
- **Arabic and RTL:** The word sits in the middle of the line in both directions and the line keeps its break on both sides.

### DSG-15202 A divider on a printed page

- **Parent / sub-features:** child of DSG-15200, children DSG-15202.1 (the print), DSG-15202.2 (the page), DSG-15202.3 (limits)
- **What it does:** Keeps a divider visible on paper without it turning into a heavy rule or a page break.
- **Rules and edge cases:**
  - 1. A divider prints as a thin line and the app never thickens it for print.
  - 2. The app never prints a divider as a page break.
  - 3. A divider with a word prints the word and the line on both sides, on the rule in DSG-15201.
  - 4. The app never prints a divider at the top or the bottom of a sheet with no block on one side.
  - 5. The app never prints a divider in a colour that disappears on paper, on the rule in DSG-9500.
  - 6. The app never prints a divider as a dashed or dotted line.
  - 7. The app never shows a line about a printed divider.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: divider printed, divider with a word.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-15200, DSG-15201, DSG-9500.
- **Acceptance:**
  - [ ] Thin line.
  - [ ] No page break.
  - [ ] Word and line printed.
  - [ ] No divider at a sheet edge.
  - [ ] Visible on paper.
- **Test plan:** unit (print lines), manual script (print a page with two dividers).
- **Sources:** our design.
- **Baseline:** `[ ]` no divider kind exists at commit 37105ab.
- **Arabic and RTL:** A printed divider runs the sheet's width in both directions and its word keeps the page's direction.

### DSG-15203 A divider on a page in a narrow window

- **Parent / sub-features:** child of DSG-15200, children DSG-15203.1 (the width), DSG-15203.2 (the word), DSG-15203.3 (limits)
- **What it does:** Keeps a divider and its word readable when the page's column gets narrow.
- **Rules and edge cases:**
  - 1. A divider in a narrow window runs the column's width and the app never keeps the wide width.
  - 2. The app never lets the line touch the window's edge and keeps the page's own margin.
  - 3. A word longer than the column is cut at the column's edge and the app never wraps it onto the line's ends.
  - 4. The app never hides a divider in a narrow window.
  - 5. The app never changes a divider's thickness with the width.
  - 6. The app never shows a line about a narrow divider.
  - 7. A divider in a very wide window stops at the page's readable width, on the rule in DSG-13500.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: narrow, wide.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-15200, DSG-15201, DSG-13500.
- **Acceptance:**
  - [ ] Column width used.
  - [ ] Margin kept.
  - [ ] Long word cut.
  - [ ] Never hidden.
  - [ ] Thickness steady.
- **Test plan:** visual check at three widths, manual script (narrow the window with a labelled divider).
- **Sources:** our design.
- **Baseline:** `[ ]` no divider kind exists at commit 37105ab.
- **Arabic and RTL:** The margin sits on the page's own side in each direction.

### DSG-15204 What a divider never does

- **Parent / sub-features:** child of DSG-15200, children DSG-15204.1 (no heading), DSG-15204.2 (no report), DSG-15204.3 (limits)
- **What it does:** Keeps a divider a line on a page and never a heading, a section the app tracks or a message.
- **Rules and edge cases:**
  - 1. The app never treats a divider as a heading and never starts a section from one.
  - 2. The app never groups the blocks under a divider and never folds them.
  - 3. The app never counts dividers and never shows a count of parts on a page.
  - 4. The app never reports a divider and never sends its word to a service.
  - 5. The app never adds a divider to another page.
  - 6. The app never tells another person about a divider.
  - 7. The help states in one sentence that a divider draws a line between parts of a page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15200.
- **Acceptance:**
  - [ ] Not a heading.
  - [ ] Nothing folded.
  - [ ] Nothing counted.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a divider, manual script (add two dividers and look at the outline).
- **Sources:** our design.
- **Baseline:** `[ ]` no divider kind exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
