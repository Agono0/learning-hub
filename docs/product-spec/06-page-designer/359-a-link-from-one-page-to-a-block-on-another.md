# 06.359 Page designer: a link from one page to a block on another

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Links that point nowhere are DSG-32600, a heading a reader can link to is DSG-33600, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35900 A link from one page to a block on another

- **Parent / sub-features:** child of DSG-32600, children DSG-35900.1 (the link), DSG-35900.2 (the user), DSG-35900.3 (limits)
- **What it does:** Sends a reader from one page to a named block on another, and never lands them at the top of the wrong page.
- **Rules and edge cases:**
  - 1. A user links a word to a block on another page, on the rule in DSG-32600.
  - 2. The app never lands a reader at the top of the wrong page, on the rule in DSG-35904.
  - 3. A user who links sees which page and block it goes to, on the rule in DSG-35900.
  - 4. The app never changes the linked words, on the rule in DSG-35900.
  - 5. A reader who follows it sees that block in place, on the rule in DSG-35902.
  - 6. The app never counts the link as a copy of the block, on the rule in DSG-35904.
  - 7. A user who takes the link off sees the words as plain text, on the rule in DSG-35901.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the block editor; states: link set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-32600.
- **Acceptance:**
  - [ ] Link works.
  - [ ] Lands on the block.
  - [ ] Target shown.
  - [ ] Words kept.
  - [ ] Link removable.
- **Test plan:** unit (link path), manual script (link to a block on a second page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores pages at commit 37105ab and no rule covers a link to a block on another page.
- **Arabic and RTL:** The words and the landing sit at the reader's own starting edge.

### DSG-35901 A link to a block the user later deletes

- **Parent / sub-features:** child of DSG-35900, children DSG-35901.1 (the deletion), DSG-35901.2 (the user), DSG-35901.3 (limits)
- **What it does:** Says plainly when a link's own block is gone, and never sends a reader to a page with nothing at the end of it.
- **Rules and edge cases:**
  - 1. A link whose block is gone says so in plain words, on the rule in DSG-32600.
  - 2. The app never sends a reader to a page with nothing to land on, on the rule in DSG-35904.
  - 3. A user who deletes a linked block sees the links that pointed to it, on the rule in DSG-35901.
  - 4. The app never changes the linked words for the deletion, on the rule in DSG-35901.
  - 5. A reader who follows it sees the other page from its top, with one plain line, on the rule in DSG-35900.
  - 6. The app never counts a broken link as a deleted page, on the rule in DSG-35904.
  - 7. A user who links it to another block sees it work again, on the rule in DSG-35901.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the block editor; states: target gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No dead landing.
  - [ ] Links listed.
  - [ ] Words kept.
  - [ ] Relinking works.
- **Test plan:** unit (deletion path), manual script (delete a linked block and follow the link).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a block later deleted at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-35902 A link to a block on a page a reader cannot open

- **Parent / sub-features:** child of DSG-35900, children DSG-35902.1 (the closed page), DSG-35902.2 (the reader), DSG-35902.3 (limits)
- **What it does:** Says plainly that the other page is not open to a reader, and never shows them a block they were not given.
- **Rules and edge cases:**
  - 1. A link to a page a reader cannot open says so in plain words, on the rule in DSG-32600.
  - 2. The app never shows a block from a page the reader was not given, on the rule in DSG-35904.
  - 3. A reader who follows it sees one plain line and stays where they were, on the rule in DSG-35902.
  - 4. The app never changes the reader's own place in the page, on the rule in DSG-35902.
  - 5. A user who shares the other page sees the link work for that reader, on the rule in DSG-35900.
  - 6. The app never counts the closed page as a missing one, on the rule in DSG-35904.
  - 7. A reader who asks the user sees the way to do that, on the rule in DSG-35902.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: closed target.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing shown from it.
  - [ ] Reader stays put.
  - [ ] Place kept.
  - [ ] Sharing opens it.
- **Test plan:** unit (closed path), manual script (follow a link to a page not shared).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a page a reader cannot open at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-35903 A link the user copies to a printed sheet

- **Parent / sub-features:** child of DSG-35900, children DSG-35903.1 (the sheet), DSG-35903.2 (the user), DSG-35903.3 (limits)
- **What it does:** Prints a link's own words with a plain address a reader can type, and never prints a link nobody can follow.
- **Rules and edge cases:**
  - 1. A printed link keeps its words and carries a plain address, on the rule in DSG-32700.
  - 2. The app never prints a link nobody can follow, on the rule in DSG-35904.
  - 3. A user who prints sees the address beside the words, on the rule in DSG-35903.
  - 4. The app never changes the linked words for the sheet, on the rule in DSG-35903.
  - 5. A reader who types the address sees the block, on the rule in DSG-35900.
  - 6. The app never counts the address as a second link, on the rule in DSG-35904.
  - 7. A user who prints a page with many links sees each address with its words, on the rule in DSG-35903.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the print preview; states: link printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35900.
- **Acceptance:**
  - [ ] Words printed.
  - [ ] Address printed.
  - [ ] Nothing unfollowable.
  - [ ] Words kept.
  - [ ] Typing works.
- **Test plan:** unit (print path), manual script (print a page with a link).
- **Sources:** our design.
- **Baseline:** no rule covers a link printed on a sheet at commit 37105ab.
- **Arabic and RTL:** The address reads in the reader's own direction and never reverses.

### DSG-35904 What a link never changes

- **Parent / sub-features:** child of DSG-35900, children DSG-35904.1 (the limits), DSG-35904.2 (the user), DSG-35904.3 (limits)
- **What it does:** Keeps a link a way to reach a block, and never a change to either page's own blocks or words.
- **Rules and edge cases:**
  - 1. A link never changes the page's own words around it, on the rule in DSG-35904.
  - 2. A link never changes the other page's own blocks, on the rule in DSG-35904.
  - 3. A link never changes the other page's own order, on the rule in DSG-35904.
  - 4. A link never changes the page's own name or address, on the rule in DSG-35904.
  - 5. A link never changes what a reader's own search finds, on the rule in DSG-35904.
  - 6. A link never changes the page's own tokens, on the rule in DSG-28200.
  - 7. A link never changes who can open the other page, on the rule in DSG-35904.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35900.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Other page kept.
  - [ ] Order kept.
  - [ ] Address kept.
  - [ ] Access kept.
- **Test plan:** unit (no stored change), manual script (add a link and compare both pages).
- **Sources:** our design.
- **Baseline:** no rule covers what a link never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
