# 07.375 Design marketplace: a buyer who wants an older version

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer who downloads again is MKT-35900, an update a publisher pushes is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37500 A buyer who wants an older version

- **Parent / sub-features:** child of MKT-35900, children MKT-37500.1 (the version), MKT-37500.2 (the buyer), MKT-37500.3 (limits)
- **What it does:** Lets a buyer get an older version of what they own, and never makes them buy it again.
- **Rules and edge cases:**
  - 1. A buyer gets an older version of what they own, on the rule in MKT-35900.
  - 2. The app never makes a buyer pay for an older version, on the rule in MKT-37504.
  - 3. A buyer who looks sees each version with its day, on the rule in MKT-37500.
  - 4. The app never changes the older version's own files for the list, on the rule in MKT-37500.
  - 5. A buyer who takes one sees it in their library, on the rule in MKT-37502.
  - 6. The app never counts the older version as a new purchase, on the rule in MKT-37504.
  - 7. A buyer who takes it after a year sees it still offered, on the rule in MKT-37501.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the library; states: older version offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Older versions listed.
  - [ ] Nothing to pay.
  - [ ] Days shown.
  - [ ] Files kept.
  - [ ] Offered a year later.
- **Test plan:** unit (version path), manual script (take an older version of an item bought last year).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers getting an older version.
- **Arabic and RTL:** The days read in the buyer's own direction.

### MKT-37501 A publisher who withdraws an older version

- **Parent / sub-features:** child of MKT-37500, children MKT-37501.1 (the withdrawal), MKT-37501.2 (the publisher), MKT-37501.3 (limits)
- **What it does:** Withdraws an older version from the list and leaves it with buyers who already hold it, and never takes it from them.
- **Rules and edge cases:**
  - 1. A withdrawn version stays with buyers who hold it, on the rule in MKT-35900.
  - 2. The app never takes a version from a buyer who holds it, on the rule in MKT-37504.
  - 3. A publisher who withdraws one sees which buyers keep it, on the rule in MKT-37501.
  - 4. The app never changes the listing's own current version for the withdrawal, on the rule in MKT-31900.
  - 5. A new buyer sees only the current version, on the rule in MKT-37500.
  - 6. The app never counts the withdrawal as a retired listing, on the rule in MKT-37504.
  - 7. A publisher who restores it sees it offered again, on the rule in MKT-37501.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the publisher's own page; states: version withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37500.
- **Acceptance:**
  - [ ] Holders keep it.
  - [ ] Nothing taken.
  - [ ] Holders named.
  - [ ] Current version kept.
  - [ ] Restoring works.
- **Test plan:** unit (withdraw path), manual script (withdraw a version and open an old buyer's library).
- **Sources:** our design.
- **Baseline:** no rule covers withdrawing an older version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37502 A version that will not open on a buyer's page

- **Parent / sub-features:** child of MKT-37500, children MKT-37502.1 (the open), MKT-37502.2 (the buyer), MKT-37502.3 (limits)
- **What it does:** Says plainly when an older version will not open on the buyer's own page, and never leaves them with a file that breaks it.
- **Rules and edge cases:**
  - 1. A version that will not open says so plainly, on the rule in MKT-35900.
  - 2. The app never leaves a broken file in a buyer's page, on the rule in MKT-37504.
  - 3. A buyer who sees it gets the current version offered, on the rule in MKT-37502.
  - 4. The app never changes the older version's own files for the line, on the rule in MKT-37502.
  - 5. A buyer who looks sees which page version they need, on the rule in MKT-37500.
  - 6. The app never counts the break as a fault in the publisher, on the rule in MKT-37504.
  - 7. A buyer who asks sees a plain way to reach the publisher, on the rule in MKT-37502.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the library; states: will not open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing broken installed.
  - [ ] Current version offered.
  - [ ] Files kept.
  - [ ] Publisher reachable.
- **Test plan:** unit (open path), manual script (take an older version on a newer page).
- **Sources:** our design.
- **Baseline:** no rule covers a version that will not open at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-37503 A buyer who needs an older version for a client

- **Parent / sub-features:** child of MKT-37500, children MKT-37503.1 (the client), MKT-37503.2 (the buyer), MKT-37503.3 (limits)
- **What it does:** Keeps a buyer's own right to hand an older version to a client, and never widens that right past the licence.
- **Rules and edge cases:**
  - 1. A buyer hands an older version to a client within the licence, on the rule in MKT-35900.
  - 2. The app never widens a buyer's own right past the licence, on the rule in MKT-37504.
  - 3. A buyer who looks sees what the licence allows, on the rule in MKT-37503.
  - 4. The app never changes the licence's own words for the note, on the rule in MKT-26200.
  - 5. A buyer who hands it over sees the version they gave named, on the rule in MKT-37500.
  - 6. The app never counts the hand over as a second purchase, on the rule in MKT-37504.
  - 7. A buyer who needs more sees a plain way to buy a second licence, on the rule in MKT-37503.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the library; states: handed to a client.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37500.
- **Acceptance:**
  - [ ] Within the licence.
  - [ ] Nothing widened.
  - [ ] Licence shown.
  - [ ] Version named.
  - [ ] Second licence offered.
- **Test plan:** unit (client path), manual script (hand an older version to a client).
- **Sources:** our design.
- **Baseline:** no rule covers handing an older version to a client at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37504 What an older version never changes

- **Parent / sub-features:** child of MKT-37500, children MKT-37504.1 (the limits), MKT-37504.2 (the buyer), MKT-37504.3 (limits)
- **What it does:** Keeps an older version one of the item's own files, and never a change to what a buyer paid, their licence or the current version.
- **Rules and edge cases:**
  - 1. An older version never changes what a buyer paid, on the rule in MKT-37504.
  - 2. An older version never changes the listing's own price, on the rule in MKT-25600.
  - 3. An older version never changes the listing's own licence, on the rule in MKT-26200.
  - 4. An older version never changes the current version's own files, on the rule in MKT-37504.
  - 5. An older version never changes a buyer's own library entry, on the rule in MKT-31000.
  - 6. An older version never changes the support period, on the rule in MKT-33300.
  - 7. An older version never changes another buyer's own versions, on the rule in MKT-37504.
- **Data:** none.
- **API and events:** none.
- **UI:** the library; states: any older version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37500.
- **Acceptance:**
  - [ ] Paid amounts kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Current version kept.
  - [ ] Other buyers kept.
- **Test plan:** unit (no stored change), manual script (take an older version and compare the current one).
- **Sources:** our design.
- **Baseline:** no rule covers what an older version never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
