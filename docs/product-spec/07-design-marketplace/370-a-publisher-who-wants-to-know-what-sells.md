# 07.370 Design marketplace: a publisher who wants to know what sells

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer's own library is MKT-31000, a listing's own price is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37000 A publisher who wants to know what sells

- **Parent / sub-features:** child of MKT-31000, children MKT-37000.1 (the summary), MKT-37000.2 (the publisher), MKT-37000.3 (limits)
- **What it does:** Shows a publisher which of their own listings sold most, and never shows them who bought what.
- **Rules and edge cases:**
  - 1. A publisher sees which of their own listings sold most, on the rule in MKT-31000.
  - 2. The app never shows a publisher who bought what, on the rule in MKT-37004.
  - 3. A publisher who looks sees counts per listing in plain words, on the rule in MKT-37000.
  - 4. The app never changes a buyer's own record for the summary, on the rule in MKT-37000.
  - 5. A publisher who looks at one listing sees its own count, on the rule in MKT-37002.
  - 6. The app never counts a refunded sale as a sale, on the rule in MKT-37004.
  - 7. A publisher who looks a week later sees the newer counts, on the rule in MKT-37001.
- **Data:** the publisher's own sales counts.
- **API and events:** none.
- **UI:** the publisher's own page; states: summary.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Counts per listing.
  - [ ] Nobody named.
  - [ ] Stated plainly.
  - [ ] Buyer records kept.
  - [ ] Refunds excluded.
- **Test plan:** unit (summary path), manual script (open the summary with three listings).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a publisher's own sales summary.
- **Arabic and RTL:** Counts read in the publisher's own number format.

### MKT-37001 A summary a publisher reads for one month

- **Parent / sub-features:** child of MKT-37000, children MKT-37001.1 (the month), MKT-37001.2 (the publisher), MKT-37001.3 (limits)
- **What it does:** Shows a month's own sales beside the whole, and never mixes the two into one number.
- **Rules and edge cases:**
  - 1. A month's sales sit beside the whole, on the rule in MKT-31000.
  - 2. The app never mixes a month into the whole in one number, on the rule in MKT-37004.
  - 3. A publisher who picks a month sees its first and last day, on the rule in MKT-37001.
  - 4. The app never changes the listing's own counts for the month, on the rule in MKT-37001.
  - 5. A publisher who looks sees both numbers named, on the rule in MKT-37000.
  - 6. The app never counts the month as a listing, on the rule in MKT-37004.
  - 7. A publisher who picks another month sees the same two numbers for it, on the rule in MKT-37001.
- **Data:** the publisher's own sales counts.
- **API and events:** none.
- **UI:** the publisher's own page; states: one month.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37000.
- **Acceptance:**
  - [ ] Month beside the whole.
  - [ ] Nothing mixed.
  - [ ] Days shown.
  - [ ] Counts kept.
  - [ ] Other months work.
- **Test plan:** unit (month path), manual script (read two different months).
- **Sources:** our design.
- **Baseline:** no rule covers a summary read for one month at commit 37105ab.
- **Arabic and RTL:** The days read in the publisher's own direction.

### MKT-37002 A listing that sold nothing

- **Parent / sub-features:** child of MKT-37000, children MKT-37002.1 (the zero), MKT-37002.2 (the publisher), MKT-37002.3 (limits)
- **What it does:** Shows a listing that sold nothing as a plain zero, and never hides it from the summary.
- **Rules and edge cases:**
  - 1. A listing that sold nothing shows a plain zero, on the rule in MKT-31000.
  - 2. The app never hides a listing with no sales, on the rule in MKT-37004.
  - 3. A publisher who looks sees it listed with the others, on the rule in MKT-37002.
  - 4. The app never changes the listing's own state for the zero, on the rule in MKT-37002.
  - 5. A publisher who looks sees its own views counted apart, on the rule in MKT-37000.
  - 6. The app never counts a view as a sale, on the rule in MKT-37004.
  - 7. A publisher who sells one later sees the zero become one, on the rule in MKT-37002.
- **Data:** the publisher's own sales counts.
- **API and events:** none.
- **UI:** the publisher's own page; states: zero sales.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37000.
- **Acceptance:**
  - [ ] Zero shown.
  - [ ] Nothing hidden.
  - [ ] Listed with others.
  - [ ] Views apart.
  - [ ] First sale shows.
- **Test plan:** unit (zero path), manual script (open a summary with a listing that sold nothing).
- **Sources:** our design.
- **Baseline:** no rule covers a listing that sold nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37003 A summary a publisher wants to keep

- **Parent / sub-features:** child of MKT-37000, children MKT-37003.1 (the keep), MKT-37003.2 (the publisher), MKT-37003.3 (limits)
- **What it does:** Lets a publisher keep a copy of a month's summary, and never sends it anywhere by itself.
- **Rules and edge cases:**
  - 1. A publisher keeps a copy of a month's summary, on the rule in MKT-31000.
  - 2. The app never sends a summary anywhere by itself, on the rule in MKT-37004.
  - 3. A publisher who keeps one sees what it holds, on the rule in MKT-37003.
  - 4. The app never changes the live counts for the copy, on the rule in MKT-37003.
  - 5. A publisher who opens the copy sees the day it was taken, on the rule in MKT-37000.
  - 6. The app never counts the copy as a new listing, on the rule in MKT-37004.
  - 7. A publisher who deletes the copy sees the live counts as before, on the rule in MKT-37003.
- **Data:** the publisher's own sales counts.
- **API and events:** none.
- **UI:** the publisher's own page; states: summary kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37000.
- **Acceptance:**
  - [ ] Copy kept.
  - [ ] Nothing sent.
  - [ ] Contents named.
  - [ ] Live counts kept.
  - [ ] Day shown.
- **Test plan:** unit (keep path), manual script (keep a month's summary and open it later).
- **Sources:** our design.
- **Baseline:** no rule covers a summary a publisher keeps at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37004 What a sales summary never changes

- **Parent / sub-features:** child of MKT-37000, children MKT-37004.1 (the limits), MKT-37004.2 (the buyer), MKT-37004.3 (limits)
- **What it does:** Keeps a summary a count of a publisher's own sales, and never a change to a buyer, a listing or a price.
- **Rules and edge cases:**
  - 1. A summary never shows who bought what, on the rule in MKT-37004.
  - 2. A summary never changes a buyer's own record, on the rule in MKT-37004.
  - 3. A summary never changes a listing's own price, on the rule in MKT-25600.
  - 4. A summary never changes a listing's own reviews, on the rule in MKT-37004.
  - 5. A summary never changes what a buyer paid, on the rule in MKT-37004.
  - 6. A summary never changes another publisher's own counts, on the rule in MKT-37004.
  - 7. A summary never changes the listing's own availability, on the rule in MKT-37004.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher's own page; states: any summary.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37000.
- **Acceptance:**
  - [ ] Nobody named.
  - [ ] Buyer records kept.
  - [ ] Prices kept.
  - [ ] Reviews kept.
  - [ ] Others' counts kept.
- **Test plan:** unit (no stored change), manual script (open a summary and compare a buyer's record).
- **Sources:** our design.
- **Baseline:** no rule covers what a sales summary never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
