# 07.357 Design marketplace: a publisher who pauses a listing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An update a publisher pushes is MKT-31900, a retired listing is MKT-32600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35700 A publisher who pauses a listing

- **Parent / sub-features:** child of MKT-32600, children MKT-35700.1 (the pause), MKT-35700.2 (the publisher), MKT-35700.3 (limits)
- **What it does:** Takes a listing out of search for a while, and never takes it away from the people who already bought it.
- **Rules and edge cases:**
  - 1. A publisher pauses a listing for a while, on the rule in MKT-32600.
  - 2. The app never takes a paused listing away from a buyer who owns it, on the rule in MKT-35704.
  - 3. A publisher who pauses sees the listing marked in plain words, on the rule in MKT-35700.
  - 4. The app never changes the item's own files for a pause, on the rule in MKT-35700.
  - 5. A buyer who looks sees their own copy open as before, on the rule in MKT-35702.
  - 6. The app never counts a pause as a retirement, on the rule in MKT-35704.
  - 7. A publisher who resumes sees the listing back in search, on the rule in MKT-35701.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: paused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32600.
- **Acceptance:**
  - [ ] Pause works.
  - [ ] Owners keep access.
  - [ ] State shown.
  - [ ] Files kept.
  - [ ] Resume works.
- **Test plan:** unit (pause path), manual script (pause a listing and search for it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers pausing a listing.
- **Arabic and RTL:** The state line reads in the publisher's own direction.

### MKT-35701 A pause the publisher sets to end on a day

- **Parent / sub-features:** child of MKT-35700, children MKT-35701.1 (the day), MKT-35701.2 (the publisher), MKT-35701.3 (limits)
- **What it does:** Brings a paused listing back on the day the publisher picked, and never brings it back early or late.
- **Rules and edge cases:**
  - 1. A pause ends on the day the publisher picked, on the rule in MKT-32600.
  - 2. The app never brings a listing back before that day, on the rule in MKT-35704.
  - 3. A publisher who sets a day sees it written out, on the rule in MKT-35701.
  - 4. The app never changes the listing's own words for the day, on the rule in MKT-35701.
  - 5. A reader who searches before the day does not find it, on the rule in MKT-28900.
  - 6. The app never counts the day as an update to the listing, on the rule in MKT-31900.
  - 7. A publisher who ends a pause early sees the listing back at once, on the rule in MKT-35701.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: pause with a day.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35700.
- **Acceptance:**
  - [ ] Day kept.
  - [ ] Nothing early.
  - [ ] Day shown.
  - [ ] Words kept.
  - [ ] Early end works.
- **Test plan:** unit (day path), manual script (pause until tomorrow and search today).
- **Sources:** our design.
- **Baseline:** no rule covers a pause set to end on a day at commit 37105ab.
- **Arabic and RTL:** The day reads in the publisher's own direction.

### MKT-35702 A buyer who opens a paused listing from their library

- **Parent / sub-features:** child of MKT-35700, children MKT-35702.1 (the buyer), MKT-35702.2 (the buyer), MKT-35702.3 (limits)
- **What it does:** Opens a paused listing's files for a buyer who owns it, and never shows them the shop page as if they had not bought it.
- **Rules and edge cases:**
  - 1. A buyer who owns a paused listing opens its files, on the rule in MKT-32600.
  - 2. The app never shows an owner the shop page as if they had not bought it, on the rule in MKT-35704.
  - 3. A buyer who opens it sees one plain line about the pause, on the rule in MKT-35702.
  - 4. The app never changes the buyer's own files for the pause, on the rule in MKT-35702.
  - 5. A buyer who looks sees the files they paid for, on the rule in MKT-31000.
  - 6. The app never counts the pause as a refund, on the rule in MKT-35704.
  - 7. A buyer who asks the publisher still reaches them, on the rule in MKT-35702.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the library; states: paused, owned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35700.
- **Acceptance:**
  - [ ] Files open.
  - [ ] No shop page.
  - [ ] One line.
  - [ ] Files kept.
  - [ ] Publisher reachable.
- **Test plan:** unit (owner path), manual script (pause a listing a reader owns).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer opening a paused listing at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-35703 A listing paused while a sale is running

- **Parent / sub-features:** child of MKT-35700, children MKT-35703.1 (the sale), MKT-35703.2 (the publisher), MKT-35703.3 (limits)
- **What it does:** Says plainly that a pause ends a running sale, and never leaves a discount hanging on a listing nobody can buy.
- **Rules and edge cases:**
  - 1. A pause ends a sale running on the listing, on the rule in MKT-32600.
  - 2. The app never leaves a discount on a listing nobody can buy, on the rule in MKT-35704.
  - 3. A publisher who pauses sees the sale ended in plain words, on the rule in MKT-35703.
  - 4. The app never changes the listing's own price for the pause, on the rule in MKT-25600.
  - 5. A buyer who paid during the sale keeps what they paid for, on the rule in MKT-35702.
  - 6. The app never counts the ended sale as a refund, on the rule in MKT-35704.
  - 7. A publisher who resumes sets a fresh sale if they want one, on the rule in MKT-35703.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: sale ended by a pause.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35700.
- **Acceptance:**
  - [ ] Sale ends.
  - [ ] No hanging discount.
  - [ ] Line shown.
  - [ ] Price kept.
  - [ ] Fresh sale possible.
- **Test plan:** unit (sale path), manual script (pause a listing mid-sale).
- **Sources:** our design.
- **Baseline:** no rule covers a listing paused while a sale runs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35704 What a pause never changes

- **Parent / sub-features:** child of MKT-35700, children MKT-35704.1 (the limits), MKT-35704.2 (the buyer), MKT-35704.3 (limits)
- **What it does:** Keeps a pause a listing's own state, and never a change to a buyer's files, a review or a paid amount.
- **Rules and edge cases:**
  - 1. A pause never changes a buyer's own files, on the rule in MKT-35704.
  - 2. A pause never changes the listing's own reviews, on the rule in MKT-35704.
  - 3. A pause never changes what a buyer paid, on the rule in MKT-35704.
  - 4. A pause never changes the listing's own licence, on the rule in MKT-26200.
  - 5. A pause never changes the support period, on the rule in MKT-33300.
  - 6. A pause never changes another listing's own state, on the rule in MKT-35704.
  - 7. A pause never changes the publisher's own account, on the rule in MKT-34500.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any pause.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35700.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Reviews kept.
  - [ ] Paid amounts kept.
  - [ ] Licence kept.
  - [ ] Account kept.
- **Test plan:** unit (no stored change), manual script (pause a listing and compare a buyer's library).
- **Sources:** our design.
- **Baseline:** no rule covers what a pause never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
