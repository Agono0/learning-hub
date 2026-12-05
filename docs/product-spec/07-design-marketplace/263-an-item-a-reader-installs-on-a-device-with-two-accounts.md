# 07.263 Design marketplace: an item a reader installs on a device with two accounts

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item installed on a second account is MKT-19600, an item installed twice on one device is MKT-17900, and installs live in `packages/db/src/repos/canvas.ts`.

### MKT-26300 An item a reader installs on a device with two accounts

- **Parent / sub-features:** child of MKT-19600, children MKT-26300.1 (the install), MKT-26300.2 (the user), MKT-26300.3 (limits)
- **What it does:** Installs an item into the account the reader is using and never into the other account on the same device.
- **Rules and edge cases:**
  - 1. An install goes into the account the reader is signed in as, on the rule in MKT-19600.
  - 2. The app never installs into the other account on the device, on the rule in MKT-26304.
  - 3. A reader who installs sees which account it went into, on the rule in MKT-26300.
  - 4. The app never shares one account's own install with the other, on the rule in MKT-26304.
  - 5. A reader who switches accounts finds the item in the one they installed it in, on the rule in MKT-26300.
  - 6. The app never counts one install twice because two accounts are on the device, on the rule in MKT-17900.
  - 7. A reader who removes the item in one account leaves the other's own copy, on the rule in MKT-26301.
- **Data:** the item's own install per account.
- **API and events:** none.
- **UI:** the item page; states: two accounts on the device.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-19600.
- **Acceptance:**
  - [ ] Right account.
  - [ ] Other account untouched.
  - [ ] Account shown.
  - [ ] Count once.
  - [ ] Removal per account.
- **Test plan:** unit (two account path), manual script (install in one account, switch, and look for the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds installs per account at commit 37105ab and no rule covers two accounts on one device.
- **Arabic and RTL:** Direction independent.

### MKT-26301 An item removed from one account on a shared device

- **Parent / sub-features:** child of MKT-26300, children MKT-26301.1 (the removal), MKT-26301.2 (the user), MKT-26301.3 (limits)
- **What it does:** Removes an item from the account the reader is in and leaves the other account's copy playing, and never takes the other account's licence.
- **Rules and edge cases:**
  - 1. A removal takes the item out of the account the reader is in, on the rule in MKT-26300.
  - 2. The app never removes the other account's own copy, on the rule in MKT-26304.
  - 3. A reader who removes in one account sees the other's own pages unchanged, on the rule in MKT-26301.
  - 4. The app never keeps a licence in the account it removed from, on the rule in MKT-16200.
  - 5. A reader who removes and then installs again in the same account gets a fresh install, on the rule in MKT-26300.
  - 6. The app never tells the other account that an item was removed, on the rule in MKT-26301.
  - 7. A reader who removes an item the other account paid for leaves that account's own purchase alone, on the rule in MKT-26304.
- **Data:** the item's own install per account.
- **API and events:** none.
- **UI:** the installed list; states: removal in one account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-26300.
- **Acceptance:**
  - [ ] Removed from one account.
  - [ ] Other copy kept.
  - [ ] Licence released.
  - [ ] Fresh install works.
  - [ ] No notice to the other.
- **Test plan:** unit (removal path), manual script (remove an item in one account and open a page in the other).
- **Sources:** our design.
- **Baseline:** no rule covers an item removed from one account on a shared device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26302 A purchase made in one account seen in the other

- **Parent / sub-features:** child of MKT-26300, children MKT-26302.1 (the other view), MKT-26302.2 (the user), MKT-26302.3 (limits)
- **What it does:** Keeps a purchase inside the account that paid and never shows its receipt to the other account on the device.
- **Rules and edge cases:**
  - 1. A purchase's own receipt stays in the account that paid, on the rule in MKT-26300.
  - 2. The app never shows a receipt to the other account on the device, on the rule in MKT-26304.
  - 3. A reader in the other account sees the item as one they do not own, on the rule in MKT-26302.
  - 4. The app never offers the other account a download of a paid item, on the rule in MKT-26304.
  - 5. A reader who buys the same item in both accounts has two receipts, on the rule in MKT-26302.
  - 6. The app never refunds one account because the other asked, on the rule in MKT-22600.
  - 7. A reader who signs out of the paying account leaves its own purchase behind, on the rule in MKT-26300.
- **Data:** the purchase and the account that paid.
- **API and events:** none.
- **UI:** the item page; states: other account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchases per account.
- **Dependencies:** MKT-26300.
- **Acceptance:**
  - [ ] Receipt in one account.
  - [ ] Nothing shown to the other.
  - [ ] No download offered.
  - [ ] Two receipts for two buys.
  - [ ] Refund per account.
- **Test plan:** unit (receipt path), manual script (buy in one account and open the item in the other).
- **Sources:** our design.
- **Baseline:** no rule covers a purchase made in one account seen in the other at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26303 A design a page uses from the other account

- **Parent / sub-features:** child of MKT-26300, children MKT-26303.1 (the page), MKT-26303.2 (the user), MKT-26303.3 (limits)
- **What it does:** Keeps a page built with one account's design from opening in the other account, and never borrows the other account's licence.
- **Rules and edge cases:**
  - 1. A page built with one account's own design opens only in that account, on the rule in MKT-26300.
  - 2. The app never lends the other account's licence to a page, on the rule in MKT-26304.
  - 3. A reader who opens such a page in the other account sees it without the design and says so, on the rule in MKT-26303.
  - 4. The app never installs the design into the other account on its own, on the rule in MKT-26304.
  - 5. A reader who installs the design in the other account sees the page as built, on the rule in MKT-26300.
  - 6. The app never changes the page's own blocks when the design is missing, on the rule in MKT-26303.
  - 7. A reader who copies the page into the other account keeps its blocks and loses the design, on the rule in MKT-26303.
- **Data:** the page's own design reference and the account.
- **API and events:** none.
- **UI:** the page; states: design owned by another account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own design reference.
- **Dependencies:** MKT-26300.
- **Acceptance:**
  - [ ] Opens in one account.
  - [ ] Nothing lent.
  - [ ] Plain line in the other.
  - [ ] Nothing installed alone.
  - [ ] Blocks kept.
- **Test plan:** unit (page path), manual script (build a page in one account and open it in the other).
- **Sources:** our design.
- **Baseline:** no rule covers a design a page uses from the other account at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26304 What two accounts on one device never change

- **Parent / sub-features:** child of MKT-26300, children MKT-26304.1 (the limits), MKT-26304.2 (the user), MKT-26304.3 (limits)
- **What it does:** Keeps each account's own installs, purchases and pages apart, and never lets one account's action reach the other.
- **Rules and edge cases:**
  - 1. One account's install never changes the other's own installed list, on the rule in MKT-26300.
  - 2. One account's purchase never changes the other's own receipts, on the rule in MKT-26302.
  - 3. One account's removal never changes the other's own licence, on the rule in MKT-26301.
  - 4. One account's page never changes the other's own pages, on the rule in MKT-26303.
  - 5. One account's own settings never change the other's, on the rule in MKT-26304.
  - 6. One account's report never stands for the other's, on the rule in MKT-18100.
  - 7. One account's own sign out never changes the other's session, on the rule in MKT-26304.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: two accounts.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs and purchases per account.
- **Dependencies:** MKT-26300.
- **Acceptance:**
  - [ ] Lists kept apart.
  - [ ] Receipts kept apart.
  - [ ] Licences kept apart.
  - [ ] Pages kept apart.
  - [ ] Sign out per account.
- **Test plan:** unit (isolation path), manual script (act in one account and read the other's own lists).
- **Sources:** our design.
- **Baseline:** no rule covers what two accounts on one device never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
