# 07.351 Design marketplace: a listing a publisher tests with a small group

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing the marketplace holds back for a check is MKT-31000, an update a publisher pushes is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35100 A listing a publisher tests with a small group

- **Parent / sub-features:** child of MKT-31000, children MKT-35100.1 (the test), MKT-35100.2 (the publisher), MKT-35100.3 (limits)
- **What it does:** Lets a publisher offer a listing to a few readers before it goes on sale, and never sells it to anyone else meanwhile.
- **Rules and edge cases:**
  - 1. A publisher offers a listing to a few readers first, on the rule in MKT-31000.
  - 2. The app never sells it to anyone outside the group meanwhile, on the rule in MKT-35104.
  - 3. A publisher who sets it sees the group in plain words, on the rule in MKT-35100.
  - 4. The app never changes the listing's own price for the test, on the rule in MKT-25600.
  - 5. A reader in the group sees one plain line that it is being tested, on the rule in MKT-35102.
  - 6. The app never counts a test copy as a public sale, on the rule in MKT-35104.
  - 7. A publisher who opens it up sees the test readers keep their copies, on the rule in MKT-35101.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: small group.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Group set.
  - [ ] Nobody else buys.
  - [ ] Group shown.
  - [ ] Price kept.
  - [ ] Test copies kept.
- **Test plan:** unit (test path), manual script (offer a listing to two readers).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing offered to a small group first.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-35101 A test reader whose copy stays after the listing opens

- **Parent / sub-features:** child of MKT-35100, children MKT-35101.1 (the copy), MKT-35101.2 (the reader), MKT-35101.3 (limits)
- **What it does:** Keeps a test reader's copy working when the listing goes on sale, and never asks them to buy it again.
- **Rules and edge cases:**
  - 1. A test reader's copy keeps working after the listing opens, on the rule in MKT-31000.
  - 2. The app never asks a test reader to buy it again, on the rule in MKT-35104.
  - 3. A test reader who looks sees one plain line that their copy stays, on the rule in MKT-35101.
  - 4. The app never changes the test reader's own licence, on the rule in MKT-26200.
  - 5. A test reader who opens the listing sees the public price, on the rule in MKT-35100.
  - 6. The app never counts a kept copy as a public sale, on the rule in MKT-35104.
  - 7. A test reader who reports a fault sees the way to do that, on the rule in MKT-35101.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the library; states: test copy kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35100.
- **Acceptance:**
  - [ ] Copy keeps working.
  - [ ] Nothing to buy again.
  - [ ] Line shown.
  - [ ] Licence kept.
  - [ ] Fault report possible.
- **Test plan:** unit (kept copy path), manual script (open a listing to the public after a test).
- **Sources:** our design.
- **Baseline:** no rule covers a test reader's copy after the listing opens at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-35102 A test reader who tells others about it

- **Parent / sub-features:** child of MKT-35100, children MKT-35102.1 (the telling), MKT-35102.2 (the reader), MKT-35102.3 (limits)
- **What it does:** Says plainly that a test listing is not open to the people a reader tells, and never lets the listing spread past the group.
- **Rules and edge cases:**
  - 1. A test reader sharing it sees one plain line about the group, on the rule in MKT-31000.
  - 2. The app never lets a test listing spread past the group, on the rule in MKT-35104.
  - 3. A person who opens the shared page sees it is not open to them, on the rule in MKT-35102.
  - 4. The app never changes the listing's own state for a share, on the rule in MKT-35102.
  - 5. A publisher who looks sees how many people tried to open it, on the rule in MKT-35100.
  - 6. The app never counts a refused open as a sale, on the rule in MKT-35104.
  - 7. A test reader who shares again sees the same plain line, on the rule in MKT-35102.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the listing; states: shared outside the group.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing spreads.
  - [ ] Opener told.
  - [ ] State kept.
  - [ ] Count to the publisher.
- **Test plan:** unit (share path), manual script (share a test listing with someone outside).
- **Sources:** our design.
- **Baseline:** no rule covers a test reader telling others at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-35103 A publisher who stops a test before opening

- **Parent / sub-features:** child of MKT-35100, children MKT-35103.1 (the stop), MKT-35103.2 (the publisher), MKT-35103.3 (limits)
- **What it does:** Lets a publisher stop a test and leave the listing unsold, and never takes a test reader's copy away without notice.
- **Rules and edge cases:**
  - 1. A publisher stops a test before the listing opens, on the rule in MKT-31000.
  - 2. The app never takes a test reader's copy without notice, on the rule in MKT-35104.
  - 3. A publisher who stops sees one plain line about the copies, on the rule in MKT-35103.
  - 4. The app never changes the listing's own files for the stop, on the rule in MKT-35103.
  - 5. A test reader who hears sees how long their copy keeps working, on the rule in MKT-35100.
  - 6. The app never counts the stop as a refund, on the rule in MKT-35104.
  - 7. A publisher who starts again later sees a fresh test group, on the rule in MKT-35103.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: test stopped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35100.
- **Acceptance:**
  - [ ] Test stopped.
  - [ ] Notice given.
  - [ ] Copies stated.
  - [ ] Files kept.
  - [ ] Fresh test possible.
- **Test plan:** unit (stop path), manual script (stop a test before it opens).
- **Sources:** our design.
- **Baseline:** no rule covers stopping a test before opening at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-35104 What a test never changes

- **Parent / sub-features:** child of MKT-35100, children MKT-35104.1 (the limits), MKT-35104.2 (the publisher), MKT-35104.3 (limits)
- **What it does:** Keeps a test a few readers before a sale, and never a change to the item, its licence or the public listing.
- **Rules and edge cases:**
  - 1. A test never changes the item's own files, on the rule in MKT-35104.
  - 2. A test never changes the listing's own licence kind, on the rule in MKT-26200.
  - 3. A test never changes the support period, on the rule in MKT-33300.
  - 4. A test never changes the public price, on the rule in MKT-25600.
  - 5. A test never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A test never changes another listing's own state, on the rule in MKT-35104.
  - 7. A test never changes the refund window, on the rule in MKT-32500.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any test.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35100.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Public price kept.
  - [ ] Refund window kept.
- **Test plan:** unit (no stored change), manual script (run a test and compare the public listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a test never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
