# 06.159 Page designer: a block whose text is too long for its box

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block longer than the screen is DSG-12800 and text editing is DSG-3400. Text is stored through `packages/db/src/repos/canvas.ts`.

### DSG-15900 A block whose text is too long for its box

- **Parent / sub-features:** child of DSG-3400, children DSG-15900.1 (the text), DSG-15900.2 (the box), DSG-15900.3 (limits)
- **What it does:** Keeps every word the user typed when the text is longer than the block's box.
- **Rules and edge cases:**
  - 1. Text longer than its box stays whole and the app never cuts the end off.
  - 2. The app shows the rest of the text when the user scrolls inside the block and the app never hides it behind a link to more.
  - 3. The app never shortens the text to fit the box.
  - 4. The app never makes the block taller than the page allows on its own, on the rule in DSG-12800.
  - 5. The app keeps the text's own line breaks and never rewraps it to fill the box.
  - 6. The app never shows a line telling the user the text is too long.
  - 7. The app keeps the cursor's place when the user scrolls inside the block and the app never jumps to the top.
- **Data:** blocks.text stored whole.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` with the full text.
- **UI:** the text block; states: text fits, text longer than the box.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, text block (path unknown at 37105ab).
- **Dependencies:** DSG-3400, DSG-12800.
- **Acceptance:**
  - [ ] Whole text kept.
  - [ ] Scroll shows the rest.
  - [ ] Text not shortened.
  - [ ] Cursor place kept.
  - [ ] No line shown.
- **Test plan:** unit (long text), manual script (paste a long text into a small block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block text at commit 37105ab with no rule about a box that is too small.
- **Arabic and RTL:** The text's direction comes from its own letters and the app never cuts the end of a right to left line at the wrong side.

### DSG-15901 A block that grows to fit its text

- **Parent / sub-features:** child of DSG-15900, children DSG-15901.1 (the growth), DSG-15901.2 (the page), DSG-15901.3 (limits)
- **What it does:** Lets a block grow with its text while the blocks under it move down instead of being covered.
- **Rules and edge cases:**
  - 1. A block that grows pushes the blocks under it down and the app never covers them.
  - 2. The app grows the block only as far as the page's height allows and the app never grows it past that, on the rule in DSG-12800.
  - 3. The app keeps the user's own set height when they set one and the app never grows past it.
  - 4. The app never moves a block the user pinned in place, on the rule in DSG-11500.
  - 5. The app keeps the page's grid rows whole and never leaves a half row when a block grows.
  - 6. The app never shows a line about a block growing.
  - 7. The app shrinks the block again when text is deleted and the app never keeps the old height.
- **Data:** blocks.height set by the user or left to the text.
- **API and events:** none.
- **UI:** the page body; states: block grown, block shrunk.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, grid layout (path unknown).
- **Dependencies:** DSG-15900, DSG-12800, DSG-11500.
- **Acceptance:**
  - [ ] Blocks below move down.
  - [ ] Height limited by the page.
  - [ ] Set height respected.
  - [ ] No half rows.
  - [ ] Shrinks with the text.
- **Test plan:** unit (grow and shrink), manual script (type into a block until it grows).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a block growing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15902 A long word with no space in it

- **Parent / sub-features:** child of DSG-15900, children DSG-15902.1 (the word), DSG-15902.2 (the box), DSG-15902.3 (limits)
- **What it does:** Keeps a long address or a long word inside its box instead of pushing it out.
- **Rules and edge cases:**
  - 1. A word longer than the box breaks at the box's edge and the app never pushes it past the edge.
  - 2. The app never makes the block scroll sideways for one word.
  - 3. The app keeps the word whole when the user copies it and the app never inserts a break into the text.
  - 4. The app never shortens a web address to fit and never hides its middle behind an ellipsis.
  - 5. The app keeps a right to left word's own direction when it breaks and never reverses its letters.
  - 6. The app never shows a line about a word that is too long.
  - 7. The app keeps the break in the same place on every screen width and never moves it as the box changes, on the rule in DSG-11400.
- **Data:** none.
- **API and events:** none.
- **UI:** the text block; states: normal word, very long word.
- **Repo placement:** web styles `apps/web/app/globals.css`, text block (path unknown).
- **Dependencies:** DSG-15900, DSG-11400.
- **Acceptance:**
  - [ ] Word stays inside the box.
  - [ ] No sideways scroll.
  - [ ] Copied text whole.
  - [ ] Address not shortened.
  - [ ] No line shown.
- **Test plan:** UI (a long address in a narrow block), manual script (paste a long address).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's text styles at commit 37105ab and no rule covers a word wider than its box.
- **Arabic and RTL:** A right to left word breaks without its letters being reordered and a web address inside it stays left to right.

### DSG-15903 The text after the box is made wider

- **Parent / sub-features:** child of DSG-15900, children DSG-15903.1 (the width), DSG-15903.2 (the text), DSG-15903.3 (limits)
- **What it does:** Keeps the text readable when a box is widened, without reflowing what the user arranged.
- **Rules and edge cases:**
  - 1. A widened box shows more of the text on each line and the app never leaves it at the old width.
  - 2. The app keeps the user's own line breaks and the app never reflows them away.
  - 3. The app never changes the text's own alignment when the box widens.
  - 4. The app keeps the block's place on the grid and the app never moves it to make room.
  - 5. The app keeps the text whole and the app never cuts a line that now fits.
  - 6. The app never shows a line about a width change.
  - 7. A box narrowed again shows the text as it was and the app never loses a word.
- **Data:** blocks.width.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` with `width`.
- **UI:** the text block; states: wide, narrow.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15900, DSG-2500.
- **Acceptance:**
  - [ ] More text per line.
  - [ ] Line breaks kept.
  - [ ] Alignment kept.
  - [ ] Place kept.
  - [ ] Text whole both ways.
- **Test plan:** unit (width change), manual script (widen and narrow a text block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a width change on a full block at commit 37105ab.
- **Arabic and RTL:** The text keeps its direction and alignment when the box widens.

### DSG-15904 What a full box never does

- **Parent / sub-features:** child of DSG-15900, children DSG-15904.1 (no cut), DSG-15904.2 (no report), DSG-15904.3 (limits)
- **What it does:** Keeps a full box from losing text, gaining a message or turning into a report.
- **Rules and edge cases:**
  - 1. A full box never drops text and the app never saves only what fits on screen.
  - 2. The app never shows a character count or a limit beside a text block.
  - 3. The app never stops accepting typing at a limit without a message.
  - 4. The app never reports a long block and never counts how much text a page holds.
  - 5. The app never sends a long block's text anywhere but the page, on the rule in DSG-3800.
  - 6. The app never prints a block with its text cut off, on the rule in DSG-9500.
  - 7. The help states in one sentence that a block shows all of its text.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15900, DSG-9500.
- **Acceptance:**
  - [ ] No text dropped.
  - [ ] No count shown.
  - [ ] Nothing reported.
  - [ ] Nothing sent elsewhere.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (paste a very long text, then print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a full box may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
