# 06.215 Page designer: a page with a very long title

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The title a page gives the browser's tab is DSG-11000, a page's own name in a list is DSG-13300, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-21500 A page with a very long title

- **Parent / sub-features:** child of DSG-13300, children DSG-21500.1 (the title), DSG-21500.2 (the reader), DSG-21500.3 (limits)
- **What it does:** Keeps a long title readable at the top of a page, and never lets it push the page's own content down the screen.
- **Rules and edge cases:**
  - 1. A title too long for one line wraps and the app never cuts it off with no sign that there is more.
  - 2. The app never shortens the title the page's owner typed and never stores a shortened copy.
  - 3. A title that fills the top of the screen keeps the page's first block reachable by scrolling.
  - 4. The app never makes the title's own size smaller on a page with a long one, on the rule in DSG-21000.
  - 5. A long title keeps its own words in the page's own history, on the rule in DSG-4300.
  - 6. The app never breaks a word across two lines to fit the title.
  - 7. The app never shows a long title differently to a guest, on the rule in DSG-21503.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page; states: short title, long title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's title; `apps/web/app/globals.css` for the title's own size.
- **Dependencies:** DSG-13300.
- **Acceptance:**
  - [ ] Wraps.
  - [ ] Words kept.
  - [ ] First block reachable.
  - [ ] No size change.
  - [ ] No broken word.
- **Test plan:** unit (title wrapping), manual script (open a page with a title of two hundred characters).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's title at commit 37105ab and no rule covers a long title at the top of a page.
- **Arabic and RTL:** A long title wraps from the edge the page's direction begins at and never breaks a word.

### DSG-21501 A long title in the page's own list

- **Parent / sub-features:** child of DSG-21500, children DSG-21501.1 (the list), DSG-21501.2 (the reader), DSG-21501.3 (limits)
- **What it does:** Keeps every page's row the same height when one title is long, and never hides the end of a title with no way to read it.
- **Rules and edge cases:**
  - 1. A long title takes two lines in the list and the app never lets one row grow taller than the rest.
  - 2. The app never shows a title cut at the second line without a sign that it continues.
  - 3. A reader who opens the page reads the whole title there.
  - 4. The app never shows the end of a long title in a tooltip the reader cannot reach on a phone.
  - 5. A title whose words are all long keeps the row's own height, on the rule in DSG-21500.
  - 6. The app never sorts the list by a shortened title.
  - 7. The app never shows the title's own length in the list.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page list; states: short title, long title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the title; `apps/web/app/globals.css` for the row's own height.
- **Dependencies:** DSG-21500.
- **Acceptance:**
  - [ ] Two lines at most.
  - [ ] Rows even.
  - [ ] Sign of more.
  - [ ] Whole title on the page.
  - [ ] Sort unchanged.
- **Test plan:** unit (row height), manual script (open a list with one very long title).
- **Sources:** our design.
- **Baseline:** no rule covers a long title in a page list at commit 37105ab.
- **Arabic and RTL:** The row follows the list's own direction.

### DSG-21502 A long title in a link to the page

- **Parent / sub-features:** child of DSG-21500, children DSG-21502.1 (the link), DSG-21502.2 (the reader), DSG-21502.3 (limits)
- **What it does:** Shows a long title whole inside a block that links to the page, and never lets the link break the block's own line.
- **Rules and edge cases:**
  - 1. A link that carries a page's long title shows it as one link and the app never splits it into two links, on the rule in DSG-6600.
  - 2. The app never cuts the title in a link to the first few words.
  - 3. A long title inside a block's own sentence wraps with the sentence and the app never puts it on a line of its own.
  - 4. The app never shows the page's address instead of a title too long for the block.
  - 5. A link whose target page is renamed shows the new title, on the rule in DSG-6800.
  - 6. The app never changes the block's own line breaks because the link is long.
  - 7. A reader who follows the link lands at the top of the page, on the rule in DSG-17100.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page; states: long title in a link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the title and the block.
- **Dependencies:** DSG-21500.
- **Acceptance:**
  - [ ] One link.
  - [ ] Whole title.
  - [ ] Wraps with the sentence.
  - [ ] Address not shown.
  - [ ] Rename followed.
- **Test plan:** unit (link with a long title), manual script (link to a page with a very long title).
- **Sources:** our design.
- **Baseline:** no rule covers a long title inside a link at commit 37105ab.
- **Arabic and RTL:** The link keeps the sentence's own direction.

### DSG-21503 A long title in a guest view

- **Parent / sub-features:** child of DSG-21500, children DSG-21503.1 (the guest), DSG-21503.2 (the title), DSG-21503.3 (limits)
- **What it does:** Shows a guest the whole title at the top of a shared page, and never trims it to fit the guest view's own header.
- **Rules and edge cases:**
  - 1. A guest sees the page's own title in full and the app never trims it for the guest view.
  - 2. The app never shows the owner's name in place of a title too long for the header.
  - 3. A long title never pushes the guest's own first block off the page.
  - 4. The app never shows the title differently to two guests.
  - 5. A title the owner changes while a guest reads shows the old title until the guest reloads, on the rule in DSG-18100.
  - 6. The app never counts a title as part of the page's own blocks.
  - 7. The app never shows the title's own length to the guest.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the guest view; states: long title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the title; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-21500.
- **Acceptance:**
  - [ ] Full title.
  - [ ] No owner name swap.
  - [ ] Blocks reachable.
  - [ ] Same for both guests.
  - [ ] Not counted as a block.
- **Test plan:** unit (guest header), manual script (open a guest link to a page with a long title).
- **Sources:** our design.
- **Baseline:** no rule covers a long title in a guest view at commit 37105ab.
- **Arabic and RTL:** The guest header follows the guest's own direction.

### DSG-21504 What a long title never does

- **Parent / sub-features:** child of DSG-21500, children DSG-21504.1 (the title), DSG-21504.2 (the page), DSG-21504.3 (limits)
- **What it does:** Keeps a title a name for the page, and never a thing that changes the page's own content or its address.
- **Rules and edge cases:**
  - 1. A long title never changes the page's own address, on the rule in DSG-10103.
  - 2. A long title never changes the page's own blocks, their order, or their own text.
  - 3. A long title never appears in a block's own count of words, on the rule in DSG-16104.
  - 4. A long title never changes the browser tab's own text beyond what fits there, on the rule in DSG-11000.
  - 5. A long title never changes the page's own place in a list, on the rule in DSG-13300.
  - 6. A long title never blocks a page from being shared, on the rule in DSG-18100.
  - 7. A long title never changes what a search inside the app finds, on the rule in DSG-21101.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page; states: any title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the title.
- **Dependencies:** DSG-21500.
- **Acceptance:**
  - [ ] Address unchanged.
  - [ ] Blocks untouched.
  - [ ] Count unchanged.
  - [ ] Place unchanged.
  - [ ] Sharing works.
- **Test plan:** unit (title has no other effect), manual script (rename a page to a very long title and open it).
- **Sources:** our design.
- **Baseline:** no rule covers what a long title never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
