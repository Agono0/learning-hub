# 06.344 Page designer: a block the user repeats at the foot of every page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose own blocks the user reorders is DSG-25500, a block the user pins while a reader scrolls is DSG-31500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34400 A block the user repeats at the foot of every page

- **Parent / sub-features:** child of DSG-25500, children DSG-34400.1 (the footer), DSG-34400.2 (the reader), DSG-34400.3 (limits)
- **What it does:** Shows one block of the user's own at the foot of every page they share, and never adds it to the pages' own blocks.
- **Rules and edge cases:**
  - 1. A user repeats one of their own blocks at the foot of every page, on the rule in DSG-25500.
  - 2. The app never adds that block to a page's own blocks, on the rule in DSG-34404.
  - 3. A user who sets it sees which block is the foot in plain words, on the rule in DSG-34400.
  - 4. The app never changes a page's own blocks for the foot, on the rule in DSG-34400.
  - 5. A reader sees the same foot on every page, on the rule in DSG-34402.
  - 6. The app never counts the foot as a block of each page, on the rule in DSG-34404.
  - 7. A user who changes the foot block sees the change on every page at once, on the rule in DSG-34401.
- **Data:** the user's own foot block.
- **API and events:** none.
- **UI:** the settings; states: foot set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-25500.
- **Acceptance:**
  - [ ] Foot on every page.
  - [ ] Pages' blocks kept.
  - [ ] Block named.
  - [ ] Same on each.
  - [ ] One change everywhere.
- **Test plan:** unit (foot path), manual script (set a foot and open three pages).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a repeated foot block.
- **Arabic and RTL:** The foot follows each page's own direction.

### DSG-34401 A page the user wants without the foot

- **Parent / sub-features:** child of DSG-34400, children DSG-34401.1 (the exception), DSG-34401.2 (the reader), DSG-34401.3 (limits)
- **What it does:** Lets the user leave the foot off one page, and never shows it on a page they left it off.
- **Rules and edge cases:**
  - 1. A user leaves the foot off one page, on the rule in DSG-25500.
  - 2. The app never shows the foot on a page the user left it off, on the rule in DSG-34404.
  - 3. A user who leaves it off sees one plain line on that page, on the rule in DSG-34401.
  - 4. The app never changes the page's own blocks for the exception, on the rule in DSG-34401.
  - 5. A reader of that page sees no foot, on the rule in DSG-34400.
  - 6. The app never counts the exception as a deleted foot, on the rule in DSG-34404.
  - 7. A user who puts it back sees the foot return at once, on the rule in DSG-34401.
- **Data:** the user's own foot block.
- **API and events:** none.
- **UI:** the page; states: no foot here.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-34400.
- **Acceptance:**
  - [ ] Foot off one page.
  - [ ] Nothing shown there.
  - [ ] Line shown.
  - [ ] Blocks kept.
  - [ ] Putting it back works.
- **Test plan:** unit (exception path), manual script (leave the foot off one of three pages).
- **Sources:** our design.
- **Baseline:** no rule covers a page without the repeated foot at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34402 A foot block a reader can use

- **Parent / sub-features:** child of DSG-34400, children DSG-34402.1 (the link), DSG-34402.2 (the reader), DSG-34402.3 (limits)
- **What it does:** Lets a foot block hold a way for a reader to reach the user, and never shows a reader's own details to other readers through it.
- **Rules and edge cases:**
  - 1. A foot block holds a way for a reader to reach the user, on the rule in DSG-25500.
  - 2. The app never shows one reader's own details to another through the foot, on the rule in DSG-34404.
  - 3. A reader who taps it sees the user's own words as set, on the rule in DSG-34402.
  - 4. The app never changes a reader's own message in the foot, on the rule in DSG-34402.
  - 5. A user who reads it sees the same foot on every page, on the rule in DSG-34400.
  - 6. The app never counts a tap on the foot as a visit to the page, on the rule in DSG-34404.
  - 7. A user who changes the words sees them on every page, on the rule in DSG-34402.
- **Data:** the user's own foot block.
- **API and events:** none.
- **UI:** the page; states: foot with a way to reach.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-34400.
- **Acceptance:**
  - [ ] Foot usable.
  - [ ] Nothing of one reader to another.
  - [ ] Words as set.
  - [ ] Same on each page.
  - [ ] Words change everywhere.
- **Test plan:** unit (link path), manual script (tap the foot on two pages).
- **Sources:** our design.
- **Baseline:** no rule covers a foot block a reader can use at commit 37105ab.
- **Arabic and RTL:** The words read in the reader's own direction.

### DSG-34403 A foot printed on paper

- **Parent / sub-features:** child of DSG-34400, children DSG-34403.1 (the print), DSG-34403.2 (the reader), DSG-34403.3 (limits)
- **What it does:** Prints the foot once at the end of a printed page, and never prints it in the middle of the sheets.
- **Rules and edge cases:**
  - 1. A printed page shows the foot once at its end, on the rule in DSG-25500.
  - 2. The app never prints the foot in the middle of a page, on the rule in DSG-34404.
  - 3. A user who prints sees the foot at the end, on the rule in DSG-34403.
  - 4. The app never changes the foot's own words for a print, on the rule in DSG-34403.
  - 5. A reader who reads the sheets sees the foot once, on the rule in DSG-34400.
  - 6. The app never counts a printed foot as a block, on the rule in DSG-34404.
  - 7. A user who prints a page without the foot sees none, on the rule in DSG-34403.
- **Data:** the user's own foot block.
- **API and events:** none.
- **UI:** the print preview; states: foot at the end.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-34400.
- **Acceptance:**
  - [ ] Once at the end.
  - [ ] Never in the middle.
  - [ ] Shown there.
  - [ ] Words kept.
  - [ ] Exception respected.
- **Test plan:** unit (print path), manual script (print a page with the foot).
- **Sources:** our design.
- **Baseline:** no rule covers a foot printed on paper at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-34404 What a foot block never changes

- **Parent / sub-features:** child of DSG-34400, children DSG-34404.1 (the limits), DSG-34404.2 (the reader), DSG-34404.3 (limits)
- **What it does:** Keeps a foot a mark at the end of the user's pages, and never a change to those pages, their readers or their own blocks.
- **Rules and edge cases:**
  - 1. A foot never changes a page's own blocks, on the rule in DSG-34404.
  - 2. A foot never changes a page's own outline, on the rule in DSG-34404.
  - 3. A foot never changes who can read a page, on the rule in DSG-34404.
  - 4. A foot never changes what a search finds in a page, on the rule in DSG-27900.
  - 5. A foot never changes a reader's own notes or ticks, on the rule in DSG-34404.
  - 6. A foot never changes another person's own pages, on the rule in DSG-34404.
  - 7. A foot never changes what the app stores about a reader, on the rule in DSG-34404.
- **Data:** none.
- **API and events:** none.
- **UI:** the settings; states: any foot.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-34400.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Outline kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Others' pages kept.
- **Test plan:** unit (no stored change), manual script (set and clear a foot and compare a page).
- **Sources:** our design.
- **Baseline:** no rule covers what a foot block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
