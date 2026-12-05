# 06.299 Page designer: a page the user takes back from readers

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose own guest link the user copies again is DSG-26800, a page locked against changes is DSG-22500, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29900 A page the user takes back from readers

- **Parent / sub-features:** child of DSG-26800, children DSG-29900.1 (the take back), DSG-29900.2 (the reader), DSG-29900.3 (limits)
- **What it does:** Stops a shared page opening for readers, and never deletes it from the user's own list.
- **Rules and edge cases:**
  - 1. A taken back page stops opening for readers at once, on the rule in DSG-26800.
  - 2. The app never deletes a page from the user's own list through a take back, on the rule in DSG-29904.
  - 3. A reader who opens the page sees one plain line, on the rule in DSG-29900.
  - 4. The app never tells the reader who took the page back, on the rule in DSG-29904.
  - 5. A user who takes a page back keeps their own blocks and comments, on the rule in DSG-29900.
  - 6. The app never counts a take back as a deletion, on the rule in DSG-29904.
  - 7. A user who shares the page again sees a new link work, on the rule in DSG-29901.
- **Data:** the page's own share and its blocks.
- **API and events:** none.
- **UI:** the page; states: taken back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-26800.
- **Acceptance:**
  - [ ] Stops opening.
  - [ ] Page kept.
  - [ ] Plain line for readers.
  - [ ] Nothing deleted.
  - [ ] New link works.
- **Test plan:** unit (take back path), manual script (take a page back and open its old link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own data at commit 37105ab and no rule covers taking a page back from readers.
- **Arabic and RTL:** The plain line reads in the reader's own direction.

### DSG-29901 A page the user shares again after taking it back

- **Parent / sub-features:** child of DSG-29900, children DSG-29901.1 (the new share), DSG-29901.2 (the reader), DSG-29901.3 (limits)
- **What it does:** Shares a page again under a new link, and never reopens the old one.
- **Rules and edge cases:**
  - 1. A new share makes a new link, on the rule in DSG-29900.
  - 2. The app never reopens an old link through a new share, on the rule in DSG-29904.
  - 3. A user who shares again sees the new link in the page's own share setting, on the rule in DSG-29901.
  - 4. The app never shows a reader the old link working, on the rule in DSG-29901.
  - 5. A reader who gets the new link sees the page as it is now, on the rule in DSG-29900.
  - 6. The app never counts a new link as a new page, on the rule in DSG-29904.
  - 7. A user who takes the page back again sees the new link close, on the rule in DSG-29900.
- **Data:** the page's own share.
- **API and events:** none.
- **UI:** the page; states: shared again.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29900.
- **Acceptance:**
  - [ ] New link made.
  - [ ] Old link dead.
  - [ ] Link in the share setting.
  - [ ] Page as it is now.
  - [ ] New link closes on a take back.
- **Test plan:** unit (new share path), manual script (take a page back and share it again).
- **Sources:** our design.
- **Baseline:** no rule covers a page the user shares again after taking it back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-29902 A reader who was reading when the page was taken back

- **Parent / sub-features:** child of DSG-29900, children DSG-29902.1 (the open reader), DSG-29902.2 (the reader), DSG-29902.3 (limits)
- **What it does:** Lets a reader who already has the page open finish the stretch they have, and never shows them a page that changed under them.
- **Rules and edge cases:**
  - 1. A reader with the page open keeps what they already loaded, on the rule in DSG-29900.
  - 2. The app never shows a reader a page that changed under them, on the rule in DSG-29904.
  - 3. A reader who reloads sees the plain line, on the rule in DSG-29902.
  - 4. The app never pulls the page back from a reader mid sentence, on the rule in DSG-29902.
  - 5. A user who takes the page back sees no change to their own blocks, on the rule in DSG-29900.
  - 6. The app never counts an open reader as a share that still works, on the rule in DSG-29904.
  - 7. A reader who tries a link again after a reload sees it closed, on the rule in DSG-29900.
- **Data:** the page's own share.
- **API and events:** none.
- **UI:** the page; states: taken back while open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29900.
- **Acceptance:**
  - [ ] Open copy kept.
  - [ ] Nothing changed under them.
  - [ ] Reload shows the line.
  - [ ] Nothing pulled back mid sentence.
  - [ ] Link closed on reload.
- **Test plan:** unit (open reader path), manual script (take a page back while a reader has it open).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who was reading when the page was taken back at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### DSG-29903 A page taken back that a reader printed

- **Parent / sub-features:** child of DSG-29900, children DSG-29903.1 (the print), DSG-29903.2 (the reader), DSG-29903.3 (limits)
- **What it does:** Keeps a printed copy a reader already made, and never claims the user can call it back.
- **Rules and edge cases:**
  - 1. A printed copy stays with the reader who made it, on the rule in DSG-24300.
  - 2. The app never claims a printed copy can be called back, on the rule in DSG-29904.
  - 3. A user who takes a page back sees a plain line about copies already made, on the rule in DSG-29903.
  - 4. The app never tells the user who printed the page, on the rule in DSG-29903.
  - 5. A reader who prints after a take back cannot print the page at all, on the rule in DSG-29900.
  - 6. The app never counts a printed copy as a share that works, on the rule in DSG-29904.
  - 7. A user who shares the page again sees printing work for the new link, on the rule in DSG-29901.
- **Data:** the page's own share.
- **API and events:** none.
- **UI:** the page; states: printed before the take back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29900.
- **Acceptance:**
  - [ ] Copies stay with readers.
  - [ ] No claim of calling them back.
  - [ ] Line about copies.
  - [ ] No names of printers.
  - [ ] Printing closed with the page.
- **Test plan:** unit (print path), manual script (print a page, then take it back).
- **Sources:** our design.
- **Baseline:** no rule covers a page taken back that a reader printed at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-29904 What a take back never changes

- **Parent / sub-features:** child of DSG-29900, children DSG-29904.1 (the limits), DSG-29904.2 (the reader), DSG-29904.3 (limits)
- **What it does:** Keeps a take back a matter of who can open a page, and never a change to the page itself or to the user's own other shares.
- **Rules and edge cases:**
  - 1. A take back never changes the page's own blocks or their order, on the rule in DSG-3400.
  - 2. A take back never changes the page's own title or address, on the rule in DSG-29904.
  - 3. A take back never changes the user's own comments on the page, on the rule in DSG-4400.
  - 4. A take back never changes the user's other shared pages, on the rule in DSG-29904.
  - 5. A take back never changes what a search finds for the page, on the rule in DSG-27900.
  - 6. A take back never changes the reader's own account or saved items, on the rule in DSG-29904.
  - 7. A take back never changes the page's own history, on the rule in DSG-25600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any take back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29900.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Title kept.
  - [ ] Comments kept.
  - [ ] Other shares kept.
  - [ ] History kept.
- **Test plan:** unit (no stored change beyond the share), manual script (take a page back and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a take back never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
