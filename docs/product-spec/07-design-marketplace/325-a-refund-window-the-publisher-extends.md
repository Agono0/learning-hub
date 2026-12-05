# 07.325 Design marketplace: a refund window the publisher extends

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who sets a refund window is MKT-22600, a reader who asks for a refund after an item broke is MKT-25200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32500 A refund window the publisher extends

- **Parent / sub-features:** child of MKT-22600, children MKT-32500.1 (the extension), MKT-32500.2 (the publisher), MKT-32500.3 (limits)
- **What it does:** Extends a listing's own refund window for buyers who already paid, and never shortens one they bought under.
- **Rules and edge cases:**
  - 1. A publisher extends a listing's own refund window, on the rule in MKT-22600.
  - 2. The app never shortens the window a buyer already bought under, on the rule in MKT-32504.
  - 3. A publisher who extends it sees the new window in plain words, on the rule in MKT-32500.
  - 4. The app never changes a refund a buyer already asked for, on the rule in MKT-32500.
  - 5. A buyer who bought before the extension sees the longer window, on the rule in MKT-32502.
  - 6. The app never counts an extension as a new listing, on the rule in MKT-32504.
  - 7. A publisher who extends it again sees the longest window apply, on the rule in MKT-32501.
- **Data:** the listing's own refund window.
- **API and events:** none.
- **UI:** the publisher's own page; states: window extended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-22600.
- **Acceptance:**
  - [ ] Window extended.
  - [ ] Never shortened.
  - [ ] Window stated.
  - [ ] Past refunds kept.
  - [ ] Longest applies.
- **Test plan:** unit (extension path), manual script (extend a window and check an old buyer's view).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an extended refund window.
- **Arabic and RTL:** The window reads in the publisher's own direction.

### MKT-32501 A refund window the publisher shortens

- **Parent / sub-features:** child of MKT-32500, children MKT-32501.1 (the shorter window), MKT-32501.2 (the publisher), MKT-32501.3 (limits)
- **What it does:** Applies a shorter window only to buyers who pay after the change, and never takes the old window from a buyer who already paid.
- **Rules and edge cases:**
  - 1. A shorter window applies to buyers who pay after the change, on the rule in MKT-22600.
  - 2. The app never takes the old window from a buyer who already paid, on the rule in MKT-32504.
  - 3. A publisher who shortens it sees one plain line about buyers who already paid, on the rule in MKT-32501.
  - 4. The app never hides the shorter window from a new buyer, on the rule in MKT-32501.
  - 5. A buyer who paid before the change sees their own window kept, on the rule in MKT-32500.
  - 6. The app never counts a shorter window as a withdrawn listing, on the rule in MKT-32504.
  - 7. A buyer who asks inside their own window sees the ask taken, on the rule in MKT-32501.
- **Data:** the listing's own refund window.
- **API and events:** none.
- **UI:** the publisher's own page; states: window shortened.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32500.
- **Acceptance:**
  - [ ] New buyers only.
  - [ ] Old windows kept.
  - [ ] Line shown.
  - [ ] Window shown to new buyers.
  - [ ] Old asks taken.
- **Test plan:** unit (shorten path), manual script (shorten a window and check both buyers).
- **Sources:** our design.
- **Baseline:** no rule covers a refund window the publisher shortens at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-32502 A buyer who asks for a refund in the last day

- **Parent / sub-features:** child of MKT-32500, children MKT-32502.1 (the last day), MKT-32502.2 (the publisher), MKT-32502.3 (limits)
- **What it does:** Takes a refund ask made on the window's last day, and never refuses it for arriving late in the day.
- **Rules and edge cases:**
  - 1. An ask made on the last day of the window is taken, on the rule in MKT-22600.
  - 2. The app never refuses an ask for the hour it arrived, on the rule in MKT-32504.
  - 3. A buyer who asks sees the day their own window ends, on the rule in MKT-32502.
  - 4. The app never counts an ask on the last day as late, on the rule in MKT-32502.
  - 5. A publisher who sees the ask sees the day it was made, on the rule in MKT-32500.
  - 6. The app never changes a paid price for an ask alone, on the rule in MKT-32504.
  - 7. A buyer who asks the next day sees one plain line that the window ended, on the rule in MKT-32502.
- **Data:** the listing's own refund window.
- **API and events:** none.
- **UI:** the buyer's own page; states: ask on the last day.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32500.
- **Acceptance:**
  - [ ] Last day taken.
  - [ ] Hour not held against.
  - [ ] End day shown.
  - [ ] Not counted late.
  - [ ] Next day stated.
- **Test plan:** unit (last day path), manual script (ask on the last day of a window).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer who asks on the window's last day at commit 37105ab.
- **Arabic and RTL:** The end day reads in the buyer's own direction.

### MKT-32503 A window that differs for two buyers of one listing

- **Parent / sub-features:** child of MKT-32500, children MKT-32503.1 (the difference), MKT-32503.2 (the publisher), MKT-32503.3 (limits)
- **What it does:** Keeps each buyer's own window with the purchase they made, and never applies one buyer's window to another.
- **Rules and edge cases:**
  - 1. Each buyer's own window stays with their own purchase, on the rule in MKT-22600.
  - 2. The app never applies one buyer's window to another, on the rule in MKT-32504.
  - 3. A publisher who looks sees each purchase with the window it came with, on the rule in MKT-32503.
  - 4. The app never changes a buyer's own window for a change to the listing, on the rule in MKT-32503.
  - 5. A buyer who asks sees their own window, not the listing's current one, on the rule in MKT-32500.
  - 6. The app never counts two windows as two listings, on the rule in MKT-32504.
  - 7. A publisher who extends the listing sees old buyers keep the longer of the two, on the rule in MKT-32503.
- **Data:** each purchase's own window.
- **API and events:** none.
- **UI:** the publisher's own page; states: two windows.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32500.
- **Acceptance:**
  - [ ] Windows stay with purchases.
  - [ ] Nothing shared.
  - [ ] Each shown.
  - [ ] Buyer sees their own.
  - [ ] Longer applies.
- **Test plan:** unit (two window path), manual script (buy under one window, change it, buy again).
- **Sources:** our design.
- **Baseline:** no rule covers two windows for one listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-32504 What a refund window never changes

- **Parent / sub-features:** child of MKT-32500, children MKT-32504.1 (the limits), MKT-32504.2 (the publisher), MKT-32504.3 (limits)
- **What it does:** Keeps a window a time to ask for a refund, and never a change to a paid price, a licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. A window never changes a price a buyer already paid, on the rule in MKT-25600.
  - 2. A window never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A window never changes a buyer's own record of a refund already made, on the rule in MKT-32504.
  - 4. A window never changes what a search finds about the item, on the rule in MKT-28900.
  - 5. A window never changes the marketplace's own fee for a past sale, on the rule in MKT-32504.
  - 6. A window never changes another publisher's own listing, on the rule in MKT-32504.
  - 7. A window never changes what the marketplace stores about a buyer, on the rule in MKT-32504.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any window.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32500.
- **Acceptance:**
  - [ ] Paid prices kept.
  - [ ] Licence kept.
  - [ ] Past refunds kept.
  - [ ] Search kept.
  - [ ] Fees kept.
- **Test plan:** unit (no stored change), manual script (change a window and compare past purchases).
- **Sources:** our design.
- **Baseline:** no rule covers what a refund window never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
