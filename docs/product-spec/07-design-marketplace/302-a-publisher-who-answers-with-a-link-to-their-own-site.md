# 07.302 Design marketplace: a publisher who answers with a link to their own site

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader asks the publisher to change is MKT-27300, a publisher who answers with a file is MKT-28500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30200 A publisher who answers with a link to their own site

- **Parent / sub-features:** child of MKT-28500, children MKT-30200.1 (the link), MKT-30200.2 (the publisher), MKT-30200.3 (limits)
- **What it does:** Lets a publisher answer a question with a link to their own site, and never hides where the link goes.
- **Rules and edge cases:**
  - 1. A publisher can answer a question with one link, on the rule in MKT-28500.
  - 2. The app never hides the address a link goes to from a reader, on the rule in MKT-30204.
  - 3. A publisher who adds a link sees the address it will open, on the rule in MKT-30200.
  - 4. The app never follows a publisher's link on the reader's behalf, on the rule in MKT-30200.
  - 5. A reader who taps a link sees the address before it opens, on the rule in MKT-30202.
  - 6. The app never counts a tap on a link as a page view of the listing, on the rule in MKT-30204.
  - 7. A publisher who answers with a link twice sees one answer with two links, on the rule in MKT-30201.
- **Data:** the answer's own links.
- **API and events:** none.
- **UI:** the publisher's own page; states: link added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28500.
- **Acceptance:**
  - [ ] Link answer works.
  - [ ] Address shown.
  - [ ] Nothing followed on the reader's behalf.
  - [ ] Address before opening.
  - [ ] One answer with two links.
- **Test plan:** unit (link path), manual script (answer a question with a link and open it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a publisher answering with a link.
- **Arabic and RTL:** The address reads left to right even in a page that reads the other way.

### MKT-30201 A link the marketplace does not allow

- **Parent / sub-features:** child of MKT-30200, children MKT-30201.1 (the refused link), MKT-30201.2 (the publisher), MKT-30201.3 (limits)
- **What it does:** Refuses a link to a page that asks for payment details outside the marketplace, and never refuses a publisher's own site.
- **Rules and edge cases:**
  - 1. A link to a page that asks for payment details outside the marketplace is refused in one plain line, on the rule in MKT-30200.
  - 2. The app never refuses a link to a publisher's own site, on the rule in MKT-30204.
  - 3. A publisher who sees the line can answer in words instead, on the rule in MKT-30201.
  - 4. The app never opens a refused link for anyone, on the rule in MKT-30201.
  - 5. A reader sees no refused link in an answer, on the rule in MKT-30200.
  - 6. The app never counts a refused link as a bad answer, on the rule in MKT-30204.
  - 7. A publisher who sends a shorter link to the same site sees it accepted, on the rule in MKT-30201.
- **Data:** the answer's own links.
- **API and events:** none.
- **UI:** the publisher's own page; states: link refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30200.
- **Acceptance:**
  - [ ] Refusal stated.
  - [ ] Own site allowed.
  - [ ] Words offered instead.
  - [ ] Refused link never opens.
  - [ ] Nothing marked bad.
- **Test plan:** unit (refusal path), manual script (answer with a payment page link and with the publisher's own site).
- **Sources:** our design.
- **Baseline:** no rule covers a link the marketplace does not allow at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-30202 A reader who opens a publisher's link

- **Parent / sub-features:** child of MKT-30200, children MKT-30202.1 (the open), MKT-30202.2 (the publisher), MKT-30202.3 (limits)
- **What it does:** Opens a publisher's link in a new window after showing its address, and never leaves the listing.
- **Rules and edge cases:**
  - 1. A reader who taps a publisher's link sees its address first, on the rule in MKT-30200.
  - 2. The app never opens a link in place of the listing, on the rule in MKT-30204.
  - 3. A reader who opens a link keeps the listing open behind it, on the rule in MKT-30202.
  - 4. The app never sends a reader's own details with a link, on the rule in MKT-30202.
  - 5. A publisher who sees the link's own taps sees no reader's name, on the rule in MKT-30200.
  - 6. The app never counts an open link as a purchase, on the rule in MKT-30204.
  - 7. A reader who closes the new window is back on the listing, on the rule in MKT-30202.
- **Data:** the answer's own links.
- **API and events:** none.
- **UI:** the listing; states: link opened.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30200.
- **Acceptance:**
  - [ ] Address first.
  - [ ] Listing kept.
  - [ ] New window.
  - [ ] No details sent.
  - [ ] No reader name to publishers.
- **Test plan:** unit (open path), manual script (tap a publisher's link and close the new window).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who opens a publisher's link at commit 37105ab.
- **Arabic and RTL:** The address reads left to right.

### MKT-30203 A link that stops working

- **Parent / sub-features:** child of MKT-30200, children MKT-30203.1 (the dead link), MKT-30203.2 (the publisher), MKT-30203.3 (limits)
- **What it does:** Says plainly when a publisher's link no longer opens, and never hides the answer because of it.
- **Rules and edge cases:**
  - 1. A link that no longer opens says so in one plain line, on the rule in MKT-30200.
  - 2. The app never hides the answer because its link is dead, on the rule in MKT-30204.
  - 3. A reader who sees the line can still read the answer's own words, on the rule in MKT-30203.
  - 4. The app never replaces a dead link with another address, on the rule in MKT-30203.
  - 5. A publisher who sees the line can add a working link, on the rule in MKT-30200.
  - 6. The app never counts a dead link as a withdrawn item, on the rule in MKT-30204.
  - 7. A reader who returns after a fix sees the link open, on the rule in MKT-30203.
- **Data:** the answer's own links.
- **API and events:** none.
- **UI:** the listing; states: link dead.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Answer still readable.
  - [ ] No replacement address.
  - [ ] Fix possible.
  - [ ] Link works after a fix.
- **Test plan:** unit (dead path), manual script (answer with a link to a page that is gone).
- **Sources:** our design.
- **Baseline:** no rule covers a link that stops working at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-30204 What a link in an answer never changes

- **Parent / sub-features:** child of MKT-30200, children MKT-30204.1 (the limits), MKT-30204.2 (the publisher), MKT-30204.3 (limits)
- **What it does:** Keeps a link in an answer a pointer for the reader, and never a change to the item, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A link never changes an item's own price, on the rule in MKT-25600.
  - 2. A link never changes an item's own licence, on the rule in MKT-27800.
  - 3. A link never changes a reader's own purchase, on the rule in MKT-30204.
  - 4. A link never changes the listing's own screenshots or words, on the rule in MKT-30204.
  - 5. A link never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A link never changes another publisher's own listing, on the rule in MKT-30204.
  - 7. A link never changes what the marketplace stores about a reader beyond the tap, on the rule in MKT-30204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30200.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Listing words kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (answer with a link and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a link in an answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
