# 07.337 Design marketplace: a listing a reader redeems with a code

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, an item a reader installs from a file is MKT-12200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33700 A listing a reader redeems with a code

- **Parent / sub-features:** child of MKT-26000, children MKT-33700.1 (the code), MKT-33700.2 (the reader), MKT-33700.3 (limits)
- **What it does:** Lets a reader get a listing with a code a publisher gave them, and never gives it twice for one code.
- **Rules and edge cases:**
  - 1. A reader redeems a code for one listing, on the rule in MKT-26000.
  - 2. The app never gives the same code twice, on the rule in MKT-33704.
  - 3. A reader who redeems sees what they got in plain words, on the rule in MKT-33700.
  - 4. The app never changes the listing's own price for a code, on the rule in MKT-33700.
  - 5. A reader who redeems sees the item in their own library, on the rule in MKT-33702.
  - 6. The app never counts a code as a purchase with a receipt, on the rule in MKT-33704.
  - 7. A publisher who looks sees how many codes were used, on the rule in MKT-33701.
- **Data:** the listing's own codes.
- **API and events:** none.
- **UI:** the redeem screen; states: redeemed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] One code, one item.
  - [ ] Never twice.
  - [ ] What was got shown.
  - [ ] Price kept.
  - [ ] Item in library.
- **Test plan:** unit (redeem path), manual script (redeem a code and open the library).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers redeeming a code.
- **Arabic and RTL:** The code reads in the reader's own direction.

### MKT-33701 A code a reader types wrong

- **Parent / sub-features:** child of MKT-33700, children MKT-33701.1 (the mistype), MKT-33701.2 (the reader), MKT-33701.3 (limits)
- **What it does:** Says plainly when a code does not work and never says whether a code exists but is used.
- **Rules and edge cases:**
  - 1. A code that does not work says so in one plain line, on the rule in MKT-26000.
  - 2. The app never says whether a code exists but was used, on the rule in MKT-33704.
  - 3. A reader who mistypes sees one plain line and can try again, on the rule in MKT-33701.
  - 4. The app never keeps a reader's own typing after a wrong code, on the rule in MKT-33701.
  - 5. A reader who types it right sees the item, on the rule in MKT-33700.
  - 6. The app never counts a mistype as a used code, on the rule in MKT-33704.
  - 7. A reader who tries a used code sees the same plain line, on the rule in MKT-33701.
- **Data:** the listing's own codes.
- **API and events:** none.
- **UI:** the redeem screen; states: code refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing about a used code.
  - [ ] Try again works.
  - [ ] Nothing kept.
  - [ ] Right code works.
- **Test plan:** unit (mistype path), manual script (type a wrong code and then a used one).
- **Sources:** our design.
- **Baseline:** no rule covers a code a reader types wrong at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33702 A code a publisher gives to a group

- **Parent / sub-features:** child of MKT-33700, children MKT-33702.1 (the group code), MKT-33702.2 (the publisher), MKT-33702.3 (limits)
- **What it does:** Lets a publisher make one code that works a set number of times, and never lets it work more than that.
- **Rules and edge cases:**
  - 1. A publisher makes one code for a set number of uses, on the rule in MKT-26000.
  - 2. The app never lets a code work more times than set, on the rule in MKT-33704.
  - 3. A publisher who makes one sees how many uses are left, on the rule in MKT-33702.
  - 4. The app never changes a code's own limit for a reader, on the rule in MKT-33702.
  - 5. A reader who uses it last sees the item and one plain line that the code is done, on the rule in MKT-33700.
  - 6. The app never counts unused uses as purchases, on the rule in MKT-33704.
  - 7. A publisher who stops a code sees it refused at once, on the rule in MKT-33702.
- **Data:** the listing's own codes.
- **API and events:** none.
- **UI:** the publisher's own page; states: group code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33700.
- **Acceptance:**
  - [ ] Uses counted.
  - [ ] Limit held.
  - [ ] Uses left shown.
  - [ ] Limit kept.
  - [ ] Stopping works.
- **Test plan:** unit (group path), manual script (use a code of three uses four times).
- **Sources:** our design.
- **Baseline:** no rule covers a code given to a group at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-33703 A code that came with a purchase elsewhere

- **Parent / sub-features:** child of MKT-33700, children MKT-33703.1 (the other purchase), MKT-33703.2 (the reader), MKT-33703.3 (limits)
- **What it does:** Redeems a code a reader got with something they bought elsewhere, and never needs them to buy it again here.
- **Rules and edge cases:**
  - 1. A reader redeems a code that came with another purchase, on the rule in MKT-26000.
  - 2. The app never asks a reader to buy it again here, on the rule in MKT-33704.
  - 3. A reader who redeems sees what the code was for, on the rule in MKT-33703.
  - 4. The app never changes the other purchase for a code, on the rule in MKT-33703.
  - 5. A reader who redeems sees the item in their own library, on the rule in MKT-33700.
  - 6. The app never counts a code as a sale on this marketplace, on the rule in MKT-33704.
  - 7. A reader who redeems twice with two codes sees both items, on the rule in MKT-33703.
- **Data:** the listing's own codes.
- **API and events:** none.
- **UI:** the redeem screen; states: code from elsewhere.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33700.
- **Acceptance:**
  - [ ] Code works here.
  - [ ] Nothing to buy again.
  - [ ] Purpose shown.
  - [ ] Other purchase kept.
  - [ ] Two codes, two items.
- **Test plan:** unit (elsewhere path), manual script (redeem a code that came with a book).
- **Sources:** our design.
- **Baseline:** no rule covers a code that came with a purchase elsewhere at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-33704 What a code never changes

- **Parent / sub-features:** child of MKT-33700, children MKT-33704.1 (the limits), MKT-33704.2 (the reader), MKT-33704.3 (limits)
- **What it does:** Keeps a code a way to get one item, and never a change to a listing, a price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A code never changes a listing's own price, on the rule in MKT-25600.
  - 2. A code never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A code never changes a reader's own purchase, on the rule in MKT-33704.
  - 4. A code never changes the item's own files, on the rule in MKT-33704.
  - 5. A code never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A code never changes another reader's own library, on the rule in MKT-33704.
  - 7. A code never changes what the marketplace stores about a reader, on the rule in MKT-33704.
- **Data:** none.
- **API and events:** none.
- **UI:** the redeem screen; states: any code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Files kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (redeem a code and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a code never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
