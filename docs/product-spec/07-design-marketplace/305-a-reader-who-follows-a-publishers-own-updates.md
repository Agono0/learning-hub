# 07.305 Design marketplace: a reader who follows a publisher's own updates

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The marketplace's own notices to a reader are MKT-27000, an item a reader finds in a collection they follow is MKT-27900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30500 A reader who follows a publisher's own updates

- **Parent / sub-features:** child of MKT-27900, children MKT-30500.1 (the follow), MKT-30500.2 (the publisher), MKT-30500.3 (limits)
- **What it does:** Lets a reader follow a publisher and hear about their new items, and never follows one on the reader's behalf.
- **Rules and edge cases:**
  - 1. A reader follows a publisher in one step from the item's own page, on the rule in MKT-27900.
  - 2. The app never follows a publisher on a reader's behalf, on the rule in MKT-30504.
  - 3. A reader who follows sees the follow on the publisher's own page, on the rule in MKT-30500.
  - 4. The app never counts a purchase as a follow, on the rule in MKT-30500.
  - 5. A publisher who sees a follow sees no reader's own name, on the rule in MKT-30501.
  - 6. The app never counts a follow as a sale, on the rule in MKT-30504.
  - 7. A reader who stops following sees no more notices, on the rule in MKT-30502.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the item page; states: following.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] One step to follow.
  - [ ] Nothing followed for them.
  - [ ] Follow shown.
  - [ ] No reader name to publishers.
  - [ ] Stops cleanly.
- **Test plan:** unit (follow path), manual script (follow a publisher and stop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers following a publisher.
- **Arabic and RTL:** The follow's own words read in the reader's direction.

### MKT-30501 A notice about a publisher's new item

- **Parent / sub-features:** child of MKT-30500, children MKT-30501.1 (the notice), MKT-30501.2 (the publisher), MKT-30501.3 (limits)
- **What it does:** Tells a follower about one new item in one plain notice, and never sends more than one for the same item.
- **Rules and edge cases:**
  - 1. A follower gets one notice about a new item, on the rule in MKT-30500.
  - 2. The app never sends more than one notice for the same item, on the rule in MKT-30504.
  - 3. A reader who gets the notice sees the item's own name and price, on the rule in MKT-30501.
  - 4. The app never sends a notice about an item the publisher withdrew, on the rule in MKT-30501.
  - 5. A publisher who publishes twice sees two notices, one per item, on the rule in MKT-30500.
  - 6. The app never counts a notice as a purchase, on the rule in MKT-30504.
  - 7. A reader who opens the notice lands on the item's own page, on the rule in MKT-30501.
- **Data:** the follower's own notices.
- **API and events:** none.
- **UI:** the reader's own notices; states: new item.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30500.
- **Acceptance:**
  - [ ] One notice.
  - [ ] No repeats.
  - [ ] Name and price shown.
  - [ ] Nothing about withdrawn items.
  - [ ] Notice opens the item.
- **Test plan:** unit (notice path), manual script (publish two items and read the notices).
- **Sources:** our design.
- **Baseline:** no rule covers a notice about a publisher's new item at commit 37105ab.
- **Arabic and RTL:** The notice reads in the reader's own direction.

### MKT-30502 A reader who stops following

- **Parent / sub-features:** child of MKT-30500, children MKT-30502.1 (the stop), MKT-30502.2 (the publisher), MKT-30502.3 (limits)
- **What it does:** Stops a reader's notices at once when they stop following, and never keeps the publisher in their own list.
- **Rules and edge cases:**
  - 1. A reader who stops following gets no further notices, on the rule in MKT-30500.
  - 2. The app never keeps the publisher in the reader's own follow list, on the rule in MKT-30504.
  - 3. A reader who stops sees the follow gone from the publisher's own page, on the rule in MKT-30502.
  - 4. The app never tells the publisher who stopped following, on the rule in MKT-30502.
  - 5. A publisher who sees a lower count sees no names, on the rule in MKT-30501.
  - 6. The app never counts a stop as a lost sale, on the rule in MKT-30504.
  - 7. A reader who follows again sees notices from the next item on, on the rule in MKT-30502.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the publisher's own page; states: not following.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30500.
- **Acceptance:**
  - [ ] Notices stop.
  - [ ] List updated.
  - [ ] Publisher not told.
  - [ ] Count without names.
  - [ ] Follow again works.
- **Test plan:** unit (stop path), manual script (stop following and publish a new item).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who stops following at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-30503 A publisher who asks readers to follow

- **Parent / sub-features:** child of MKT-30500, children MKT-30503.1 (the ask), MKT-30503.2 (the publisher), MKT-30503.3 (limits)
- **What it does:** Lets a publisher ask readers to follow once on an item's own page, and never turns the ask into a pop up.
- **Rules and edge cases:**
  - 1. A publisher can ask readers to follow in one line on the item's own page, on the rule in MKT-30500.
  - 2. The app never turns the ask into a pop up over the listing, on the rule in MKT-30504.
  - 3. A publisher who writes the ask sees it in their own words, on the rule in MKT-30503.
  - 4. The app never repeats the ask on the same page twice, on the rule in MKT-30503.
  - 5. A reader sees the ask only on the publisher's own page, on the rule in MKT-30500.
  - 6. The app never counts a reader's dismissal of the ask as a stop, on the rule in MKT-30504.
  - 7. A publisher who removes the ask sees it gone at once, on the rule in MKT-30503.
- **Data:** the item's own ask.
- **API and events:** none.
- **UI:** the publisher's own page; states: ask written.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30500.
- **Acceptance:**
  - [ ] Ask on the page.
  - [ ] No pop up.
  - [ ] Publisher's own words.
  - [ ] Asked once.
  - [ ] Dismissal not a stop.
- **Test plan:** unit (ask path), manual script (write an ask and dismiss it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who asks readers to follow at commit 37105ab.
- **Arabic and RTL:** The ask reads in the publisher's own direction.

### MKT-30504 What a follow never changes

- **Parent / sub-features:** child of MKT-30500, children MKT-30504.1 (the limits), MKT-30504.2 (the publisher), MKT-30504.3 (limits)
- **What it does:** Keeps a follow a reader's own choice about notices, and never a change to an item, its price or anyone's own record.
- **Rules and edge cases:**
  - 1. A follow never changes an item's own price, on the rule in MKT-25600.
  - 2. A follow never changes an item's own licence, on the rule in MKT-27800.
  - 3. A follow never changes a reader's own purchases, on the rule in MKT-30504.
  - 4. A follow never changes a publisher's own listing, on the rule in MKT-30504.
  - 5. A follow never changes what a search finds about an item, on the rule in MKT-28900.
  - 6. A follow never changes another reader's own notices, on the rule in MKT-30504.
  - 7. A follow never changes what the marketplace stores about a reader beyond their follows, on the rule in MKT-30504.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any follow.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30500.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Listing kept.
  - [ ] Other readers kept.
- **Test plan:** unit (no stored change), manual script (follow and stop and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a follow never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
