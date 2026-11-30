# 06.114 Page designer: a page viewed at a larger zoom

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page's blocks come from `packages/core/src/design-tokens/index.ts` for spacing and from the page's own block list. Nothing in the repo draws a zoom control today, so every rule here is new.

### DSG-11500 Zooming in on one block

- **Parent / sub-features:** child of DSG-2000, children DSG-11500.1 (the block), DSG-11500.2 (the rest of the page), DSG-11500.3 (limits)
- **What it does:** Enlarges one block's content so a user can read a dense block without changing the page.
- **Rules and edge cases:**
  - 1. Zoom enlarges the block's own text and its inner spacing, and the app never enlarges the page's margins to match.
  - 2. A zoomed block keeps its place in the page and never floats over the blocks above it.
  - 3. The app never changes the page's stored values when a user zooms, and a reload shows the page at its normal size.
  - 4. A zoomed block grows taller and pushes the blocks under it down, and the app never overlaps them.
  - 5. The app never zooms one block while another is zoomed and never keeps two zoomed blocks on one page.
  - 6. A block with an image or a table zooms its frame and keeps the image's own fit, on the rule in DSG-11800.
  - 7. The app never saves a zoom level with the page and never sends it to a second reader.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Text and inner spacing grow.
  - [ ] The block keeps its place.
  - [ ] Stored values unchanged.
  - [ ] Blocks below move down.
  - [ ] One zoomed block at a time.
- **Test plan:** visual check of a dense block at three zoom steps, unit (stored values after a reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no zoom control exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** A zoomed block keeps its own direction.

### DSG-11501 The rest of the page while one block is zoomed

- **Parent / sub-features:** child of DSG-11500, children DSG-11501.1 (the other blocks), DSG-11501.2 (scrolling), DSG-11501.3 (limits)
- **What it does:** Keeps the blocks around a zoomed block readable and still in order.
- **Rules and edge cases:**
  - 1. The blocks above and below a zoomed block keep their own size and their own text.
  - 2. The app never dims the other blocks and never fades them out.
  - 3. A user who scrolls away from a zoomed block finds it still zoomed on returning, and the app never resets it on scroll.
  - 4. The app never zooms a heading's spacing into the page's own margin.
  - 5. A page's scroll position is kept while a block zooms, and the app never jumps the page to the top.
  - 6. The app never hides the blocks under a zoomed block and never cuts them off.
  - 7. The app never shows a zoomed block in print at its zoomed size, on the rule in DSG-6400.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-11500.
- **Acceptance:**
  - [ ] Other blocks unchanged.
  - [ ] No dimming.
  - [ ] Zoom survives a scroll.
  - [ ] Scroll position kept.
  - [ ] Print at normal size.
- **Test plan:** visual check while scrolling a long page with one zoomed block.
- **Sources:** our design.
- **Baseline:** `[ ]` no zoom control exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** Block order follows the page's direction.

### DSG-11502 Zooming out to see the whole page

- **Parent / sub-features:** child of DSG-11500, children DSG-11502.1 (the view), DSG-11502.2 (what is cut), DSG-11502.3 (limits)
- **What it does:** Shrinks the page so a user can see its shape, without turning it into an editing view.
- **Rules and edge cases:**
  - 1. Zooming out shows the whole page's blocks in order, and the app never reorders them to fit.
  - 2. A block whose text is too small to read at the smallest step shows its first line and a mark, and the app never drops the block.
  - 3. The app never makes a zoomed out page editable and never shows an editing handle at that size.
  - 4. The smallest step keeps every block's frame visible, and the app never hides a block to make the page fit.
  - 5. The app never keeps a zoom level across pages and never applies one page's zoom to the next.
  - 6. A user who leaves the page and returns finds it at its normal size, and the app says nothing about the zoom they used.
  - 7. The app never shows a zoom figure in the page's header or in its address.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-11500.
- **Acceptance:**
  - [ ] Whole page shown.
  - [ ] Every block kept.
  - [ ] Not editable when shrunk.
  - [ ] Zoom not carried between pages.
  - [ ] No zoom figure shown.
- **Test plan:** visual check at the smallest step on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no zoom control exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** The page keeps its direction at every step.

### DSG-11503 A zoom step with the keyboard

- **Parent / sub-features:** child of DSG-11500, children DSG-11503.1 (the keys), DSG-11503.2 (the block), DSG-11503.3 (limits)
- **What it does:** Lets a keyboard user zoom the block they are in, on the app's own shortcuts.
- **Rules and edge cases:**
  - 1. A key press zooms the block holding the cursor, and the app never zooms the page's first block instead.
  - 2. The zoom keys are the app's own and follow the rule in DSG-7300, and the app never binds a browser's own zoom keys.
  - 3. A press outside a block does nothing, and the app never zooms the whole page from an empty area.
  - 4. The app never traps a key while a block is zoomed and every other shortcut still works.
  - 5. The block's zoom state is spoken by the app's own label, and the app never leaves a zoomed block unlabelled.
  - 6. A user who presses the zoom key twice reaches the next step, and the app never skips a step.
  - 7. The app never binds a zoom key to a block type and never zooms an image on its own.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, keyboard.
- **Repo placement:** shortcuts.
- **Dependencies:** DSG-11500.
- **Acceptance:**
  - [ ] Zooms the block at the cursor.
  - [ ] App keys only.
  - [ ] Press outside does nothing.
  - [ ] No key trapped.
  - [ ] State labelled.
- **Test plan:** keyboard pass over a page with three block types.
- **Sources:** our design.
- **Baseline:** `[ ]` no zoom key exists at commit 37105ab; the shortcut list in `apps/web/src/lib/shortcut-overrides.ts` carries no zoom entry.
- **Arabic and RTL:** Keys are physical and direction free.

### DSG-11504 What a zoom level never changes

- **Parent / sub-features:** child of DSG-11500, children DSG-11504.1 (no stored value), DSG-11504.2 (no share), DSG-11504.3 (limits)
- **What it does:** Keeps a zoom level a reading aid rather than a property of the page.
- **Rules and edge cases:**
  - 1. A page's stored blocks keep the values they had before a zoom, and the app never writes a zoom into them.
  - 2. The app never shows a zoom level in a page's properties and never offers one there.
  - 3. A shared page opens at its normal size for the reader, and the app never sends a zoom with it.
  - 4. A printed page keeps its normal size, on the rule in DSG-6400.
  - 5. The app never counts zoom use and never reports it.
  - 6. The app never keeps a zoom level for a page after the user closes it.
  - 7. The help states in one sentence that zoom changes what a user sees and not what the page holds.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11500.
- **Acceptance:**
  - [ ] Stored values untouched.
  - [ ] No zoom in properties.
  - [ ] Readers see normal size.
  - [ ] Print at normal size.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (page values after a zoom and reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no zoom control exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** The sentence is translated.
