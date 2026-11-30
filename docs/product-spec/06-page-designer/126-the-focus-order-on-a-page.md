# 06.126 Page designer: the order a page is read in

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's blocks are DSG-2000, its keyboard move is DSG-11700 and its direction rule is DSG-11200. No focus order module exists in the app at this commit.

### DSG-12700 The order a keyboard passes through a page

- **Parent / sub-features:** child of DSG-2000, children DSG-12700.1 (the order), DSG-12700.2 (the marks), DSG-12700.3 (limits)
- **What it does:** Lets a keyboard user pass a page's blocks in the order they are shown.
- **Rules and edge cases:**
  - 1. A keyboard passes blocks in the order the page shows them and the app never follows a stored order of its own.
  - 2. A block with a link takes one stop and the app never stops on each of its parts.
  - 3. A block with no control takes no stop and the app never focuses one to read it.
  - 4. The app never adds a stop for a spacer or a heading, on the rule in DSG-12503.
  - 5. Moving a block changes the order and the app never keeps the old one.
  - 6. The app never skips a block a user can act on.
  - 7. The app never shows a focus mark on a block that takes no stop.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, keyboard.
- **Repo placement:** page view.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Shown order followed.
  - [ ] One stop per link.
  - [ ] No stop on plain text.
  - [ ] Order follows a move.
  - [ ] No mark where there is no stop.
- **Test plan:** keyboard pass over a page with links, text and a spacer.
- **Sources:** our design.
- **Baseline:** `[ ]` no focus order module exists in the app at commit 37105ab.
- **Arabic and RTL:** The order follows the page's direction.

### DSG-12701 A block added while the page is open

- **Parent / sub-features:** child of DSG-12700, children DSG-12701.1 (the new block), DSG-12701.2 (the cursor), DSG-12701.3 (limits)
- **What it does:** Keeps a new block in the order without moving the user's own place.
- **Rules and edge cases:**
  - 1. A block added to a page takes its own place in the order and the app never puts it first.
  - 2. The app never moves the user's cursor because a block was added.
  - 3. A block added by a second editor joins the order and the app never takes the cursor from the first.
  - 4. The app never announces a new block to a screen reader without the user asking.
  - 5. A block added above the cursor does not change what the user is reading.
  - 6. The app never renumbers anything when a block is added.
  - 7. The app never scrolls the page because a block was added elsewhere.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12700.
- **Acceptance:**
  - [ ] Own place in the order.
  - [ ] Cursor kept.
  - [ ] Nothing announced.
  - [ ] Reading place kept.
  - [ ] No scroll.
- **Test plan:** unit (order after an insert), visual check of the cursor.
- **Sources:** our design.
- **Baseline:** `[ ]` no focus order module exists in the app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12702 A page read by a screen reader

- **Parent / sub-features:** child of DSG-12700, children DSG-12702.1 (the reading), DSG-12702.2 (the blocks), DSG-12702.3 (limits)
- **What it does:** Keeps a screen reader on the page's words and off the app's own controls.
- **Rules and edge cases:**
  - 1. A screen reader reads the page's blocks in order and the app never reads its own editing controls with them.
  - 2. A heading is read as a heading and the app never reads it as plain text.
  - 3. A table is read row by row with its own headers, on the rule in DSG-3500.
  - 4. The app never reads a block's own settings out on the page.
  - 5. A block in Arabic is read in its own direction, on the rule in DSG-11200.
  - 6. The app never reads a spacer, on the rule in DSG-12503.
  - 7. The app never reads a page's name twice in a row.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, screen reader.
- **Repo placement:** page view.
- **Dependencies:** DSG-12700.
- **Acceptance:**
  - [ ] Blocks in order.
  - [ ] Heading read as heading.
  - [ ] Table headers read.
  - [ ] No settings read.
  - [ ] Direction kept.
- **Test plan:** screen reader pass over a page with a heading, a table and a spacer.
- **Sources:** our design.
- **Baseline:** `[ ]` no focus order module exists in the app at commit 37105ab.
- **Arabic and RTL:** This entry covers the direction case.

### DSG-12703 A page with a block the user cannot see

- **Parent / sub-features:** child of DSG-12700, children DSG-12703.1 (the stop), DSG-12703.2 (the words), DSG-12703.3 (limits)
- **What it does:** Keeps a hidden block out of the order without leaving a silent gap.
- **Rules and edge cases:**
  - 1. A block the page does not show takes no stop and the app never focuses it.
  - 2. The app never reads a hidden block and never announces that something is hidden.
  - 3. A block that becomes visible takes its place in the order at once.
  - 4. The app never keeps a stop for a block that is gone.
  - 5. A page whose blocks are all hidden shows one line and the app never shows an empty page.
  - 6. The app never counts hidden blocks.
  - 7. The app never tells a reader that a page holds more than it shows.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12700.
- **Acceptance:**
  - [ ] No stop on a hidden block.
  - [ ] Nothing announced.
  - [ ] Visible blocks take their place.
  - [ ] No stale stop.
  - [ ] No counts.
- **Test plan:** unit (order with a hidden block), screen reader pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no focus order module exists in the app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12704 What the order never does

- **Parent / sub-features:** child of DSG-12700, children DSG-12704.1 (no stored order), DSG-12704.2 (no counts), DSG-12704.3 (limits)
- **What it does:** Keeps the order worked out from the page each time rather than stored beside it.
- **Rules and edge cases:**
  - 1. The app never stores a focus order with a page and never keeps one beside its blocks.
  - 2. The app never lets a user set a focus order by hand.
  - 3. The app never counts stops on a page and never shows one.
  - 4. The app never sends a focus order with a shared page.
  - 5. The app never keeps the order from a page that was open before.
  - 6. The app never reorders blocks to make the order simpler.
  - 7. The help states in one sentence that a page is read in the order it is shown.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12700.
- **Acceptance:**
  - [ ] No stored order.
  - [ ] Nothing set by hand.
  - [ ] No counts.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (page values carry no order).
- **Sources:** our design.
- **Baseline:** `[ ]` no focus order module exists in the app at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
