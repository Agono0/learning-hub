# 07.336 Design marketplace: a publisher who offers a free sample

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose own preview the reader plays is MKT-28200, a listing's own price is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33600 A publisher who offers a free sample

- **Parent / sub-features:** child of MKT-28200, children MKT-33600.1 (the sample), MKT-33600.2 (the publisher), MKT-33600.3 (limits)
- **What it does:** Lets a publisher offer part of an item free so a reader can try it, and never gives the whole item away for free.
- **Rules and edge cases:**
  - 1. A publisher offers part of an item free as a sample, on the rule in MKT-28200.
  - 2. The app never gives the whole item away as a sample, on the rule in MKT-33604.
  - 3. A publisher who sets one sees what the sample holds in plain words, on the rule in MKT-33600.
  - 4. The app never changes the item's own files for a sample, on the rule in MKT-33600.
  - 5. A reader who takes it gets the sample in their own library, on the rule in MKT-33602.
  - 6. The app never counts a sample as a purchase, on the rule in MKT-33604.
  - 7. A publisher who withdraws the sample sees readers keep what they took, on the rule in MKT-33601.
- **Data:** the listing's own sample.
- **API and events:** none.
- **UI:** the publisher's own page; states: sample set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] Sample offered.
  - [ ] Never the whole item.
  - [ ] Contents stated.
  - [ ] Files kept.
  - [ ] Readers keep samples.
- **Test plan:** unit (sample path), manual script (offer a sample and take it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a free sample.
- **Arabic and RTL:** The sample's own words read in the reader's direction.

### MKT-33601 A reader who takes a sample and buys the item

- **Parent / sub-features:** child of MKT-33600, children MKT-33601.1 (the purchase), MKT-33601.2 (the reader), MKT-33601.3 (limits)
- **What it does:** Gives a reader who bought the item the whole of it in place of the sample, and never leaves two copies.
- **Rules and edge cases:**
  - 1. A reader who buys after a sample gets the whole item, on the rule in MKT-28200.
  - 2. The app never leaves a reader with two copies, on the rule in MKT-33604.
  - 3. A reader who buys sees one plain line that the sample became the item, on the rule in MKT-33601.
  - 4. The app never charges a reader twice for the sample, on the rule in MKT-33601.
  - 5. A reader who opens their library sees one item, on the rule in MKT-33600.
  - 6. The app never counts a sample as a discount, on the rule in MKT-33604.
  - 7. A publisher who looks sees the sale as any other, on the rule in MKT-33601.
- **Data:** the reader's own library.
- **API and events:** none.
- **UI:** the reader's own library; states: sample became the item.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33600.
- **Acceptance:**
  - [ ] Whole item after buying.
  - [ ] One copy only.
  - [ ] Line shown.
  - [ ] Nothing charged twice.
  - [ ] Sale as any other.
- **Test plan:** unit (purchase path), manual script (take a sample, buy, and open the library).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who buys after a sample at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-33602 A reader who shares a sample

- **Parent / sub-features:** child of MKT-33600, children MKT-33602.1 (the share), MKT-33602.2 (the reader), MKT-33602.3 (limits)
- **What it does:** Lets a reader pass a sample to someone else, and never lets that person take the whole item free.
- **Rules and edge cases:**
  - 1. A reader passes a sample to someone else, on the rule in MKT-28200.
  - 2. The app never lets that person take the whole item free, on the rule in MKT-33604.
  - 3. A reader who shares sees one plain line about what the sample holds, on the rule in MKT-33602.
  - 4. The app never changes the sample's own files for a share, on the rule in MKT-33602.
  - 5. A person who gets it sees the sample and the item's own price, on the rule in MKT-33600.
  - 6. The app never counts a shared sample as a sale, on the rule in MKT-33604.
  - 7. A person who buys sees the item whole, on the rule in MKT-33602.
- **Data:** the listing's own sample.
- **API and events:** none.
- **UI:** the listing; states: sample shared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33600.
- **Acceptance:**
  - [ ] Sample passable.
  - [ ] Nothing free whole.
  - [ ] Line shown.
  - [ ] Files kept.
  - [ ] Buyer gets it whole.
- **Test plan:** unit (share path), manual script (share a sample and open it as another person).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who shares a sample at commit 37105ab.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-33603 A sample on a listing that is withdrawn

- **Parent / sub-features:** child of MKT-33600, children MKT-33603.1 (the withdrawal), MKT-33603.2 (the reader), MKT-33603.3 (limits)
- **What it does:** Keeps a sample a reader already took when the listing is withdrawn, and never offers it to anyone new.
- **Rules and edge cases:**
  - 1. A sample a reader already took stays with them, on the rule in MKT-28200.
  - 2. The app never offers a withdrawn listing's sample to anyone new, on the rule in MKT-33604.
  - 3. A reader who looks sees their own sample kept, on the rule in MKT-33603.
  - 4. The app never takes a sample away for a withdrawal, on the rule in MKT-33603.
  - 5. A person who finds the listing sees one plain line that it is gone, on the rule in MKT-33600.
  - 6. The app never counts a kept sample as a purchase, on the rule in MKT-33604.
  - 7. A reader who bought the item before keeps the whole of it, on the rule in MKT-33603.
- **Data:** the listing's own sample.
- **API and events:** none.
- **UI:** the reader's own library; states: sample kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33600.
- **Acceptance:**
  - [ ] Sample kept.
  - [ ] Nothing new offered.
  - [ ] Own sample shown.
  - [ ] Line for a finder.
  - [ ] Buyers keep the whole.
- **Test plan:** unit (withdrawal path), manual script (withdraw a listing after a reader took the sample).
- **Sources:** our design.
- **Baseline:** no rule covers a sample on a withdrawn listing at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33604 What a free sample never changes

- **Parent / sub-features:** child of MKT-33600, children MKT-33604.1 (the limits), MKT-33604.2 (the reader), MKT-33604.3 (limits)
- **What it does:** Keeps a sample a taste of an item, and never a change to its price, its licence or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A sample never changes a listing's own price, on the rule in MKT-25600.
  - 2. A sample never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A sample never changes a reader's own purchase, on the rule in MKT-33604.
  - 4. A sample never changes the item's own files, on the rule in MKT-33604.
  - 5. A sample never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A sample never changes another publisher's own listing, on the rule in MKT-33604.
  - 7. A sample never changes what the marketplace stores about a reader, on the rule in MKT-33604.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any sample.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33600.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Files kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (take a sample and compare the item's files).
- **Sources:** our design.
- **Baseline:** no rule covers what a free sample never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
