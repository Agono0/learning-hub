# 07.227 Design marketplace: a listing a reader follows for changes

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Following a publisher is MKT-18901, a saved item is MKT-19200, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-22700 A listing a reader follows for changes

- **Parent / sub-features:** child of MKT-19200, children MKT-22700.1 (the follow), MKT-22700.2 (the reader), MKT-22700.3 (limits)
- **What it does:** Lets a reader ask to hear when one listing changes, and never makes the follow a subscription to the publisher's other items.
- **Rules and edge cases:**
  - 1. A follow covers the one listing and the app never widens it to the publisher's other items, on the rule in MKT-18901.
  - 2. The app never shows the reader a follow control on a listing they already follow.
  - 3. A reader who follows sees it in their own saved items, on the rule in MKT-19200.
  - 4. The app never tells the publisher who follows the listing, on the rule in MKT-22704.
  - 5. A follow the reader sets twice is one follow.
  - 6. The app never counts a follow as a download or an install, on the rule in MKT-13200.
  - 7. A reader who follows hears about a change once, on the rule in MKT-22701.
- **Data:** the reader's own follow of this listing.
- **API and events:** none.
- **UI:** the listing; states: followed, not followed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing; the reader's own follow in `apps/web/src/lib/query-keys.ts`.
- **Dependencies:** MKT-19200.
- **Acceptance:**
  - [ ] One listing only.
  - [ ] No control once followed.
  - [ ] Shown among saved items.
  - [ ] Publisher not told.
  - [ ] Twice is once.
- **Test plan:** unit (follow stored), manual script (follow a listing and read the saved items).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing at commit 37105ab and no rule covers following one for changes.
- **Arabic and RTL:** Direction independent.

### MKT-22701 A change the follower hears about

- **Parent / sub-features:** child of MKT-22700, children MKT-22701.1 (the news), MKT-22701.2 (the reader), MKT-22701.3 (limits)
- **What it does:** Tells a follower about a change that matters to them, and never about every change the listing has.
- **Rules and edge cases:**
  - 1. A follower hears about a new version, a price change, and a withdrawal, and the app never sends one message for each, on the rule in MKT-22700.
  - 2. The app never sends a follower a message about a screenshot being reordered, on the rule in MKT-21703.
  - 3. A follower who opens the message reaches the listing at the part that changed.
  - 4. The app never sends the same change twice, on the rule in MKT-22700.
  - 5. A change the publisher makes and undoes within a day is not sent, on the rule in MKT-11000.
  - 6. The app never sends a follower a message about another listing, on the rule in MKT-18901.
  - 7. A follower hears about a withdrawal once and the app never sends more after it, on the rule in MKT-22703.
- **Data:** the listing's own changes and the reader's own follow.
- **API and events:** none.
- **UI:** the listing; states: change sent.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's changes.
- **Dependencies:** MKT-22700.
- **Acceptance:**
  - [ ] Only what matters.
  - [ ] One message.
  - [ ] Opens at the change.
  - [ ] Never twice.
  - [ ] Withdrawal once.
- **Test plan:** unit (which changes count), manual script (ship a version on a followed listing).
- **Sources:** our design.
- **Baseline:** no rule covers the news a follower hears at commit 37105ab.
- **Arabic and RTL:** The message follows the reader's own direction.

### MKT-22702 A follow the reader ends

- **Parent / sub-features:** child of MKT-22700, children MKT-22702.1 (the end), MKT-22702.2 (the reader), MKT-22702.3 (limits)
- **What it does:** Stops the news when a reader ends a follow, and never keeps the listing out of their saved items on its own.
- **Rules and edge cases:**
  - 1. A reader who ends a follow hears nothing more about the listing, on the rule in MKT-22700.
  - 2. The app never removes the listing from the reader's own saved items, on the rule in MKT-19200.
  - 3. A message already sent before the end still reaches the reader.
  - 4. The app never tells the publisher a reader ended a follow, on the rule in MKT-22704.
  - 5. A reader who follows the same listing again hears about changes from then on and the app never sends the ones they missed.
  - 6. The app never counts an ended follow as a change to the listing.
  - 7. A reader who ends a follow on one device ends it everywhere, on the rule in MKT-11304.
- **Data:** the reader's own follow.
- **API and events:** none.
- **UI:** the listing; states: follow ended.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing; the follow in `apps/web/src/lib/query-keys.ts`.
- **Dependencies:** MKT-22700.
- **Acceptance:**
  - [ ] No more news.
  - [ ] Saved item kept.
  - [ ] Sent message arrives.
  - [ ] Publisher not told.
  - [ ] No missed changes sent.
- **Test plan:** unit (follow removed), manual script (end a follow and change the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a follow ended by the reader at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22703 A follow on a listing that is withdrawn

- **Parent / sub-features:** child of MKT-22700, children MKT-22703.1 (the withdrawal), MKT-22703.2 (the reader), MKT-22703.3 (limits)
- **What it does:** Ends a follow when the publisher withdraws the item, and never keeps a follower waiting for news that cannot come.
- **Rules and edge cases:**
  - 1. A withdrawal ends every follow of the listing and the app never keeps one open, on the rule in MKT-9900.
  - 2. A follower hears the withdrawal once, on the rule in MKT-22701.
  - 3. The app never shows a follower a listing that is gone when they open the message, on the rule in MKT-19802.
  - 4. A publisher who lists the item again starts with no followers, on the rule in MKT-22700.
  - 5. The app never keeps the listing in the reader's own saved items as a live one, on the rule in MKT-19200.
  - 6. The app never tells a follower why the item was withdrawn.
  - 7. A follower who ends the follow before the withdrawal hears nothing, on the rule in MKT-22702.
- **Data:** the reader's own follow and the listing's own state.
- **API and events:** none.
- **UI:** the listing; states: withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's state.
- **Dependencies:** MKT-22700.
- **Acceptance:**
  - [ ] Follows ended.
  - [ ] One message.
  - [ ] Nothing shown that is gone.
  - [ ] Relisting has none.
  - [ ] No reason given.
- **Test plan:** unit (follows cleared), manual script (withdraw a followed item and open the message).
- **Sources:** our design.
- **Baseline:** no rule covers a follow on a withdrawn listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22704 What a follow never changes

- **Parent / sub-features:** child of MKT-22700, children MKT-22704.1 (the limits), MKT-22704.2 (the reader), MKT-22704.3 (limits)
- **What it does:** Keeps a follow the reader's own way of hearing about one listing, and never a change to the listing or a fact the publisher sees.
- **Rules and edge cases:**
  - 1. A follow never changes the listing's own version, price, or licence line, on the rule in MKT-11000.
  - 2. A follow never changes the item's own install count, on the rule in MKT-13200.
  - 3. A follow never appears in the publisher's own record as a reader, on the rule in MKT-18702.
  - 4. A follow never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 5. A follow never reaches another reader, on the rule in MKT-22700.
  - 6. A follow never changes what a search result shows, on the rule in MKT-19900.
  - 7. A follow never changes the reader's own saved items beyond adding the listing, on the rule in MKT-19200.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any follow.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-22700.
- **Acceptance:**
  - [ ] Listing untouched.
  - [ ] Counts untouched.
  - [ ] Not in the publisher's record.
  - [ ] Nothing shared.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change to the listing), manual script (follow a listing and read its other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a follow never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
