# 07.290 Design marketplace: a reader who pays with a code the publisher gave them

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A price the reader pays in two parts is MKT-26700, a card that is refused is MKT-26600, and sale records live in `packages/db/src/repos/canvas.ts`.

### MKT-29000 A reader who pays with a code the publisher gave them

- **Parent / sub-features:** child of MKT-26700, children MKT-29000.1 (the code), MKT-29000.2 (the reader), MKT-29000.3 (limits)
- **What it does:** Takes a code the publisher gave a reader off the price at checkout, and never tells anyone else the code works.
- **Rules and edge cases:**
  - 1. A code takes its own amount off the price at checkout, on the rule in MKT-26700.
  - 2. The app never shows the discounted price to a reader who did not enter the code, on the rule in MKT-29004.
  - 3. A reader who enters a code sees the price before and after it, on the rule in MKT-29000.
  - 4. The app never applies two codes to one purchase, on the rule in MKT-29004.
  - 5. A reader whose code works sees the receipt show both amounts, on the rule in MKT-29000.
  - 6. The app never counts a coded sale as a full price sale in the item's own count, on the rule in MKT-29004.
  - 7. A reader who enters a code that has run out sees one plain line, on the rule in MKT-29001.
- **Data:** the code and the sale.
- **API and events:** none.
- **UI:** the checkout; states: code entered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-26700.
- **Acceptance:**
  - [ ] Amount taken off.
  - [ ] Hidden from others.
  - [ ] Both prices shown.
  - [ ] One code per purchase.
  - [ ] Both amounts on the receipt.
- **Test plan:** unit (code path), manual script (buy with a code and open the receipt).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the sale's own records at commit 37105ab and no rule covers paying with a publisher's code.
- **Arabic and RTL:** Amounts read in the reader's own direction, and the code itself stays as the publisher wrote it.

### MKT-29001 A code that has run out

- **Parent / sub-features:** child of MKT-29000, children MKT-29001.1 (the spent code), MKT-29001.2 (the reader), MKT-29001.3 (limits)
- **What it does:** Tells a reader a code has been used as often as the publisher allowed, and never takes the code anyway at a lower amount.
- **Rules and edge cases:**
  - 1. A spent code is refused in one plain line, on the rule in MKT-29000.
  - 2. The app never takes a spent code at a lower amount, on the rule in MKT-29004.
  - 3. A reader who sees the refusal can pay the full price or stop, on the rule in MKT-29001.
  - 4. The app never charges a reader who stops at the refusal, on the rule in MKT-29001.
  - 5. A reader who pays the full price sees a receipt with the full amount, on the rule in MKT-29000.
  - 6. The app never counts a refusal as a failed payment, on the rule in MKT-29004.
  - 7. A publisher who gives out a new code sees it work for the next reader, on the rule in MKT-29000.
- **Data:** the code and the sale.
- **API and events:** none.
- **UI:** the checkout; states: code spent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29000.
- **Acceptance:**
  - [ ] Refused in one line.
  - [ ] Nothing taken at a lower amount.
  - [ ] Full price offered.
  - [ ] Nothing charged on stopping.
  - [ ] Not a failed payment.
- **Test plan:** unit (spent path), manual script (use a code up and try it again).
- **Sources:** our design.
- **Baseline:** no rule covers a code that has run out at commit 37105ab.
- **Arabic and RTL:** The refusal reads in the reader's own direction.

### MKT-29002 A code for an item that is already free

- **Parent / sub-features:** child of MKT-29000, children MKT-29002.1 (the free item), MKT-29002.2 (the reader), MKT-29002.3 (limits)
- **What it does:** Keeps a code from being spent on an item that costs nothing, and never counts it as used.
- **Rules and edge cases:**
  - 1. A code entered on a free item is not spent, on the rule in MKT-29000.
  - 2. The app never counts a code as used on a free item, on the rule in MKT-29004.
  - 3. A reader who enters one sees a plain line that the item is free, on the rule in MKT-29002.
  - 4. The app never charges a reader for an item the publisher made free, on the rule in MKT-29002.
  - 5. A reader who keeps the code sees it work on another item, on the rule in MKT-29000.
  - 6. The app never turns a free item into a paid one through a code, on the rule in MKT-29004.
  - 7. A publisher who makes an item free sees its own codes stop being spent, on the rule in MKT-29002.
- **Data:** the code and the item.
- **API and events:** none.
- **UI:** the checkout; states: free item.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29000.
- **Acceptance:**
  - [ ] Code not spent.
  - [ ] Line about the free item.
  - [ ] Nothing charged.
  - [ ] Code works elsewhere.
  - [ ] Item stays free.
- **Test plan:** unit (free path), manual script (enter a code on a free item and then on a paid one).
- **Sources:** our design.
- **Baseline:** no rule covers a code for an item that is already free at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-29003 A code the publisher meant for one reader

- **Parent / sub-features:** child of MKT-29000, children MKT-29003.1 (the one reader), MKT-29003.2 (the reader), MKT-29003.3 (limits)
- **What it does:** Lets a code work only for the reader the publisher named, and never for whoever else hears about it.
- **Rules and edge cases:**
  - 1. A code meant for one reader works only under that reader's own account, on the rule in MKT-29000.
  - 2. The app never lets a code meant for one reader work for another, on the rule in MKT-29004.
  - 3. A reader who passes a code on sees it refused for the friend, on the rule in MKT-29003.
  - 4. The app never tells the friend who the code was meant for, on the rule in MKT-29003.
  - 5. A reader who uses their own code sees it spent once, on the rule in MKT-29000.
  - 6. The app never counts a refused code as used by the reader it was meant for, on the rule in MKT-29004.
  - 7. A publisher who gives a code to two readers sees two codes, on the rule in MKT-29000.
- **Data:** the code and the reader it names.
- **API and events:** none.
- **UI:** the checkout; states: code for one reader.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29000.
- **Acceptance:**
  - [ ] Works for the named reader.
  - [ ] Refused for others.
  - [ ] Friend not told who.
  - [ ] Spent once.
  - [ ] Two codes for two readers.
- **Test plan:** unit (named path), manual script (use a named code on a second account).
- **Sources:** our design.
- **Baseline:** no rule covers a code the publisher meant for one reader at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-29004 What a code never changes

- **Parent / sub-features:** child of MKT-29000, children MKT-29004.1 (the limits), MKT-29004.2 (the reader), MKT-29004.3 (limits)
- **What it does:** Keeps a code a way to pay less once, and never a change to the item's own price or to a reader's own licence.
- **Rules and edge cases:**
  - 1. A code never changes the item's own listed price, on the rule in MKT-6000.
  - 2. A code never changes a reader's own licence, on the rule in MKT-16200.
  - 3. A code never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 4. A code never changes another reader's own price, on the rule in MKT-29004.
  - 5. A code never changes the publisher's own earnings beyond the amount taken off, on the rule in MKT-28700.
  - 6. A code never changes the item's own reviews, on the rule in MKT-25800.
  - 7. A code never changes what a search finds for the item, on the rule in MKT-29004.
- **Data:** none.
- **API and events:** none.
- **UI:** the checkout; states: any code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29000.
- **Acceptance:**
  - [ ] Listed price kept.
  - [ ] Licence kept.
  - [ ] Files kept.
  - [ ] Other readers' prices kept.
  - [ ] Reviews kept.
- **Test plan:** unit (no stored change beyond the sale), manual script (buy with a code and compare the item and the earnings).
- **Sources:** our design.
- **Baseline:** no rule covers what a code never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
