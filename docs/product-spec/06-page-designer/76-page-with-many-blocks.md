# 06.76 Page designer: a page with a lot of blocks

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from the designer shell and the layout save route. Everything below is our design unless a Sources line says otherwise. The grid is DSG-200 and layout save is DSG-4900; this covers pages that grow large.

### DSG-7600 How many blocks a page holds

- **Parent / sub-features:** child of DSG-200, children DSG-7600.1 (limit), DSG-7600.2 (at the limit), DSG-7600.3 (limits)
- **What it does:** Sets one number on a page's size, so the app has a clear answer instead of slowing down quietly.
- **Rules and edge cases:**
  - 1. A page holds up to 400 blocks, and the app states the count in the page header.
  - 2. At 400 blocks the add action is disabled and one line states the limit, and the rest of the page still works.
  - 3. The limit counts blocks and not nested content inside a block.
  - 4. The app never silently drops a block to stay under the limit.
  - 5. A test asserts the 401st block is refused with the line.
  - 6. A test asserts the count appears in the header.
  - 7. A test asserts no block is dropped.
- **Data:** block count.
- **API and events:** none.
- **UI:** the page grid and header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-200.
- **Acceptance:**
  - [ ] 400 blocks.
  - [ ] Count shown.
  - [ ] Add disabled at the limit.
  - [ ] Nothing dropped.
- **Test plan:** unit (boundary), integration (add at the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no block limit.
- **Arabic and RTL:** The count uses locale digits.

### DSG-7601 Scrolling a long page

- **Parent / sub-features:** child of DSG-7600, children DSG-7601.1 (scroll), DSG-7601.2 (position), DSG-7601.3 (limits)
- **What it does:** Keeps a long page usable, since scrolling is the only way through it.
- **Rules and edge cases:**
  - 1. The page scrolls vertically, and the header stays at the top with the page name and the count.
  - 2. Returning to a page restores the scroll position only within the current visit, and a fresh open starts at the top.
  - 3. The app never jumps the scroll when a block is added, and a new block is scrolled into view once.
  - 4. Dragging a block near the top or bottom edge scrolls the page, and the drag speed does not depend on how long the page is.
  - 5. A test asserts the header stays while scrolling.
  - 6. A test asserts a fresh open starts at the top.
  - 7. A test asserts a new block is brought into view once.
- **Data:** scroll position.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7600.
- **Acceptance:**
  - [ ] Header stays.
  - [ ] Fresh open at the top.
  - [ ] New block in view once.
  - [ ] Edge scrolling works.
- **Test plan:** integration (scroll and drag), unit (position reset).
- **Sources:** our design.
- **Baseline:** `[ ]` scroll behaviour unstated.
- **Arabic and RTL:** Scrolling mirrors with the grid.

### DSG-7602 Drawing a page with many blocks

- **Parent / sub-features:** child of DSG-7600, children DSG-7602.1 (only visible), DSG-7602.2 (no spinner), DSG-7602.3 (limits)
- **What it does:** Keeps a large page from drawing every block at once, since that is where a slow page comes from.
- **Rules and edge cases:**
  - 1. Blocks below the visible area are not drawn until they come near it, and the page height is kept so the scroll bar does not jump.
  - 2. There is no loading spinner for the page itself, and a block that is not yet drawn shows nothing rather than a placeholder.
  - 3. A block that comes into view draws within one frame of the scroll stopping.
  - 4. The app never draws a block twice, and a block leaving the visible area is not kept in memory.
  - 5. A test asserts only visible blocks draw.
  - 6. A test asserts the page height is stable.
  - 7. A test asserts no page spinner exists.
- **Data:** block positions.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7600.
- **Acceptance:**
  - [ ] Only visible blocks draw.
  - [ ] Height stable.
  - [ ] No page spinner.
  - [ ] No double draw.
- **Test plan:** unit (draw set), integration (scroll).
- **Sources:** our design.
- **Baseline:** `[ ]` draw strategy unstated.
- **Arabic and RTL:** Not applicable.

### DSG-7603 Saving a page with many blocks

- **Parent / sub-features:** child of DSG-7600, children DSG-7603.1 (save), DSG-7603.2 (failure), DSG-7603.3 (limits)
- **What it does:** Keeps a save of a large page from losing the part that did not arrive.
- **Rules and edge cases:**
  - 1. A save writes the whole page in one request and states when it is done, without a progress bar.
  - 2. A save that fails leaves the page as the user left it and offers save again, and nothing is half written.
  - 3. The app never writes part of a page and reports success.
  - 4. A save on a large page takes the same path as a save on a small one, with no second code path.
  - 5. A test asserts a failed save writes nothing.
  - 6. A test asserts one request per save.
  - 7. A test asserts no partial write path exists.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** layout save.
- **Dependencies:** DSG-7600.
- **Acceptance:**
  - [ ] One request.
  - [ ] Failure writes nothing.
  - [ ] No partial success.
  - [ ] One code path.
- **Test plan:** unit (failure), integration (large save).
- **Sources:** our design.
- **Baseline:** `[ ]` save path unstated.
- **Arabic and RTL:** Not applicable.

### DSG-7604 What a large page does not promise

- **Parent / sub-features:** child of DSG-7600, children DSG-7604.1 (no upgrade), DSG-7604.2 (wording), DSG-7604.3 (limits)
- **What it does:** Keeps the app from selling a bigger page or warning a user about their own work.
- **Rules and edge cases:**
  - 1. No copy offers a larger page, a paid tier or a higher limit.
  - 2. No copy warns that a page is getting full or suggests splitting it.
  - 3. The app never splits a page on its own or suggests moving blocks elsewhere.
  - 4. The help states the block limit, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no upgrade string exists.
  - 7. A test asserts no split path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7600.
- **Acceptance:**
  - [ ] No upgrade offer.
  - [ ] No fullness warning.
  - [ ] No auto split.
  - [ ] Limit stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
