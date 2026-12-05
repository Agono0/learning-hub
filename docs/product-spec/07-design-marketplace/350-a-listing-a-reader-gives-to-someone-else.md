# 07.350 Design marketplace: a listing a reader gives to someone else

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who buys the same item twice is MKT-30700, moving an item between own accounts is MKT-34900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35000 A listing a reader gives to someone else

- **Parent / sub-features:** child of MKT-30700, children MKT-35000.1 (the gift), MKT-35000.2 (the buyer), MKT-35000.3 (limits)
- **What it does:** Lets a buyer pay for a listing for another person, and never gives the giver a copy for themselves.
- **Rules and edge cases:**
  - 1. A buyer pays for a listing for another person, on the rule in MKT-30700.
  - 2. The app never gives the giver a copy for themselves, on the rule in MKT-35004.
  - 3. A buyer who gives one sees who it goes to and what it costs, on the rule in MKT-35000.
  - 4. The app never changes the listing's own licence for a gift, on the rule in MKT-26200.
  - 5. A person who receives it sees it in their own library, on the rule in MKT-35002.
  - 6. The app never counts a gift as two sales, on the rule in MKT-35004.
  - 7. A buyer who gives to a second person sees two separate gifts, on the rule in MKT-35001.
- **Data:** the listing's own purchases.
- **API and events:** none.
- **UI:** the checkout; states: gift.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30700.
- **Acceptance:**
  - [ ] Gift paid for.
  - [ ] Nothing kept by the giver.
  - [ ] Recipient and amount shown.
  - [ ] Licence kept.
  - [ ] Two gifts separate.
- **Test plan:** unit (gift path), manual script (buy a listing as a gift).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing paid for another person.
- **Arabic and RTL:** The amount reads in the buyer's own direction.

### MKT-35001 A gift nobody opens

- **Parent / sub-features:** child of MKT-35000, children MKT-35001.1 (the waiting gift), MKT-35001.2 (the buyer), MKT-35001.3 (limits)
- **What it does:** Says plainly to the buyer when a gift has not been opened, and never opens it for them.
- **Rules and edge cases:**
  - 1. A buyer sees when a gift has not been opened, on the rule in MKT-30700.
  - 2. The app never opens a gift for the buyer, on the rule in MKT-35004.
  - 3. A buyer who looks sees how long it has waited, on the rule in MKT-35001.
  - 4. The app never changes the gift's own recipient, on the rule in MKT-35001.
  - 5. A person who opens it later sees it work as any other, on the rule in MKT-35000.
  - 6. The app never counts an unopened gift as a refund, on the rule in MKT-35004.
  - 7. A buyer who takes a gift back sees the way to do that before it is opened, on the rule in MKT-35001.
- **Data:** the listing's own purchases.
- **API and events:** none.
- **UI:** the buyer's own page; states: gift waiting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35000.
- **Acceptance:**
  - [ ] Waiting shown.
  - [ ] Nothing opened for them.
  - [ ] Time shown.
  - [ ] Recipient kept.
  - [ ] Taking back possible.
- **Test plan:** unit (waiting path), manual script (send a gift and leave it unopened).
- **Sources:** our design.
- **Baseline:** no rule covers a gift nobody opens at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-35002 A gift to a person who has no account here

- **Parent / sub-features:** child of MKT-35000, children MKT-35002.1 (no account), MKT-35002.2 (the buyer), MKT-35002.3 (limits)
- **What it does:** Holds a gift for a person who has no account yet, and never puts it in someone else's library by mistake.
- **Rules and edge cases:**
  - 1. A gift to a person with no account waits for them to make one, on the rule in MKT-30700.
  - 2. The app never puts a gift in someone else's library, on the rule in MKT-35004.
  - 3. A buyer who gives one sees one plain line that it waits, on the rule in MKT-35002.
  - 4. The app never changes the listing's own price for the wait, on the rule in MKT-35002.
  - 5. A person who makes an account sees the gift waiting, on the rule in MKT-35000.
  - 6. The app never counts a waiting gift as an unopened one by the person, on the rule in MKT-35004.
  - 7. A buyer who gave to the wrong address sees the way to take it back, on the rule in MKT-35002.
- **Data:** the listing's own purchases.
- **API and events:** none.
- **UI:** the buyer's own page; states: gift waiting for an account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35000.
- **Acceptance:**
  - [ ] Waits for an account.
  - [ ] Nothing to the wrong person.
  - [ ] Line shown.
  - [ ] Price kept.
  - [ ] Taking back possible.
- **Test plan:** unit (no account path), manual script (send a gift to an address with no account).
- **Sources:** our design.
- **Baseline:** no rule covers a gift to a person with no account at commit 37105ab.
- **Arabic and RTL:** Direction follows the buyer's own reading direction.

### MKT-35003 A gift the recipient wants to pass on

- **Parent / sub-features:** child of MKT-35000, children MKT-35003.1 (the pass on), MKT-35003.2 (the recipient), MKT-35003.3 (limits)
- **What it does:** Says plainly that a gift is for the person it was given to, and never lets them pass it on as a fresh gift.
- **Rules and edge cases:**
  - 1. A recipient asking to pass a gift on sees one plain line, on the rule in MKT-30700.
  - 2. The app never turns a gift into a fresh one for someone else, on the rule in MKT-35004.
  - 3. A recipient who asks sees what the licence allows them to do, on the rule in MKT-26200.
  - 4. The app never changes the gift's own record for the ask, on the rule in MKT-35003.
  - 5. A recipient who uses the item sees it in their own library, on the rule in MKT-35000.
  - 6. The app never counts a refused pass on as a refund, on the rule in MKT-35004.
  - 7. A recipient who asks twice sees the same plain line, on the rule in MKT-35003.
- **Data:** the listing's own purchases.
- **API and events:** none.
- **UI:** the library; states: pass on refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing passed on.
  - [ ] Licence rule stated.
  - [ ] Record kept.
  - [ ] Item still theirs.
- **Test plan:** unit (pass on path), manual script (ask to pass a gift on).
- **Sources:** our design.
- **Baseline:** no rule covers a recipient passing a gift on at commit 37105ab.
- **Arabic and RTL:** The line reads in the recipient's own direction.

### MKT-35004 What a gift never changes

- **Parent / sub-features:** child of MKT-35000, children MKT-35004.1 (the limits), MKT-35004.2 (the buyer), MKT-35004.3 (limits)
- **What it does:** Keeps a gift a purchase for one other person, and never a change to the item, its licence or the giver's own library.
- **Rules and edge cases:**
  - 1. A gift never changes the item's own files, on the rule in MKT-35004.
  - 2. A gift never changes the listing's own licence kind, on the rule in MKT-26200.
  - 3. A gift never changes the support period, on the rule in MKT-33300.
  - 4. A gift never changes the giver's own library, on the rule in MKT-35004.
  - 5. A gift never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A gift never changes the price other buyers see, on the rule in MKT-35004.
  - 7. A gift never changes the recipient's own other purchases, on the rule in MKT-35004.
- **Data:** none.
- **API and events:** none.
- **UI:** the checkout; states: any gift.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35000.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Giver's library kept.
  - [ ] Price kept.
- **Test plan:** unit (no stored change), manual script (send a gift and compare both libraries).
- **Sources:** our design.
- **Baseline:** no rule covers what a gift never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
