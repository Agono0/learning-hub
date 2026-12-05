# 07.320 Design marketplace: a listing a publisher pauses for a while

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a publisher withdraws is MKT-26000, a buyer who already holds a copy is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32000 A listing a publisher pauses for a while

- **Parent / sub-features:** child of MKT-26000, children MKT-32000.1 (the pause), MKT-32000.2 (the publisher), MKT-32000.3 (limits)
- **What it does:** Hides a listing from search and buying for a set time, and never takes it away from readers who already bought it.
- **Rules and edge cases:**
  - 1. A publisher pauses a listing for a time they pick, on the rule in MKT-26000.
  - 2. The app never takes a paused listing away from a reader who bought it, on the rule in MKT-32004.
  - 3. A publisher who pauses sees when it comes back in plain words, on the rule in MKT-32000.
  - 4. The app never changes a paused listing's own price while it is paused, on the rule in MKT-32000.
  - 5. A reader who searches while it is paused sees it left out, on the rule in MKT-32002.
  - 6. The app never counts a pause as a withdrawal, on the rule in MKT-32004.
  - 7. A publisher who ends the pause early sees the listing back at once, on the rule in MKT-32001.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: paused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Pause with a time.
  - [ ] Bought copies kept.
  - [ ] Return time shown.
  - [ ] Price kept.
  - [ ] Search leaves it out.
- **Test plan:** unit (pause path), manual script (pause a listing and search for it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a paused listing.
- **Arabic and RTL:** The return time reads in the publisher's own direction.

### MKT-32001 A listing that comes back on its own

- **Parent / sub-features:** child of MKT-32000, children MKT-32001.1 (the return), MKT-32001.2 (the publisher), MKT-32001.3 (limits)
- **What it does:** Brings a paused listing back at the time the publisher set, and never brings it back at a different price.
- **Rules and edge cases:**
  - 1. A paused listing comes back at the time the publisher set, on the rule in MKT-26000.
  - 2. The app never brings it back at a price the publisher did not set, on the rule in MKT-32004.
  - 3. A publisher who set a time sees the listing back without doing anything, on the rule in MKT-32001.
  - 4. The app never brings back a listing the publisher withdrew, on the rule in MKT-32001.
  - 5. A reader who searches after the time sees it again, on the rule in MKT-32000.
  - 6. The app never counts a return as a new listing, on the rule in MKT-32004.
  - 7. A publisher who set a time and changed it sees the new time used, on the rule in MKT-32001.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32000.
- **Acceptance:**
  - [ ] Back on time.
  - [ ] Same price.
  - [ ] No action needed.
  - [ ] Withdrawn stays gone.
  - [ ] Changed time used.
- **Test plan:** unit (return path), manual script (pause a listing for a minute and wait).
- **Sources:** our design.
- **Baseline:** no rule covers a listing that comes back on its own at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-32002 A paused listing a reader still has open

- **Parent / sub-features:** child of MKT-32000, children MKT-32002.1 (the open page), MKT-32002.2 (the publisher), MKT-32002.3 (limits)
- **What it does:** Says plainly that a listing was paused when a reader tries to buy from a page they opened before, and never sells it while paused.
- **Rules and edge cases:**
  - 1. A reader who tries to buy from a page opened before the pause sees one plain line, on the rule in MKT-26000.
  - 2. The app never sells a paused listing, on the rule in MKT-32004.
  - 3. A reader who sees the line sees when the listing comes back, on the rule in MKT-32002.
  - 4. The app never charges a reader for a paused listing, on the rule in MKT-32002.
  - 5. A publisher who sees the reader's view sees the same line, on the rule in MKT-26000.
  - 6. The app never counts a refused buy as a lost sale, on the rule in MKT-32004.
  - 7. A reader who comes back after the time can buy, on the rule in MKT-32002.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the listing; states: paused on buy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing sold.
  - [ ] Return time shown.
  - [ ] Nothing charged.
  - [ ] Buy works after.
- **Test plan:** unit (stale page path), manual script (open a listing, pause it, then try to buy).
- **Sources:** our design.
- **Baseline:** no rule covers a paused listing a reader still has open at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32003 A pause the publisher sets with no end

- **Parent / sub-features:** child of MKT-32000, children MKT-32003.1 (the open pause), MKT-32003.2 (the publisher), MKT-32003.3 (limits)
- **What it does:** Lets a publisher pause a listing with no return time, and says plainly that it stays hidden until they end it.
- **Rules and edge cases:**
  - 1. A publisher pauses with no return time, on the rule in MKT-26000.
  - 2. The app never brings back a listing paused with no end, on the rule in MKT-32004.
  - 3. A publisher who pauses this way sees one plain line that it stays hidden, on the rule in MKT-32003.
  - 4. The app never treats an open pause as a withdrawal, on the rule in MKT-32003.
  - 5. A reader who searches sees it left out until the publisher ends it, on the rule in MKT-32000.
  - 6. The app never counts an open pause as deleted, on the rule in MKT-32004.
  - 7. A publisher who ends it sees the listing back at once, on the rule in MKT-32003.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: hidden.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32000.
- **Acceptance:**
  - [ ] No end time.
  - [ ] Stays hidden.
  - [ ] Line shown.
  - [ ] Not a withdrawal.
  - [ ] End works.
- **Test plan:** unit (open pause path), manual script (pause with no end and search).
- **Sources:** our design.
- **Baseline:** no rule covers a pause with no end at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-32004 What a pause never changes

- **Parent / sub-features:** child of MKT-32000, children MKT-32004.1 (the limits), MKT-32004.2 (the publisher), MKT-32004.3 (limits)
- **What it does:** Keeps a pause a way to hide a listing for a time, and never a change to a bought copy, a price or a reader's own record.
- **Rules and edge cases:**
  - 1. A pause never changes a buyer's own copy of the item, on the rule in MKT-31904.
  - 2. A pause never changes a price a buyer already paid, on the rule in MKT-25600.
  - 3. A pause never changes the listing's own licence for past buyers, on the rule in MKT-27800.
  - 4. A pause never changes a buyer's own record of the purchase, on the rule in MKT-32004.
  - 5. A pause never changes what a search finds about another publisher's item, on the rule in MKT-28900.
  - 6. A pause never changes the marketplace's own fee, on the rule in MKT-32004.
  - 7. A pause never changes what the marketplace stores about a reader, on the rule in MKT-32004.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher's own page; states: any pause.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32000.
- **Acceptance:**
  - [ ] Copies kept.
  - [ ] Paid price kept.
  - [ ] Licence kept.
  - [ ] Purchase records kept.
  - [ ] Fee kept.
- **Test plan:** unit (no stored change), manual script (pause and unpause and compare a buyer's copy).
- **Sources:** our design.
- **Baseline:** no rule covers what a pause never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
