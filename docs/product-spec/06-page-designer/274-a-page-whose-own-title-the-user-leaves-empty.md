# 06.274 Page designer: a page whose own title the user leaves empty

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two pages with the same name is DSG-23900, the page list grouped is DSG-20200, and page titles live in `packages/db/src/repos/canvas.ts`.

### DSG-27400 A page whose own title the user leaves empty

- **Parent / sub-features:** child of DSG-23900, children DSG-27400.1 (the empty title), DSG-27400.2 (the user), DSG-27400.3 (limits)
- **What it does:** Keeps a page with no title and shows it in the page list with the words the app uses for one, and never invents a title for it.
- **Rules and edge cases:**
  - 1. A page with no title is listed with a plain label that says it has none, on the rule in DSG-20200.
  - 2. The app never invents a title from the page's own first block, on the rule in DSG-27404.
  - 3. A user who clears a page's title sees the plain label at once, on the rule in DSG-27400.
  - 4. The app never refuses a page because its title is empty, on the rule in DSG-27404.
  - 5. A user who opens a page with no title sees the title field empty and ready, on the rule in DSG-27400.
  - 6. The app never counts an empty title as a duplicate name, on the rule in DSG-23900.
  - 7. A user who gives the page a title later sees the list change with it, on the rule in DSG-27400.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page list; states: no title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-23900.
- **Acceptance:**
  - [ ] Plain label shown.
  - [ ] Nothing invented.
  - [ ] Page not refused.
  - [ ] Field empty and ready.
  - [ ] Not a duplicate.
- **Test plan:** unit (empty title path), manual script (clear a page's title and read the list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own title at commit 37105ab and no rule covers an empty one.
- **Arabic and RTL:** The plain label reads in the app's own language and direction, whatever direction the page's text takes.

### DSG-27401 A page with no title that a guest opens

- **Parent / sub-features:** child of DSG-27400, children DSG-27401.1 (the guest), DSG-27401.2 (the user), DSG-27401.3 (limits)
- **What it does:** Shows a guest a page with no title without a heading, and never shows them the app's own label for one.
- **Rules and edge cases:**
  - 1. A guest opening a page with no title sees the page's blocks and no heading, on the rule in DSG-27400.
  - 2. The app never shows a guest the label the owner's list uses, on the rule in DSG-27404.
  - 3. A guest who opens such a page sees the browser's own tab read the app's name, on the rule in DSG-27401.
  - 4. The app never puts the first block's words in the tab in place of a title, on the rule in DSG-27404.
  - 5. A user who shares a page with no title sees the share text carry the page's own link only, on the rule in DSG-27401.
  - 6. The app never blocks a share because the title is empty, on the rule in DSG-27400.
  - 7. A guest who opens the page after the user adds a title sees the heading then, on the rule in DSG-27401.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the guest view; states: no title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-27400.
- **Acceptance:**
  - [ ] No heading.
  - [ ] Owner label not shown.
  - [ ] Tab reads the app's name.
  - [ ] Share works.
  - [ ] Heading after a title is added.
- **Test plan:** unit (guest path), manual script (share a page with no title and open it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a page with no title that a guest opens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27402 Two pages with no title

- **Parent / sub-features:** child of DSG-27400, children DSG-27402.1 (the pair), DSG-27402.2 (the user), DSG-27402.3 (limits)
- **What it does:** Keeps two pages with no title apart in the list, and never merges them or renames either.
- **Rules and edge cases:**
  - 1. Two pages with no title are listed as two entries, on the rule in DSG-23900.
  - 2. The app never merges two pages because neither has a title, on the rule in DSG-27404.
  - 3. A user who looks at the two entries sees each one's own date and owner, on the rule in DSG-27402.
  - 4. The app never numbers the two pages to tell them apart, on the rule in DSG-27404.
  - 5. A user who opens one of them sees the page they chose, on the rule in DSG-27402.
  - 6. The app never renames either page to settle the pair, on the rule in DSG-27400.
  - 7. A user who titles one of them sees the pair become a titled page and an untitled one, on the rule in DSG-27402.
- **Data:** the pages' own titles and dates.
- **API and events:** none.
- **UI:** the page list; states: two untitled pages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-27400.
- **Acceptance:**
  - [ ] Two entries.
  - [ ] Nothing merged.
  - [ ] Dates and owners shown.
  - [ ] No numbering.
  - [ ] Chosen page opens.
- **Test plan:** unit (pair path), manual script (create two pages with no title and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers two pages with no title at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27403 A title the user clears after sharing

- **Parent / sub-features:** child of DSG-27400, children DSG-27403.1 (the clear), DSG-27403.2 (the user), DSG-27403.3 (limits)
- **What it does:** Clears a shared page's title without breaking the links people already hold, and never changes what a guest sees besides the heading.
- **Rules and edge cases:**
  - 1. Clearing a title leaves every guest link working, on the rule in DSG-27400.
  - 2. The app never changes a guest link because the title was cleared, on the rule in DSG-27404.
  - 3. A user who clears a title sees the page's own heading gone for guests, on the rule in DSG-27403.
  - 4. The app never tells a guest the page lost its title, on the rule in DSG-27403.
  - 5. A user who clears a title and gives it back sees the same heading as before, on the rule in DSG-27400.
  - 6. The app never counts the clear as a new share, on the rule in DSG-27404.
  - 7. A guest who has the page open sees the heading go without a reload, on the rule in DSG-27403.
- **Data:** the page's own title and its links.
- **API and events:** none.
- **UI:** the page; states: title cleared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-27400.
- **Acceptance:**
  - [ ] Links keep working.
  - [ ] Heading gone for guests.
  - [ ] No notice to guests.
  - [ ] Title back works.
  - [ ] No new share counted.
- **Test plan:** unit (clear path), manual script (clear a shared page's title and open its link).
- **Sources:** our design.
- **Baseline:** no rule covers a title the user clears after sharing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27404 What an empty title never changes

- **Parent / sub-features:** child of DSG-27400, children DSG-27404.1 (the limits), DSG-27404.2 (the user), DSG-27404.3 (limits)
- **What it does:** Keeps a title a label, and never a change to the page's own blocks, its reach, or the way the page is found.
- **Rules and edge cases:**
  - 1. An empty title never changes the page's own blocks or their order, on the rule in DSG-27400.
  - 2. An empty title never changes who can open the page, on the rule in DSG-27403.
  - 3. An empty title never changes the page's own place in the list beyond its label, on the rule in DSG-20200.
  - 4. An empty title never changes the page's own history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. An empty title never changes what a search for the page's old title finds, on the rule in DSG-27404.
  - 6. An empty title never changes the page's own cover or its style, on the rule in DSG-27400.
  - 7. An empty title never changes another page's own title, on the rule in DSG-27402.
- **Data:** none.
- **API and events:** none.
- **UI:** the page list; states: any empty title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-27400.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Reach kept.
  - [ ] List place kept.
  - [ ] History kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the title), manual script (clear a title and compare the page and the list).
- **Sources:** our design.
- **Baseline:** no rule covers what an empty title never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
