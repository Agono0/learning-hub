# 07.226 Design marketplace: an item whose publisher sets a refund window

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A refund is MKT-20203, an item's own price is MKT-6000, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-22600 An item whose publisher sets a refund window

- **Parent / sub-features:** child of MKT-20203, children MKT-22600.1 (the window), MKT-22600.2 (the reader), MKT-22600.3 (limits)
- **What it does:** Shows how long a buyer has to ask for their money back, and never leaves a reader to find it after they pay.
- **Rules and edge cases:**
  - 1. A refund window shows on the listing before the buy control and the app never shows it only after a purchase, on the rule in MKT-20203.
  - 2. The app never states a window the publisher did not set, on the rule in MKT-22604.
  - 3. A reader who buys sees the same window they read, on the rule in MKT-6000.
  - 4. The app never counts the window from a date other than the purchase, on the rule in MKT-22601.
  - 5. A window the publisher shortens later does not change one a buyer already has, on the rule in MKT-22602.
  - 6. The app never words the window as a promise of a refund.
  - 7. An item with no window says so plainly, on the rule in MKT-20200.
- **Data:** the listing's own refund window.
- **API and events:** none.
- **UI:** the listing; states: window set, none set.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's refund window.
- **Dependencies:** MKT-20203.
- **Acceptance:**
  - [ ] Window before the buy control.
  - [ ] No invented window.
  - [ ] Same after purchase.
  - [ ] Counted from purchase.
  - [ ] None stated plainly.
- **Test plan:** unit (window stored), manual script (read a listing with a refund window and buy the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own terms at commit 37105ab and no rule covers a refund window.
- **Arabic and RTL:** The window's own words follow the page's direction.

### MKT-22601 A refund asked for near the window's end

- **Parent / sub-features:** child of MKT-22600, children MKT-22601.1 (the ask), MKT-22601.2 (the reader), MKT-22601.3 (limits)
- **What it does:** Takes a refund request made before the window closes even if a person reads it later, and never closes the window on the reader while they write.
- **Rules and edge cases:**
  - 1. A request sent before the window closes counts as inside it and the app never refuses it for the time a person took to read it, on the rule in MKT-22600.
  - 2. The app never shows a reader a window that closes while they are writing their request, on the rule in MKT-20203.
  - 3. A request sent after the window closes is refused and the app never bends the window for one buyer.
  - 4. The app never counts a request the reader started but did not send.
  - 5. A buyer sees when their own window closes, on the rule in MKT-20200.
  - 6. The app never changes the item's own price while a request is open, on the rule in MKT-6000.
  - 7. The app never shows the publisher a request the buyer withdrew.
- **Data:** the buyer's own purchase and the window.
- **API and events:** none.
- **UI:** the listing; states: request inside the window.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's refund window.
- **Dependencies:** MKT-22600.
- **Acceptance:**
  - [ ] Sent in time counts.
  - [ ] Window does not close mid write.
  - [ ] Late refused.
  - [ ] Unsent not counted.
  - [ ] Closing time shown.
- **Test plan:** unit (request time against the window), manual script (send a request on the window's last day).
- **Sources:** our design.
- **Baseline:** no rule covers a request near the window's end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22602 A window the publisher changes later

- **Parent / sub-features:** child of MKT-22600, children MKT-22602.1 (the change), MKT-22602.2 (the reader), MKT-22602.3 (limits)
- **What it does:** Keeps a buyer's own window as it was when they bought, and never shortens it after the fact.
- **Rules and edge cases:**
  - 1. A window shortened after a purchase leaves that buyer's own window as it was, on the rule in MKT-22600.
  - 2. A window lengthened after a purchase applies to buyers who bought after the change and the app never extends an older one.
  - 3. The app never shows a reader the old window on the listing, on the rule in MKT-22604.
  - 4. A buyer who asks sees the window they bought under, on the rule in MKT-22601.
  - 5. The app never changes a window without the listing's own history showing it, on the rule in MKT-11000.
  - 6. A publisher who removes the window leaves buyers' own windows in place.
  - 7. The app never tells a buyer their window changed.
- **Data:** the listing's own window and the buyer's own purchase.
- **API and events:** none.
- **UI:** the listing; states: window changed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's refund window.
- **Dependencies:** MKT-22600.
- **Acceptance:**
  - [ ] Buyer's window kept.
  - [ ] Listing shows the new one.
  - [ ] History shows the change.
  - [ ] Removal keeps buyers'.
  - [ ] Nothing told.
- **Test plan:** unit (window per purchase), manual script (shorten a window and read the listing and a buyer's own view).
- **Sources:** our design.
- **Baseline:** no rule covers a window changed later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22603 A refund window on an item that is free

- **Parent / sub-features:** child of MKT-22600, children MKT-22603.1 (the free item), MKT-22603.2 (the reader), MKT-22603.3 (limits)
- **What it does:** Keeps a free item from showing a refund window, and never leaves a reader wondering what a window would mean for nothing paid.
- **Rules and edge cases:**
  - 1. A free item shows no refund window and the app never shows one with a zero amount, on the rule in MKT-6000.
  - 2. A publisher who sets a window on a free item sees it saved and not shown, on the rule in MKT-22600.
  - 3. The app never words a window as covering the item's own support.
  - 4. A reader who installs a free item sees no window in their own record, on the rule in MKT-20200.
  - 5. A free item that becomes paid shows its window from the day it changes.
  - 6. The app never refuses a free item because it has no window, on the rule in MKT-9900.
  - 7. The app never shows a window on an item whose price is set by donation, on the rule in MKT-20200.
- **Data:** the listing's own window and its own price.
- **API and events:** none.
- **UI:** the listing; states: free item.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's refund window.
- **Dependencies:** MKT-22600.
- **Acceptance:**
  - [ ] No window on free.
  - [ ] Saved but hidden.
  - [ ] Not shown in the record.
  - [ ] Shown when it becomes paid.
  - [ ] Never refused for none.
- **Test plan:** unit (free item has no window), manual script (read a free item's listing).
- **Sources:** our design.
- **Baseline:** no rule covers a refund window on a free item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22604 What a refund window never changes

- **Parent / sub-features:** child of MKT-22600, children MKT-22604.1 (the limits), MKT-22604.2 (the reader), MKT-22604.3 (limits)
- **What it does:** Keeps a window a term the publisher sets, and never a change to the price, the licence, or a review.
- **Rules and edge cases:**
  - 1. A window never changes the item's own price, on the rule in MKT-6000.
  - 2. A window never changes the licence line a buyer agrees to, on the rule in MKT-9100.
  - 3. A window never changes the item's own version, on the rule in MKT-11000.
  - 4. A window never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 5. A window never reaches a reader who has not opened the listing, on the rule in MKT-22600.
  - 6. A window never survives the item's own withdrawal for new buyers, on the rule in MKT-9900.
  - 7. A window never changes what a search result shows, on the rule in MKT-19900.
- **Data:** the listing's own window.
- **API and events:** none.
- **UI:** the listing; states: any window.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's refund window.
- **Dependencies:** MKT-22600.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Version untouched.
  - [ ] Nothing elsewhere.
  - [ ] Search unchanged.
- **Test plan:** unit (window has no other effect), manual script (set a window and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a refund window never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
