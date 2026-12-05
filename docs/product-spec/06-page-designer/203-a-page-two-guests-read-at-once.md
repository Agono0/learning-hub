# 06.203 Page designer: a page two guests read at once

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Guest access is DSG-4200 and an expired guest link is DSG-18100. Block state is stored through `packages/db/src/repos/canvas.ts`.

### DSG-20300 A page two guests read at once

- **Parent / sub-features:** child of DSG-4200, children DSG-20300.1 (the two readers), DSG-20300.2 (the page), DSG-20300.3 (limits)
- **What it does:** Serves one page to two guests at the same time without one guest's reading changing what the other sees.
- **Rules and edge cases:**
  - 1. Two guests read the same page at once and each sees the page as it stood when they opened it.
  - 2. The app never shows one guest a change made for the other, because a guest makes no change to the page.
  - 3. The app never slows one guest's page because the other is reading it.
  - 4. The app never tells either guest that someone else is reading the page.
  - 5. The app never counts guests and never shows the owner a number of readers, on the rule in DSG-4200.
  - 6. A page whose owner saves a change shows it to a guest on their next load and the app never pushes it into a page already open.
  - 7. The app never keeps a copy of the page on the guest's device after they close it.
- **Data:** none about the guests.
- **API and events:** none.
- **UI:** the guest view; states: one guest, two.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-4200.
- **Acceptance:**
  - [ ] Both read.
  - [ ] Nothing shared between them.
  - [ ] No slow page.
  - [ ] Nothing said.
  - [ ] No copy left behind.
- **Test plan:** unit (two guest reads), manual script (open one guest link in two browsers).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page at commit 37105ab and no rule covers two guests at once.
- **Arabic and RTL:** Each guest's view follows their own direction and the page keeps its own.

### DSG-20301 A guest whose link expires while another reads

- **Parent / sub-features:** child of DSG-20300, children DSG-20301.1 (the expiry), DSG-20301.2 (the page), DSG-20301.3 (limits)
- **What it does:** Ends one guest's reading when their link expires and leaves the other guest's page untouched.
- **Rules and edge cases:**
  - 1. A guest whose link expires sees the app's own expired page on their next load and the app never keeps showing the page.
  - 2. The other guest keeps reading and the app never expires their link because another did.
  - 3. The app never closes a page already open on the guest's device without their next load, on the rule in DSG-18100.
  - 4. The app never shows the expired guest the page's name or any of its text.
  - 5. The app never tells the guest that the owner ended the link rather than the clock.
  - 6. A link the owner extends works again for the guest who had it and the app never asks them for a new link.
  - 7. The app never expires a link in the middle of a print the guest asked for.
- **Data:** the link's own expiry.
- **API and events:** none.
- **UI:** the guest view; states: valid, expired.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page; `apps/web/src/lib/query-keys.ts` for the guest page's cache.
- **Dependencies:** DSG-20300, DSG-18100.
- **Acceptance:**
  - [ ] Expired guest sees the expired page.
  - [ ] Other guest unaffected.
  - [ ] Nothing shown after expiry.
  - [ ] Extension works.
  - [ ] Print not cut.
- **Test plan:** unit (link expiry per guest), manual script (expire one of two links).
- **Sources:** our design.
- **Baseline:** no rule covers one guest's link expiring while another reads at commit 37105ab; the page is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The expired page follows the guest's own direction.

### DSG-20302 A page whose owner edits it while a guest reads

- **Parent / sub-features:** child of DSG-20300, children DSG-20302.1 (the edit), DSG-20302.2 (the guest), DSG-20302.3 (limits)
- **What it does:** Keeps a guest's reading steady while the owner edits the page, and never shows a half-written block.
- **Rules and edge cases:**
  - 1. A block the owner is typing shows the guest its last saved text and the app never streams the typing into a guest's page.
  - 2. A block the owner deletes leaves the guest's page as it was until their next load, and the app never removes it under them.
  - 3. The app never shows a guest a block that has not been saved.
  - 4. The app never shows a guest a page mid-save and never shows an empty page while the owner saves.
  - 5. A guest who reloads sees the page as it is then and the app never mixes the old and new pages.
  - 6. The app never tells the owner that a guest is reading while they edit.
  - 7. The app never blocks the owner's save because a guest is reading.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest view; states: before the edit, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20300.
- **Acceptance:**
  - [ ] Last saved text shown.
  - [ ] Deleted block stays until reload.
  - [ ] Nothing unsaved shown.
  - [ ] Nothing said to the owner.
  - [ ] Save not blocked.
- **Test plan:** unit (guest render during an edit), manual script (edit a page while a guest link is open).
- **Sources:** our design.
- **Baseline:** no rule covers an owner editing while a guest reads at commit 37105ab; the page is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20303 Two guests who both hold a checklist

- **Parent / sub-features:** child of DSG-20300, children DSG-20303.1 (the ticks), DSG-20303.2 (the owner), DSG-20303.3 (limits)
- **What it does:** Keeps two guests' ticks apart on a checklist both of them read, and never shows one guest's ticks to the other.
- **Rules and edge cases:**
  - 1. Two guests tick the same checklist and each sees only their own ticks, on the rule in DSG-19400.
  - 2. The owner sees neither guest's ticks and the app never adds them up for the owner.
  - 3. The app never merges two guests' ticks into one set.
  - 4. A guest who reloads keeps their own ticks and the app never loses them.
  - 5. The app never shows a guest how many boxes the other guest ticked.
  - 6. A guest whose link expires loses their own ticks and the app never keeps them, on the rule in DSG-20301.
  - 7. The app never writes a tick into the page's own history, on the rule in DSG-2200.
- **Data:** each guest's own ticks.
- **API and events:** none.
- **UI:** the checklist block; states: two guests.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block and the guests' own state.
- **Dependencies:** DSG-20300, DSG-19400.
- **Acceptance:**
  - [ ] Ticks apart.
  - [ ] Owner sees none.
  - [ ] No merge.
  - [ ] Ticks kept on reload.
  - [ ] Ticks gone on expiry.
- **Test plan:** unit (ticks per guest), manual script (tick boxes as two guests on one link).
- **Sources:** our design.
- **Baseline:** no rule covers two guests' ticks at commit 37105ab; the block is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The checklist follows the page's own direction for both guests.

### DSG-20304 How many guests a page can serve

- **Parent / sub-features:** child of DSG-20300, children DSG-20304.1 (the number), DSG-20304.2 (the owner), DSG-20304.3 (limits)
- **What it does:** Keeps a page readable however many guests open it, and never refuses a guest because of the number already reading.
- **Rules and edge cases:**
  - 1. A page opens for every guest the owner shared it with and the app never refuses one because others are reading.
  - 2. The app never sets a number of guests and never shows the owner one.
  - 3. The app never queues a guest behind another guest's reading.
  - 4. The app never makes a guest wait on a page with a sign that others are reading.
  - 5. A guest who opens the page long after the first guest sees the same page.
  - 6. The app never counts a guest twice when they reload.
  - 7. The app never takes a page down because it was opened by many guests.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest view; states: one guest, many.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20300.
- **Acceptance:**
  - [ ] Every guest served.
  - [ ] No number shown.
  - [ ] No queue.
  - [ ] No count on reload.
  - [ ] Page stays up.
- **Test plan:** unit (many guest reads), manual script (open one guest link in five browsers).
- **Sources:** our design.
- **Baseline:** no rule covers a number of guests at commit 37105ab; the page is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.
