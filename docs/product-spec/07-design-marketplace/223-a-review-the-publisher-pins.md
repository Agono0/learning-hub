# 07.223 Design marketplace: a review the publisher pins

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A review is MKT-17600, a review a reader reports is MKT-20700, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-22300 A review the publisher pins

- **Parent / sub-features:** child of MKT-17600, children MKT-22300.1 (the pin), MKT-22300.2 (the reader), MKT-22300.3 (limits)
- **What it does:** Lets a publisher keep one review at the top of the item's own reviews, and never hides the others or changes what it says.
- **Rules and edge cases:**
  - 1. A pinned review sits at the top of the item's own reviews and the app never hides the reviews under it, on the rule in MKT-17600.
  - 2. The app never changes a pinned review's own words or its rating.
  - 3. A reader who sees a pinned review sees that the publisher pinned it, on the rule in MKT-22301.
  - 4. The app never lets a publisher pin their own answer in place of a review, on the rule in MKT-22200.
  - 5. The app never moves a pinned review above the item's own price or install control, on the rule in MKT-5000.
  - 6. A pinned review the reader reports stays pinned until a person looks at it, on the rule in MKT-20700.
  - 7. The app never counts a pinned review twice in the item's own count.
- **Data:** the listing's own pin.
- **API and events:** none.
- **UI:** the listing; states: pinned, not pinned.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's pin.
- **Dependencies:** MKT-17600.
- **Acceptance:**
  - [ ] At the top.
  - [ ] Others still shown.
  - [ ] Words kept.
  - [ ] Pin shown.
  - [ ] Counted once.
- **Test plan:** unit (pin stored), manual script (pin a review and read the item's reviews).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own facts at commit 37105ab and no rule covers a pinned review.
- **Arabic and RTL:** The reviews follow the page's direction.

### MKT-22301 A pin the publisher explains

- **Parent / sub-features:** child of MKT-22300, children MKT-22301.1 (the line), MKT-22301.2 (the reader), MKT-22301.3 (limits)
- **What it does:** Shows why a review is at the top, and never leaves a reader to think it is the best or the newest one.
- **Rules and edge cases:**
  - 1. A pinned review carries a line saying the publisher pinned it and the app never leaves the line out, on the rule in MKT-22300.
  - 2. The app never words the line as a claim that the review is the best one.
  - 3. The app never words the line as a claim that the review is the newest one, on the rule in MKT-17601.
  - 4. The line shows in the page's own language and is never translated, on the rule in MKT-21500.
  - 5. A reader who reads a pinned review with the line still sees its own date, on the rule in MKT-17602.
  - 6. The app never shows the line on a review the publisher did not pin.
  - 7. A publisher who unpins a review leaves the line off, on the rule in MKT-22304.
- **Data:** the listing's own pin.
- **API and events:** none.
- **UI:** the listing; states: line shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's pin.
- **Dependencies:** MKT-22300.
- **Acceptance:**
  - [ ] Line present.
  - [ ] No best claim.
  - [ ] No newest claim.
  - [ ] Date still shown.
  - [ ] Line only on pinned.
- **Test plan:** unit (line text), manual script (pin a review and read it).
- **Sources:** our design.
- **Baseline:** no rule covers a line explaining a pin at commit 37105ab.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-22302 A pin on a review the publisher wrote

- **Parent / sub-features:** child of MKT-22300, children MKT-22302.1 (the review), MKT-22302.2 (the reader), MKT-22302.3 (limits)
- **What it does:** Keeps a publisher from pinning a review they wrote themselves, and never counts it in the item's rating.
- **Rules and edge cases:**
  - 1. A review a publisher wrote about their own item is never pinned and never counted, on the rule in MKT-17600.
  - 2. The app never shows the publisher's own review among the item's reviews, on the rule in MKT-20502.
  - 3. A publisher who writes a review of their own item sees it as their own note only.
  - 4. The app never lets a publisher pin a review from a person who did not install the item, on the rule in MKT-20503.
  - 5. The app never lets a publisher pin a review from a person they pay, on the rule in MKT-18702.
  - 6. A review the app cannot tell apart from a paid one is not pinned, on the rule in MKT-20504.
  - 7. The app never shows a reader that a review was not pinned for this reason.
- **Data:** the listing's own pin and the review's own author.
- **API and events:** none.
- **UI:** the listing; states: own review, other review.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's pin.
- **Dependencies:** MKT-22300.
- **Acceptance:**
  - [ ] Own review never pinned.
  - [ ] Not counted.
  - [ ] Not shown among reviews.
  - [ ] Uninstalled reviewer not pinned.
  - [ ] Nothing told.
- **Test plan:** unit (pin refused), manual script (try to pin a review the publisher wrote).
- **Sources:** our design.
- **Baseline:** no rule covers a pin on a publisher's own review at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22303 A pin on an item with one review

- **Parent / sub-features:** child of MKT-22300, children MKT-22303.1 (the count), MKT-22303.2 (the reader), MKT-22303.3 (limits)
- **What it does:** Keeps a pin from being the whole of an item's reviews, and never shows a reader a pinned review as if it stood for the rest.
- **Rules and edge cases:**
  - 1. An item with one review shows it without a pin control and the app never offers a pin there, on the rule in MKT-22300.
  - 2. An item whose other reviews were removed shows the pinned one and says how many remain, on the rule in MKT-17600.
  - 3. The app never shows a pinned review's own rating as the item's rating, on the rule in MKT-17601.
  - 4. A reader who sees one pinned review and no others sees the item's own count of reviews.
  - 5. The app never fills an item's empty reviews with a pinned one from another item.
  - 6. The app never keeps a pin on an item whose reviews a person removed, on the rule in MKT-20700.
  - 7. The app never shows a pin on an item with no reviews at all.
- **Data:** the listing's own pin and count of reviews.
- **API and events:** none.
- **UI:** the listing; states: one review, many.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's pin.
- **Dependencies:** MKT-22300.
- **Acceptance:**
  - [ ] No pin with one review.
  - [ ] Count shown.
  - [ ] Rating not taken from the pin.
  - [ ] Nothing borrowed.
  - [ ] No pin on none.
- **Test plan:** unit (pin refused at one review), manual script (read an item with a single review).
- **Sources:** our design.
- **Baseline:** no rule covers a pin on an item with one review at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22304 What a pin never changes

- **Parent / sub-features:** child of MKT-22300, children MKT-22304.1 (the limits), MKT-22304.2 (the reader), MKT-22304.3 (limits)
- **What it does:** Keeps a pin the publisher's own choice of what to show first, and never a change to a review, a rating, or the item.
- **Rules and edge cases:**
  - 1. A pin never changes a review's own words, rating, or date, on the rule in MKT-17600.
  - 2. A pin never changes the item's own rating or count of reviews, on the rule in MKT-17601.
  - 3. A pin never changes the item's own version, price, or licence line, on the rule in MKT-11000.
  - 4. A pin never changes the order of the reviews under it beyond the one it moves, on the rule in MKT-17602.
  - 5. A pin never reaches a reader who has not opened the listing, on the rule in MKT-22300.
  - 6. A pin never survives the item's own withdrawal, on the rule in MKT-9900.
  - 7. A pin never changes what a search finds for the item, on the rule in MKT-19900.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any pin.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's pin.
- **Dependencies:** MKT-22300.
- **Acceptance:**
  - [ ] Reviews untouched.
  - [ ] Rating untouched.
  - [ ] Item untouched.
  - [ ] Order otherwise kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change to reviews), manual script (pin a review and read the item's rating).
- **Sources:** our design.
- **Baseline:** no rule covers what a pin never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
