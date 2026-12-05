# 07.225 Design marketplace: an item whose publisher sets a shorter trial

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A trial an item offers is MKT-15300, a licence line is MKT-9100, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-22500 An item whose publisher sets a shorter trial

- **Parent / sub-features:** child of MKT-15300, children MKT-22500.1 (the trial), MKT-22500.2 (the reader), MKT-22500.3 (limits)
- **What it does:** Lets a publisher shorten an item's trial, and never shortens one a reader is already using.
- **Rules and edge cases:**
  - 1. A shorter trial shows its own length on the listing and the app never shows the old length, on the rule in MKT-15300.
  - 2. A reader who started a trial before the change keeps the length they started with.
  - 3. The app never restarts a trial for a reader who already used one, on the rule in MKT-22501.
  - 4. The app never shortens a trial to less than a day, on the rule in MKT-22504.
  - 5. A shorter trial never changes the item's own price after it, on the rule in MKT-6000.
  - 6. The app never marks a shorter trial as a discount, on the rule in MKT-20900.
  - 7. The app never changes the licence line through the trial's own length, on the rule in MKT-9100.
- **Data:** the listing's own trial length.
- **API and events:** none.
- **UI:** the listing; states: trial length.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial length.
- **Dependencies:** MKT-15300.
- **Acceptance:**
  - [ ] New length shown.
  - [ ] Started trials keep theirs.
  - [ ] No restart.
  - [ ] Price unchanged.
  - [ ] Not a discount.
- **Test plan:** unit (trial length stored), manual script (shorten a trial and read the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own facts at commit 37105ab and no rule covers a shorter trial.
- **Arabic and RTL:** The length follows the page's own direction.

### MKT-22501 A trial a reader already used

- **Parent / sub-features:** child of MKT-22500, children MKT-22501.1 (the trial), MKT-22501.2 (the reader), MKT-22501.3 (limits)
- **What it does:** Keeps a reader from starting a second trial on the same item, and never shows them a trial control that will refuse them.
- **Rules and edge cases:**
  - 1. A reader who used a trial on an item sees the item's own price and no trial control, on the rule in MKT-22500.
  - 2. The app never offers a second trial on the same item to the same reader, on the rule in MKT-15300.
  - 3. A reader who used a trial on one item can start one on another.
  - 4. The app never counts a trial the reader stopped early as unused.
  - 5. A publisher who removes the trial leaves a reader who used it with what they had.
  - 6. The app never shows the reader a line about a trial they already used, on the rule in MKT-5000.
  - 7. The app never lets a trial run past the item's own licence line, on the rule in MKT-9100.
- **Data:** the reader's own use of the trial.
- **API and events:** none.
- **UI:** the listing; states: trial used, not used.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial length.
- **Dependencies:** MKT-22500.
- **Acceptance:**
  - [ ] No second trial.
  - [ ] No control shown.
  - [ ] Other items fine.
  - [ ] Early stop counts.
  - [ ] Nothing said.
- **Test plan:** unit (trial use recorded), manual script (use a trial and open the listing again).
- **Sources:** our design.
- **Baseline:** no rule covers a trial a reader already used at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22502 A trial whose item changes during it

- **Parent / sub-features:** child of MKT-22500, children MKT-22502.1 (the change), MKT-22502.2 (the reader), MKT-22502.3 (limits)
- **What it does:** Keeps a trial running when the publisher ships a new version, and never extends it or ends it on its own.
- **Rules and edge cases:**
  - 1. A new version of the item during a trial leaves the trial's own end where it was, on the rule in MKT-11000.
  - 2. The app never extends a trial because a version shipped.
  - 3. The app never ends a trial because a version shipped.
  - 4. A reader on a trial sees the new version's own listing the same way as anyone else, on the rule in MKT-22500.
  - 5. The app never counts a version change as a new trial, on the rule in MKT-22501.
  - 6. A publisher who withdraws the item ends the trial at the withdrawal, on the rule in MKT-9900.
  - 7. The app never shows the reader a line about the version during the trial.
- **Data:** the reader's own trial and the item's own version.
- **API and events:** none.
- **UI:** the listing; states: version shipped mid trial.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial length.
- **Dependencies:** MKT-22500.
- **Acceptance:**
  - [ ] End unchanged.
  - [ ] No extension.
  - [ ] No early end.
  - [ ] No new trial counted.
  - [ ] Withdrawal ends it.
- **Test plan:** unit (trial end unchanged), manual script (ship a version during a trial).
- **Sources:** our design.
- **Baseline:** no rule covers a trial whose item changes during it at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22503 A trial a reader asks to end early

- **Parent / sub-features:** child of MKT-22500, children MKT-22503.1 (the end), MKT-22503.2 (the reader), MKT-22503.3 (limits)
- **What it does:** Lets a reader stop a trial before its end, and never starts another one for them afterwards.
- **Rules and edge cases:**
  - 1. A reader who ends a trial early sees the item's own price and the app never keeps the trial control, on the rule in MKT-22501.
  - 2. The app never charges the reader for the part of the trial they did not use, on the rule in MKT-20200.
  - 3. The app never keeps the item installed after the trial ends without the reader's own choice.
  - 4. A reader who ends a trial early can still buy the item at its own price, on the rule in MKT-6000.
  - 5. The app never counts an early end as a refund, on the rule in MKT-20203.
  - 6. The app never tells the publisher which reader ended a trial early.
  - 7. The app never reopens the trial when the reader opens the listing again.
- **Data:** the reader's own trial.
- **API and events:** none.
- **UI:** the listing; states: ended early.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial length.
- **Dependencies:** MKT-22500.
- **Acceptance:**
  - [ ] No control after.
  - [ ] Nothing charged.
  - [ ] Install left to the reader.
  - [ ] Can still buy.
  - [ ] Nothing told.
- **Test plan:** unit (early end recorded), manual script (end a trial early and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a trial ended early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22504 What a trial length never changes

- **Parent / sub-features:** child of MKT-22500, children MKT-22504.1 (the limits), MKT-22504.2 (the reader), MKT-22504.3 (limits)
- **What it does:** Keeps a trial a length the publisher sets on the listing, and never a change to the price, the licence, or a reader's own record.
- **Rules and edge cases:**
  - 1. A trial's length never changes the item's own price, on the rule in MKT-6000.
  - 2. A trial's length never changes the licence line a reader agrees to when they buy, on the rule in MKT-9100.
  - 3. A trial's length never changes the item's own version, on the rule in MKT-11000.
  - 4. A trial's length never changes what a search result shows, on the rule in MKT-19900.
  - 5. A trial's length never reaches a reader who has not opened the listing, on the rule in MKT-22500.
  - 6. A trial's length never survives the item's own withdrawal, on the rule in MKT-9900.
  - 7. A trial's length never appears in a review or in the item's own figure, on the rule in MKT-17600.
- **Data:** the listing's own trial length.
- **API and events:** none.
- **UI:** the listing; states: any trial length.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial length.
- **Dependencies:** MKT-22500.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Version untouched.
  - [ ] Search unchanged.
  - [ ] Nothing elsewhere.
- **Test plan:** unit (trial length has no other effect), manual script (set a trial and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a trial length never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
