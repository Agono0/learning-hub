# 06.121 Page designer: a page in a narrow window

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's own styles sit in `apps/web/app/globals.css` and spacing tokens in `packages/core/src/design-tokens/index.ts`. A page's blocks are DSG-2000 and its spacing is DSG-3200.

### DSG-12200 A page in a window narrower than its blocks

- **Parent / sub-features:** child of DSG-2000, children DSG-12200.1 (the blocks), DSG-12200.2 (the order), DSG-12200.3 (limits)
- **What it does:** Lets a page's blocks narrow with the window instead of running off its edge.
- **Rules and edge cases:**
  - 1. A block narrows to the window's width and the app never keeps a fixed width that runs past the edge.
  - 2. A block's own spacing follows the app's own tokens and the app never drops spacing to fit a narrow window.
  - 3. The page never scrolls sideways and the app never shows a horizontal scrollbar.
  - 4. The blocks keep their order and the app never moves a block to a second column to save space.
  - 5. A table or a wide block narrows its own frame and the app never cuts its right edge off.
  - 6. The app never hides a block because the window is narrow.
  - 7. A window narrower than the app's own smallest width shows the page at that width and the app never shrinks text below its own size.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** styles.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Blocks narrow with the window.
  - [ ] Tokens kept.
  - [ ] No sideways scroll.
  - [ ] Order kept.
  - [ ] No block hidden.
- **Test plan:** visual check at three window widths, one narrower than a table.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` carries the app's own layout styles at commit 37105ab and nothing sets a page block's narrow width rule.
- **Arabic and RTL:** A narrow page keeps its direction.

### DSG-12201 A heading that runs long in a narrow window

- **Parent / sub-features:** child of DSG-12200, children DSG-12201.1 (the wrap), DSG-12201.2 (the size), DSG-12201.3 (limits)
- **What it does:** Wraps a long heading onto more lines instead of cutting it or shrinking it.
- **Rules and edge cases:**
  - 1. A heading wraps at a word and the app never cuts a word in half to fit.
  - 2. A wrapped heading keeps its own size and the app never shrinks it to hold one line.
  - 3. The app never cuts a heading with a mark in the page's own body.
  - 4. A single word longer than the window is broken at the edge and the app never lets it run past.
  - 5. A heading in Arabic wraps at its own word boundaries, on the rule in DSG-11200.
  - 6. The app never adds a hyphen to a wrapped word.
  - 7. A wrapped heading keeps its own spacing to the block under it, on the rule in DSG-3200.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** styles.
- **Dependencies:** DSG-12200.
- **Acceptance:**
  - [ ] Wraps at a word.
  - [ ] Size kept.
  - [ ] No cutting mark.
  - [ ] Long word broken.
  - [ ] No hyphens added.
- **Test plan:** visual check with a long heading and a long single word.
- **Sources:** our design.
- **Baseline:** `[ ]` no heading wrap rule exists at commit 37105ab.
- **Arabic and RTL:** A heading in Arabic wraps right to left.

### DSG-12202 A page on a wide window

- **Parent / sub-features:** child of DSG-12200, children DSG-12202.1 (the width), DSG-12202.2 (the line length), DSG-12202.3 (limits)
- **What it does:** Keeps a page's lines readable on a wide screen instead of stretching them across it.
- **Rules and edge cases:**
  - 1. A page's text keeps a readable line length and the app never stretches a paragraph across the whole window.
  - 2. The page's own frame centres in a wide window and the app never pins it to the left edge.
  - 3. The app never adds a second column of blocks to fill a wide window.
  - 4. A wide table uses the extra width and the app never widens a paragraph to match a table.
  - 5. The app never changes a block's spacing because the window is wide.
  - 6. The app never shows a page's cover wider than the page's frame.
  - 7. A very wide window keeps the same line length and the app never grows the text.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** styles.
- **Dependencies:** DSG-12200.
- **Acceptance:**
  - [ ] Readable line length.
  - [ ] Frame centred.
  - [ ] No second column.
  - [ ] Tables may use the width.
  - [ ] Text size fixed.
- **Test plan:** visual check on a desktop at two wide widths.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` carries the app's own layout styles at commit 37105ab and nothing sets a page's line length.
- **Arabic and RTL:** The frame follows the page's direction.

### DSG-12203 A page whose blocks were made for a wide window

- **Parent / sub-features:** child of DSG-12200, children DSG-12203.1 (the table), DSG-12203.2 (an image), DSG-12203.3 (limits)
- **What it does:** Keeps a wide table and a wide image usable in a narrow window without changing the page.
- **Rules and edge cases:**
  - 1. A table wider than the window scrolls inside its own frame and the app never scrolls the whole page.
  - 2. The table keeps its columns and the app never drops one to fit.
  - 3. An image wider than the window is scaled down, on the rule in DSG-11800.
  - 4. The app never changes a table's stored cells when it narrows the frame.
  - 5. A user who widens the window sees the table at its own width again.
  - 6. The app never shows a table's columns in a stacked list.
  - 7. The app never cuts a table's last column with a mark.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** styles.
- **Dependencies:** DSG-12200.
- **Acceptance:**
  - [ ] Table scrolls in its frame.
  - [ ] Columns kept.
  - [ ] Image scaled.
  - [ ] Cells unchanged.
  - [ ] No stacked list.
- **Test plan:** visual check with a six column table in a narrow window.
- **Sources:** our design.
- **Baseline:** `[ ]` no table frame rule exists at commit 37105ab.
- **Arabic and RTL:** A table's columns follow the page's direction.

### DSG-12204 What a narrow window never changes

- **Parent / sub-features:** child of DSG-12200, children DSG-12204.1 (no stored values), DSG-12204.2 (no reader change), DSG-12204.3 (limits)
- **What it does:** Keeps a window's width out of the page's own stored values.
- **Rules and edge cases:**
  - 1. A window's width never changes a block's stored values and the app never saves a width with a block.
  - 2. A page opened by a reader in a narrow window shows the same content as one opened wide.
  - 3. The app never shows a narrow layout to one reader and a wide one to another as a setting.
  - 4. The app never keeps a breakpoint choice for a page.
  - 5. A printed page follows the paper's width, on the rule in DSG-6400, and not the window's.
  - 6. The app never counts window sizes and never reports one.
  - 7. The help states in one sentence that a page fits the window it is shown in.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12200.
- **Acceptance:**
  - [ ] No width stored.
  - [ ] Same content at any width.
  - [ ] No breakpoint setting.
  - [ ] Print follows the paper.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (block values at two widths).
- **Sources:** our design.
- **Baseline:** `[ ]` no width value is stored with a block at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
