# 06.297 Page designer: a page whose own links the user checks before sharing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A link inside a block's text is DSG-6800, a link to a page that was deleted is DSG-17100, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29700 A page whose own links the user checks before sharing

- **Parent / sub-features:** child of DSG-6800, children DSG-29700.1 (the check), DSG-29700.2 (the reader), DSG-29700.3 (limits)
- **What it does:** Lists the links on a page that do not open before the user shares it, and never blocks the share on them.
- **Rules and edge cases:**
  - 1. A check names each link that does not open and the block it sits in, on the rule in DSG-6800.
  - 2. The app never blocks a share because a link does not open, on the rule in DSG-29704.
  - 3. A user who checks a page sees the list before sharing, on the rule in DSG-29700.
  - 4. The app never follows a link to a site the user did not write, on the rule in DSG-29704.
  - 5. A user who fixes a link sees it leave the list, on the rule in DSG-29700.
  - 6. The app never counts a link that opens slowly as broken, on the rule in DSG-29701.
  - 7. A user who shares anyway sees the same list kept on the page for them, on the rule in DSG-29700.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: checked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-6800.
- **Acceptance:**
  - [ ] Broken links named.
  - [ ] Share not blocked.
  - [ ] List before sharing.
  - [ ] Nothing visited on the user's behalf.
  - [ ] Fixed links leave the list.
- **Test plan:** unit (check path), manual script (check a page with one dead link and share it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own data at commit 37105ab and no rule covers checking links before sharing.
- **Arabic and RTL:** The list reads in the user's own direction, and each link's own text in its own.

### DSG-29701 A link that answers slowly

- **Parent / sub-features:** child of DSG-29700, children DSG-29701.1 (the slow link), DSG-29701.2 (the reader), DSG-29701.3 (limits)
- **What it does:** Leaves a slow link out of the broken list, and never marks a page bad because a site is having a bad day.
- **Rules and edge cases:**
  - 1. A link that answers slowly is not called broken, on the rule in DSG-29700.
  - 2. The app never marks a page bad because a site answered slowly, on the rule in DSG-29704.
  - 3. A user who sees a slow link can check it again later, on the rule in DSG-29701.
  - 4. The app never waits on one link longer than the check allows, on the rule in DSG-29701.
  - 5. A reader who opens a slow link sees the page as any other, on the rule in DSG-29700.
  - 6. The app never counts a slow link as a fixed one, on the rule in DSG-29704.
  - 7. A user whose link answers on a second check sees it leave the list, on the rule in DSG-29701.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: slow link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29700.
- **Acceptance:**
  - [ ] Slow is not broken.
  - [ ] Page not marked bad.
  - [ ] Recheck offered.
  - [ ] Check does not hang.
  - [ ] Leaves the list when it answers.
- **Test plan:** unit (slow path), manual script (check a page whose link answers after ten seconds).
- **Sources:** our design.
- **Baseline:** no rule covers a link that answers slowly at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-29702 A link to a page the reader cannot open

- **Parent / sub-features:** child of DSG-29700, children DSG-29702.1 (the private link), DSG-29702.2 (the reader), DSG-29702.3 (limits)
- **What it does:** Names a link that opens for the user but not for a reader, and never assumes a reader can open what the user can.
- **Rules and edge cases:**
  - 1. A check names a link a reader cannot open, on the rule in DSG-29700.
  - 2. The app never assumes a reader can open what the user can, on the rule in DSG-29704.
  - 3. A user who sees the line can share that page too, on the rule in DSG-29702.
  - 4. The app never shares another page on the user's behalf, on the rule in DSG-29702.
  - 5. A reader who opens a link to a page shared with them sees it, on the rule in DSG-29700.
  - 6. The app never counts a private link as a broken one, on the rule in DSG-29704.
  - 7. A user who removes the link sees the line go, on the rule in DSG-29702.
- **Data:** the page's own links and their shares.
- **API and events:** none.
- **UI:** the page; states: private link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29700.
- **Acceptance:**
  - [ ] Private link named.
  - [ ] Nothing assumed.
  - [ ] Share offered.
  - [ ] Nothing shared silently.
  - [ ] Not counted as broken.
- **Test plan:** unit (private path), manual script (link to a page only the user can open and check).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a page the reader cannot open at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-29703 A link the user writes twice

- **Parent / sub-features:** child of DSG-29700, children DSG-29703.1 (the duplicate), DSG-29703.2 (the reader), DSG-29703.3 (limits)
- **What it does:** Names a link that appears more than once on a page, and never changes the words around it.
- **Rules and edge cases:**
  - 1. A check names a link that appears more than once, on the rule in DSG-29700.
  - 2. The app never changes the words around a repeated link, on the rule in DSG-29704.
  - 3. A user who sees the line can leave both as they are, on the rule in DSG-29703.
  - 4. The app never removes a repeated link on its own, on the rule in DSG-29703.
  - 5. A reader sees both links work, on the rule in DSG-29700.
  - 6. The app never counts a repeated link as an error, on the rule in DSG-29704.
  - 7. A user who removes one sees the line go, on the rule in DSG-29703.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: repeated link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29700.
- **Acceptance:**
  - [ ] Repeated link named.
  - [ ] Words kept.
  - [ ] Both can stay.
  - [ ] Nothing removed on its own.
  - [ ] Not an error.
- **Test plan:** unit (repeat path), manual script (write the same link twice and check the page).
- **Sources:** our design.
- **Baseline:** no rule covers a link the user writes twice at commit 37105ab.
- **Arabic and RTL:** Direction follows each link's own text.

### DSG-29704 What a link check never does

- **Parent / sub-features:** child of DSG-29700, children DSG-29704.1 (the limits), DSG-29704.2 (the reader), DSG-29704.3 (limits)
- **What it does:** Keeps a link check a report for the user, and never a change to the page or a visit on their behalf.
- **Rules and edge cases:**
  - 1. A check never changes a link's own address, on the rule in DSG-6800.
  - 2. A check never changes the words a link sits in, on the rule in DSG-29704.
  - 3. A check never blocks a share or a print, on the rule in DSG-29704.
  - 4. A check never sends anything to the sites the links point at beyond asking whether they open, on the rule in DSG-29704.
  - 5. A check never changes the page's own title or address, on the rule in DSG-29704.
  - 6. A check never changes what a search finds in the page, on the rule in DSG-27900.
  - 7. A check never changes what the app stores about the reader, on the rule in DSG-29704.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any check.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29700.
- **Acceptance:**
  - [ ] Addresses kept.
  - [ ] Words kept.
  - [ ] Nothing blocked.
  - [ ] Nothing else sent.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (check a page and compare it before and after).
- **Sources:** our design.
- **Baseline:** no rule covers what a link check never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
