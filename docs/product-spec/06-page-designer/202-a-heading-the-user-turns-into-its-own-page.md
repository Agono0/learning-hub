# 06.202 Page designer: a heading the user turns into its own page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Pages and blocks are stored through `packages/db/src/repos/canvas.ts`, the heading outline is DSG-14500, and section numbering is DSG-19800.

### DSG-20200 A heading the user turns into its own page

- **Parent / sub-features:** child of DSG-14500, children DSG-20200.1 (the split), DSG-20200.2 (the new page), DSG-20200.3 (limits)
- **What it does:** Moves a heading and the blocks under it onto a page of their own, and leaves a link in their place on the page they came from.
- **Rules and edge cases:**
  - 1. The new page holds the heading and every block under it up to the next heading of the same level and the app never takes a block from under another heading.
  - 2. The page the blocks came from keeps a link where the heading was and the app never leaves a silent gap.
  - 3. The new page's name is the heading's own words and the app never asks the user to type a name first.
  - 4. The app never changes the heading's level on the new page, on the rule in DSG-14500.
  - 5. The blocks keep their own order and their own settings and the app never re-lays them out on the new page.
  - 6. The app never copies the blocks and leaves them on both pages, because that would make two copies of one text.
  - 7. The new page belongs to the same board and the same owner and the app never moves it anywhere else.
- **Data:** the blocks moved and the link left behind.
- **API and events:** none.
- **UI:** the heading's own menu; states: before the split, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for pages and blocks.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Right blocks moved.
  - [ ] Link left behind.
  - [ ] Name from the heading.
  - [ ] Level kept.
  - [ ] One copy only.
- **Test plan:** unit (block range under a heading), manual script (split a section and open both pages).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds pages and blocks at commit 37105ab and no rule covers splitting a heading onto a new page.
- **Arabic and RTL:** The new page's name keeps the heading's own direction.

### DSG-20201 The blocks under the heading

- **Parent / sub-features:** child of DSG-20200, children DSG-20201.1 (the blocks), DSG-20201.2 (the reader), DSG-20201.3 (limits)
- **What it does:** Keeps a block that sat under a lower heading where it was, so a split never carries a subsection away from its own page.
- **Rules and edge cases:**
  - 1. A block under a lower heading stays on the page the user split from and the app never moves it with the higher heading.
  - 2. A lower heading and its blocks stay together and the app never moves the heading without them.
  - 3. The app never moves a block that sits above the heading.
  - 4. A block the user hid under the heading moves with it and the app never leaves it behind, on the rule in DSG-14100.
  - 5. A comment on a moved block moves with it and the app never leaves the comment on the old page.
  - 6. The app never renumbers the sections on either page until the split is done, on the rule in DSG-19801.
  - 7. A page that would be left with no blocks keeps its own empty state and the app never deletes it.
- **Data:** each block's own place under the headings.
- **API and events:** none.
- **UI:** the page; states: one section, split.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for pages and blocks.
- **Dependencies:** DSG-20200, DSG-14500.
- **Acceptance:**
  - [ ] Lower sections stay.
  - [ ] Hidden block moves.
  - [ ] Comment moves.
  - [ ] No early renumbering.
  - [ ] Old page kept.
- **Test plan:** unit (block range with a lower heading), manual script (split a section that holds a subsection).
- **Sources:** our design.
- **Baseline:** no rule covers the blocks under a split heading at commit 37105ab; blocks are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20202 A link that pointed at the heading

- **Parent / sub-features:** child of DSG-20200, children DSG-20202.1 (the link), DSG-20202.2 (the reader), DSG-20202.3 (limits)
- **What it does:** Keeps a link that pointed at a split heading working, and sends the reader to the new page.
- **Rules and edge cases:**
  - 1. A link made before the split opens the new page at the heading and the app never opens the old page at the link left behind.
  - 2. The link left on the old page opens the new page at the heading and the app never opens the top of the new page.
  - 3. The app never changes the link's own words when the heading moves.
  - 4. A link on a page the reader may not open stays quiet, on the rule in DSG-20101.
  - 5. A link inside a block that moved with the heading keeps working, on the rule in DSG-17100.
  - 6. The app never makes the reader follow two links to reach the heading.
  - 7. A link the user typed by hand into a block's text is not rewritten and the app never edits the user's own words.
- **Data:** the link and the heading it points at.
- **API and events:** none.
- **UI:** the page; states: link before the split, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the links between pages.
- **Dependencies:** DSG-20200.
- **Acceptance:**
  - [ ] Old link reaches the heading.
  - [ ] Link on the old page works.
  - [ ] Words kept.
  - [ ] One hop only.
  - [ ] Typed links untouched.
- **Test plan:** unit (link after a split), manual script (follow an old link after splitting a section).
- **Sources:** our design.
- **Baseline:** no rule covers a link after a heading moves at commit 37105ab; links are stored with the blocks in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The link's own words keep their direction.

### DSG-20203 Turning the new page back into a heading

- **Parent / sub-features:** child of DSG-20200, children DSG-20203.1 (the undo), DSG-20203.2 (the reader), DSG-20203.3 (limits)
- **What it does:** Puts a split page's blocks back under the heading on the page they came from, in the place they left.
- **Rules and edge cases:**
  - 1. The blocks go back under the heading in their own order and the app never appends them at the end of the page.
  - 2. The link left behind is removed and the app never leaves it pointing at a page that no longer exists.
  - 3. The app never keeps the emptied page behind and never leaves it in the board's list.
  - 4. A block the user changed on the new page comes back with that change and the app never restores the older text.
  - 5. A comment made on the new page comes back with its block.
  - 6. The app never asks the user to confirm the change of place.
  - 7. The return is one step the user can undo again, and the app splits the section a second time.
- **Data:** the blocks and the place they left.
- **API and events:** none.
- **UI:** the new page's own menu; states: split page, heading again.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for pages and blocks.
- **Dependencies:** DSG-20200, DSG-20202.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Link removed.
  - [ ] Emptied page gone.
  - [ ] Later changes kept.
  - [ ] Nothing asked.
- **Test plan:** unit (return path), manual script (split a section, change a block, return it).
- **Sources:** our design.
- **Baseline:** no rule covers putting a split page back at commit 37105ab; pages live in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20204 The new page's name

- **Parent / sub-features:** child of DSG-20200, children DSG-20204.1 (the name), DSG-20204.2 (the guest), DSG-20204.3 (limits)
- **What it does:** Gives a split page the heading's own words as its name, and keeps the name when the user edits the heading on the new page.
- **Rules and edge cases:**
  - 1. The new page's name is the heading's words at the moment of the split and the app never leaves the page unnamed.
  - 2. A user who edits the heading on the new page does not rename the page, and the app never keeps the two tied together.
  - 3. The app never adds the old page's name to the new page's name.
  - 4. A heading in another script gives a name in that script and the app never transliterates it, on the rule in DSG-19600.
  - 5. A guest who opens the new page sees the name the owner gave it, on the rule in DSG-19600.
  - 6. A page whose name the user clears falls back to the plain label, on the rule in DSG-19604.
  - 7. The app never makes the new page's link from the heading's words after the name changes, on the rule in DSG-19602.
- **Data:** the new page's own name.
- **API and events:** none.
- **UI:** the new page's heading; states: named, cleared.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page's name.
- **Dependencies:** DSG-20200, DSG-19600.
- **Acceptance:**
  - [ ] Heading's words used.
  - [ ] Later edits do not rename.
  - [ ] Script kept.
  - [ ] Guest sees it.
  - [ ] Link stable.
- **Test plan:** unit (name from the heading), manual script (split a section and edit the new page's heading).
- **Sources:** our design.
- **Baseline:** no rule covers the name a split page takes at commit 37105ab; the page's name is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The name keeps the heading's own direction and script.
