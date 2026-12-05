# 06.372 Page designer: a page whose links the user checks

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A link from one page to a block on another is DSG-35900, a page shared for a few days is DSG-31300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37200 A page whose links the user checks

- **Parent / sub-features:** child of DSG-35900, children DSG-37200.1 (the check), DSG-37200.2 (the user), DSG-37200.3 (limits)
- **What it does:** Checks every link on a page and says which ones lead nowhere, and never follows a link to a page the user may not open.
- **Rules and edge cases:**
  - 1. A user checks every link on a page, on the rule in DSG-35900.
  - 2. The app never follows a link into a page the user may not open, on the rule in DSG-37204.
  - 3. A user who checks sees each dead link named, on the rule in DSG-37200.
  - 4. The app never changes the page's own links for the check, on the rule in DSG-37200.
  - 5. A reader who looks sees the same links as before, on the rule in DSG-37202.
  - 6. The app never counts a dead link as a deleted block, on the rule in DSG-37204.
  - 7. A user who fixes one sees it pass on the next check, on the rule in DSG-37201.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the link check; states: results listed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35900.
- **Acceptance:**
  - [ ] Every link checked.
  - [ ] Nothing followed into private pages.
  - [ ] Dead links named.
  - [ ] Links kept.
  - [ ] Fixed link passes.
- **Test plan:** unit (check path), manual script (break a link and run the check).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers checking a page's links.
- **Arabic and RTL:** The results read in the user's own direction.

### DSG-37201 A link that leads to a page shared for a few days

- **Parent / sub-features:** child of DSG-37200, children DSG-37201.1 (the shared page), DSG-37201.2 (the user), DSG-37201.3 (limits)
- **What it does:** Marks a link to a page whose sharing days have ended, and never counts it as a broken link while the days still run.
- **Rules and edge cases:**
  - 1. A link to a page whose days ended is marked, on the rule in DSG-31300.
  - 2. The app never marks a link broken while its sharing days run, on the rule in DSG-37204.
  - 3. A user who checks sees the last day named, on the rule in DSG-37201.
  - 4. The app never changes the page's own links for the mark, on the rule in DSG-37201.
  - 5. A reader who follows it during the days reaches the page, on the rule in DSG-37200.
  - 6. The app never counts the ended days as a fault in the user, on the rule in DSG-37204.
  - 7. A user who shares again sees the link work, on the rule in DSG-37201.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the link check; states: shared page ending.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37200.
- **Acceptance:**
  - [ ] Marked after the days.
  - [ ] Nothing marked early.
  - [ ] Last day shown.
  - [ ] Links kept.
  - [ ] Sharing again works.
- **Test plan:** unit (days path), manual script (link to a page shared for a day and check after).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a page whose sharing days ended at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37202 A link that points at a block the user moved

- **Parent / sub-features:** child of DSG-37200, children DSG-37202.1 (the move), DSG-37202.2 (the user), DSG-37202.3 (limits)
- **What it does:** Keeps a link working when its block moves on the page, and never lands a reader at the top of the page instead.
- **Rules and edge cases:**
  - 1. A link keeps working when its block moves, on the rule in DSG-35900.
  - 2. The app never lands a reader at the top of the page instead, on the rule in DSG-37204.
  - 3. A user who moves a block sees the link still named, on the rule in DSG-37202.
  - 4. The app never changes the link's own words for the move, on the rule in DSG-37202.
  - 5. A reader who follows it sees the block in its new place, on the rule in DSG-37200.
  - 6. The app never counts the move as a broken link, on the rule in DSG-37204.
  - 7. A user who deletes the block sees the link marked, on the rule in DSG-37202.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the link check; states: block moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37200.
- **Acceptance:**
  - [ ] Link still works.
  - [ ] No landing at the top.
  - [ ] Link named.
  - [ ] Words kept.
  - [ ] Deleted block marked.
- **Test plan:** unit (move path), manual script (move a linked block and follow the link).
- **Sources:** our design.
- **Baseline:** no rule covers a link whose block moves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37203 A link a reader reports as broken

- **Parent / sub-features:** child of DSG-37200, children DSG-37203.1 (the report), DSG-37203.2 (the reader), DSG-37203.3 (limits)
- **What it does:** Adds a reader's report to the page's own link check, and never shows the reader who else reported it.
- **Rules and edge cases:**
  - 1. A reader's report joins the page's own link check, on the rule in DSG-35900.
  - 2. The app never shows a reader who else reported a link, on the rule in DSG-37204.
  - 3. A reader who reports sees one plain line of thanks, on the rule in DSG-37203.
  - 4. The app never changes the page's own links for the report, on the rule in DSG-37203.
  - 5. A user who checks sees the report beside the link, on the rule in DSG-37200.
  - 6. The app never counts the report as a review, on the rule in DSG-37204.
  - 7. A user who fixes the link sees the report closed, on the rule in DSG-37203.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: link reported.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37200.
- **Acceptance:**
  - [ ] Report lands in the check.
  - [ ] Nobody named.
  - [ ] Thanks shown.
  - [ ] Links kept.
  - [ ] Report closes.
- **Test plan:** unit (report path), manual script (report a broken link and run the check).
- **Sources:** our design.
- **Baseline:** no rule covers a link a reader reports as broken at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-37204 What a link check never changes

- **Parent / sub-features:** child of DSG-37200, children DSG-37204.1 (the limits), DSG-37204.2 (the user), DSG-37204.3 (limits)
- **What it does:** Keeps a link check a read of a page's links, and never a change to the page, its sharing or another page.
- **Rules and edge cases:**
  - 1. A link check never changes the page's own links, on the rule in DSG-37204.
  - 2. A link check never changes the page's own words, on the rule in DSG-37204.
  - 3. A link check never changes who can open a page it looks at, on the rule in DSG-37204.
  - 4. A link check never changes another page's own sharing days, on the rule in DSG-31300.
  - 5. A link check never changes the page's own tokens, on the rule in DSG-28200.
  - 6. A link check never changes what a reader's own search finds, on the rule in DSG-37204.
  - 7. A link check never changes a block the user keeps off the printed sheet, on the rule in DSG-34900.
- **Data:** none.
- **API and events:** none.
- **UI:** the link check; states: any check.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37200.
- **Acceptance:**
  - [ ] Links kept.
  - [ ] Words kept.
  - [ ] Access kept.
  - [ ] Other pages kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (run a check and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a link check never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
