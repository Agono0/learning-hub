# 06.285 Page designer: a block whose own text the user wraps around a picture

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An image wider than its block is DSG-11700, a caption under a picture is DSG-15500, and block style lives in `packages/core/src/design-tokens/index.ts`.

### DSG-28500 A block whose own text the user wraps around a picture

- **Parent / sub-features:** child of DSG-11700, children DSG-28500.1 (the wrap), DSG-28500.2 (the reader), DSG-28500.3 (limits)
- **What it does:** Lets a block's own words run down the side of a picture the user places at the start of it, and never reflows them into a shape the user did not choose.
- **Rules and edge cases:**
  - 1. A wrap puts the picture at the start of the block and the words beside it, on the rule in DSG-11700.
  - 2. The app never wraps words around a picture the user placed at the end of the block, on the rule in DSG-28504.
  - 3. A reader sees the wrap on a wide screen and the picture above the words on a narrow one, on the rule in DSG-28502.
  - 4. The app never cuts a word in half to fit the wrap, on the rule in DSG-28504.
  - 5. A user who wraps a picture in a block with a list inside it sees the list keep its own indent, on the rule in DSG-28500.
  - 6. The app never lets the picture grow past the width the user set for it, on the rule in DSG-11700.
  - 7. A user who removes the wrap sees the words run the full width again, on the rule in DSG-28503.
- **Data:** the block's own text, the picture and the wrap setting.
- **API and events:** none.
- **UI:** the block editor; states: wrap set.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the block's own style.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Words beside the picture.
  - [ ] Nothing wrapped at the end.
  - [ ] Narrow screen puts the picture above.
  - [ ] No word cut in half.
  - [ ] List indent kept.
- **Test plan:** unit (wrap layout), manual script (wrap a picture in a block with a list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds block style at commit 37105ab and no rule covers words wrapped around a picture.
- **Arabic and RTL:** In a right to left block the picture sits at the right and the words run down its left side.

### DSG-28501 A picture too small for the words to wrap

- **Parent / sub-features:** child of DSG-28500, children DSG-28501.1 (the small picture), DSG-28501.2 (the reader), DSG-28501.3 (limits)
- **What it does:** Keeps the wrap honest when a picture is narrower than the space the words need, and never leaves a column of one word beside it.
- **Rules and edge cases:**
  - 1. A picture too narrow for a readable column stops taking a wrap, on the rule in DSG-28500.
  - 2. The app never leaves a column of one or two words beside a picture, on the rule in DSG-28504.
  - 3. A user who sets a picture that narrow sees it placed above the words instead, on the rule in DSG-28501.
  - 4. The app never stretches a small picture to make the wrap work, on the rule in DSG-28501.
  - 5. A reader sees the same placement on every screen width, on the rule in DSG-28502.
  - 6. The app never tells the user their picture is wrong, on the rule in DSG-28504.
  - 7. A user who widens the picture later sees the wrap come back, on the rule in DSG-28500.
- **Data:** the block's own text and the picture.
- **API and events:** none.
- **UI:** the block editor; states: picture too narrow.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the block's own style.
- **Dependencies:** DSG-28500.
- **Acceptance:**
  - [ ] Wrap dropped.
  - [ ] No one word column.
  - [ ] Picture above the words.
  - [ ] Nothing stretched.
  - [ ] Wrap back when wider.
- **Test plan:** unit (narrow picture path), manual script (set a 40 pixel picture in a long block).
- **Sources:** our design.
- **Baseline:** no rule covers a picture too small for the words to wrap at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text direction.

### DSG-28502 A wrap on a phone held upright

- **Parent / sub-features:** child of DSG-28500, children DSG-28502.1 (the phone), DSG-28502.2 (the reader), DSG-28502.3 (limits)
- **What it does:** Puts a wrapped picture above its words on a narrow screen, and never squeezes the words into a column too thin to read.
- **Rules and edge cases:**
  - 1. A phone held upright shows the picture above the words, on the rule in DSG-28500.
  - 2. The app never squeezes words into a column thinner than a readable line, on the rule in DSG-28504.
  - 3. A reader who turns the phone sideways sees the wrap come back, on the rule in DSG-28502.
  - 4. The app never changes the user's own wrap setting for a narrow screen, on the rule in DSG-28502.
  - 5. A user who edits the block on a phone sees the picture above the words too, on the rule in DSG-28500.
  - 6. The app never shows a reader a different picture size than the user set, on the rule in DSG-28504.
  - 7. A reader who zooms the page sees the words grow and the picture stay, on the rule in DSG-28502.
- **Data:** the block's own text and the wrap setting.
- **API and events:** none.
- **UI:** the block on a phone; states: upright.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the block's own style.
- **Dependencies:** DSG-28500.
- **Acceptance:**
  - [ ] Picture above on a phone.
  - [ ] Line width readable.
  - [ ] Wrap back when sideways.
  - [ ] Setting unchanged.
  - [ ] Zoom keeps the picture size.
- **Test plan:** unit (narrow viewport), manual script (open a wrapped block on a phone upright and sideways).
- **Sources:** our design.
- **Baseline:** no rule covers a wrap on a phone held upright at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text direction.

### DSG-28503 A wrap the user removes

- **Parent / sub-features:** child of DSG-28500, children DSG-28503.1 (the removal), DSG-28503.2 (the reader), DSG-28503.3 (limits)
- **What it does:** Puts a picture back as its own block when the user takes the wrap off, and never moves the words around it.
- **Rules and edge cases:**
  - 1. Removing a wrap puts the words back at full width, on the rule in DSG-28500.
  - 2. The app never reorders the words when the wrap goes, on the rule in DSG-28504.
  - 3. A user who removes the wrap sees the picture stay where it was, on the rule in DSG-28503.
  - 4. The app never deletes the picture with the wrap, on the rule in DSG-28503.
  - 5. A reader who had the wrapped page open sees the new layout on the next open, on the rule in DSG-28502.
  - 6. The app never counts a wrap removal as a block deletion, on the rule in DSG-28504.
  - 7. A user who wraps the picture again sees the same layout they had, on the rule in DSG-28500.
- **Data:** the block's own text, the picture and the wrap setting.
- **API and events:** none.
- **UI:** the block editor; states: wrap removed.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the block's own style.
- **Dependencies:** DSG-28500.
- **Acceptance:**
  - [ ] Words at full width.
  - [ ] Order kept.
  - [ ] Picture kept.
  - [ ] Not a deletion.
  - [ ] Same layout when wrapped again.
- **Test plan:** unit (removal path), manual script (wrap then unwrap a picture and read the block).
- **Sources:** our design.
- **Baseline:** no rule covers a wrap the user removes at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text direction.

### DSG-28504 What a wrap never changes

- **Parent / sub-features:** child of DSG-28500, children DSG-28504.1 (the limits), DSG-28504.2 (the reader), DSG-28504.3 (limits)
- **What it does:** Keeps a wrap a matter of where the words sit, and never a change to the words themselves or to what a reader can find.
- **Rules and edge cases:**
  - 1. A wrap never changes the block's own words, on the rule in `packages/core/src/a11y.ts`.
  - 2. A wrap never changes the picture's own file or crop, on the rule in DSG-6400.
  - 3. A wrap never changes the block's own position on the page, on the rule in DSG-28504.
  - 4. A wrap never changes what a search finds in the block, on the rule in DSG-27900.
  - 5. A wrap never changes the order a screen reader reads the picture and the words, on the rule in `packages/core/src/a11y.ts`.
  - 6. A wrap never changes the block's own style tokens, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A wrap never changes what a printed copy of the page shows, on the rule in DSG-24300.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any wrap.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the block's own style.
- **Dependencies:** DSG-28500.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Picture kept.
  - [ ] Position kept.
  - [ ] Search unchanged.
  - [ ] Reading order kept.
- **Test plan:** unit (no stored change beyond the wrap setting), manual script (wrap and unwrap and compare the block).
- **Sources:** our design.
- **Baseline:** no rule covers what a wrap never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text direction.
