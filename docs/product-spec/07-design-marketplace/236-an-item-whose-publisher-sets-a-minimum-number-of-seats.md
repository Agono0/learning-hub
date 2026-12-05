# 07.236 Design marketplace: an item whose publisher sets a minimum number of seats

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A team's own admin is MKT-500, an item's own price is MKT-6000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-23600 An item whose publisher sets a minimum number of seats

- **Parent / sub-features:** child of MKT-6000, children MKT-23600.1 (the seats), MKT-23600.2 (the reader), MKT-23600.3 (limits)
- **What it does:** Shows a buyer the least number of people the publisher sells the item for, and never lets them buy fewer.
- **Rules and edge cases:**
  - 1. A minimum number of seats shows on the listing before the buy control, on the rule in MKT-6000.
  - 2. The app never lets a buyer take fewer seats than the publisher set, on the rule in MKT-23601.
  - 3. The app never fills the number in for the buyer.
  - 4. A buyer who needs more seats takes as many as they need above the minimum, on the rule in MKT-23602.
  - 5. The app never counts a seat as a separate purchase, on the rule in MKT-13200.
  - 6. The app never changes the item's own price through the number of seats, on the rule in MKT-23604.
  - 7. A team's own admin sees the seats their team holds, on the rule in MKT-500.
- **Data:** the listing's own minimum seats.
- **API and events:** none.
- **UI:** the listing; states: seats set.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's seats.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Minimum shown.
  - [ ] Fewer refused.
  - [ ] Nothing filled in.
  - [ ] More allowed.
  - [ ] Admin sees the count.
- **Test plan:** unit (minimum enforced), manual script (read a listing with a minimum of five seats).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own terms at commit 37105ab and no rule covers a minimum number of seats.
- **Arabic and RTL:** The number follows the page's own direction.

### MKT-23601 A reader who needs fewer seats

- **Parent / sub-features:** child of MKT-23600, children MKT-23601.1 (the refusal), MKT-23601.2 (the reader), MKT-23601.3 (limits)
- **What it does:** Keeps a reader who needs fewer seats from buying something they cannot use, and never hides the minimum from them.
- **Rules and edge cases:**
  - 1. A reader who needs two seats on an item with a minimum of five sees the minimum and no buy control they can use, on the rule in MKT-23600.
  - 2. The app never sells five seats to a reader who asked for two.
  - 3. The app never suggests another item in place of this one.
  - 4. A reader sees the minimum in plain words and the app never shows it as a number alone, on the rule in MKT-23600.
  - 5. The app never lets a reader take the minimum and give the extra seats away, on the rule in MKT-23603.
  - 6. A publisher who lowers the minimum lets the reader buy at once, on the rule in MKT-23604.
  - 7. The app never tells the publisher which reader wanted fewer.
- **Data:** the listing's own minimum seats.
- **API and events:** none.
- **UI:** the listing; states: below the minimum.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's seats.
- **Dependencies:** MKT-23600.
- **Acceptance:**
  - [ ] Minimum shown.
  - [ ] Nothing sold below it.
  - [ ] Nothing suggested.
  - [ ] Plain words.
  - [ ] Publisher not told.
- **Test plan:** unit (buy below the minimum refused), manual script (open a listing with a minimum above the reader's need).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who needs fewer seats at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23602 A seat the reader gives to another person

- **Parent / sub-features:** child of MKT-23600, children MKT-23602.1 (the giving), MKT-23602.2 (the reader), MKT-23602.3 (limits)
- **What it does:** Lets a buyer put a person's own account in a seat, and never puts them there without their leave.
- **Rules and edge cases:**
  - 1. A seat names one person's own account and the app never fills a seat with an account the buyer did not name, on the rule in MKT-23600.
  - 2. The app never puts a person in a seat before they accept.
  - 3. A person who accepts takes the item on their own account, on the rule in MKT-9300.
  - 4. The app never counts an unaccepted seat as taken, on the rule in MKT-23603.
  - 5. A buyer sees which seats are waiting and which are taken.
  - 6. The app never tells a person who else is in the team, on the rule in MKT-500.
  - 7. A seat given to a person who already owns the item stays with the buyer, on the rule in MKT-22801.
- **Data:** the buyer's own seats.
- **API and events:** none.
- **UI:** the listing; states: seat given.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's seats.
- **Dependencies:** MKT-23600.
- **Acceptance:**
  - [ ] One person a seat.
  - [ ] Nothing before acceptance.
  - [ ] Waiting shown.
  - [ ] Not counted early.
  - [ ] Owner's copy kept.
- **Test plan:** unit (seat assignment), manual script (give a seat to another account).
- **Sources:** our design.
- **Baseline:** no rule covers a seat given to another person at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23603 A seat the reader takes back

- **Parent / sub-features:** child of MKT-23600, children MKT-23603.1 (the taking back), MKT-23603.2 (the reader), MKT-23603.3 (limits)
- **What it does:** Lets a buyer take a seat back from a person, and never takes it back from someone using the item right now without telling them.
- **Rules and edge cases:**
  - 1. A seat taken back frees for another person at once, on the rule in MKT-23602.
  - 2. A person whose seat was taken back loses the item on their own account, on the rule in MKT-9300.
  - 3. The app never takes a seat back without the buyer's own press.
  - 4. A buyer who takes a seat back sees it free on their own list.
  - 5. The app never counts a taken back seat towards the minimum, on the rule in MKT-23600.
  - 6. A person whose seat was taken back keeps a copy they installed into a page, on the rule in MKT-9300.
  - 7. The app never tells the person why the seat was taken back.
- **Data:** the buyer's own seats.
- **API and events:** none.
- **UI:** the listing; states: seat taken back.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's seats.
- **Dependencies:** MKT-23600.
- **Acceptance:**
  - [ ] Seat free at once.
  - [ ] Nothing without a press.
  - [ ] Shown free.
  - [ ] Not counted to the minimum.
  - [ ] Pages keep installed copies.
- **Test plan:** unit (seat removed), manual script (take a seat back and open the item as that person).
- **Sources:** our design.
- **Baseline:** no rule covers a seat taken back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23604 What a seat never changes

- **Parent / sub-features:** child of MKT-23600, children MKT-23604.1 (the limits), MKT-23604.2 (the reader), MKT-23604.3 (limits)
- **What it does:** Keeps a seat a place for one person on the buyer's own purchase, and never a change to the item or to the publisher's own record.
- **Rules and edge cases:**
  - 1. A seat never changes the item's own version or licence line, on the rule in MKT-11000.
  - 2. A seat never changes the item's own install count beyond the people who installed it, on the rule in MKT-13200.
  - 3. A seat never appears in the publisher's own record as a separate sale, on the rule in MKT-18702.
  - 4. A seat never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 5. A seat never changes the buyer's own refund window, on the rule in MKT-22600.
  - 6. A seat never reaches a person the buyer did not name, on the rule in MKT-23602.
  - 7. A seat never changes what a search result shows, on the rule in MKT-19900.
- **Data:** the buyer's own seats.
- **API and events:** none.
- **UI:** the listing; states: any seat.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's seats.
- **Dependencies:** MKT-23600.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Counts honest.
  - [ ] Not a separate sale.
  - [ ] Window kept.
  - [ ] Nothing shared wider.
- **Test plan:** unit (no stored change to the item), manual script (give a seat and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a seat never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
