# 07.359 Design marketplace: a buyer who downloads again a year later

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer's own library is MKT-31000, an item whose publisher account closes is MKT-34500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35900 A buyer who downloads again a year later

- **Parent / sub-features:** child of MKT-31000, children MKT-35900.1 (the download), MKT-35900.2 (the buyer), MKT-35900.3 (limits)
- **What it does:** Lets a buyer download their files again a year later, and never makes them buy the item twice.
- **Rules and edge cases:**
  - 1. A buyer downloads again a year later, on the rule in MKT-31000.
  - 2. The app never makes a buyer buy the same item twice, on the rule in MKT-35904.
  - 3. A buyer who downloads sees the version they get in plain words, on the rule in MKT-35900.
  - 4. The app never changes the files they already hold on their own machine, on the rule in MKT-35900.
  - 5. A buyer who looks sees the same item they paid for, on the rule in MKT-31400.
  - 6. The app never counts the download as a new purchase, on the rule in MKT-35904.
  - 7. A buyer who comes back after two years sees the same access, on the rule in MKT-35901.
- **Data:** the buyer's own access to the item.
- **API and events:** none.
- **UI:** the library; states: downloaded again.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Download works.
  - [ ] No second payment.
  - [ ] Version shown.
  - [ ] Local files untouched.
  - [ ] Same access later.
- **Test plan:** unit (access path), manual script (download an item bought a year before).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers downloading an old purchase again.
- **Arabic and RTL:** The version line reads in the buyer's own direction.

### MKT-35901 A buyer whose item has had four updates since

- **Parent / sub-features:** child of MKT-35900, children MKT-35901.1 (the versions), MKT-35901.2 (the buyer), MKT-35901.3 (limits)
- **What it does:** Shows a buyer which version they hold and which they can get, and never silently swaps their files.
- **Rules and edge cases:**
  - 1. A buyer sees which version they hold, on the rule in MKT-31000.
  - 2. The app never silently swaps a buyer's own files for a newer version, on the rule in MKT-35904.
  - 3. A buyer who looks sees the version they can get in plain words, on the rule in MKT-35901.
  - 4. The app never changes the older version's own availability, on the rule in MKT-35901.
  - 5. A buyer who takes the newer one sees it in their library, on the rule in MKT-31900.
  - 6. The app never counts an older version as withdrawn, on the rule in MKT-35904.
  - 7. A buyer who wants the older one back sees it offered, on the rule in MKT-35901.
- **Data:** the buyer's own access to the item.
- **API and events:** none.
- **UI:** the library; states: versions listed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Held version shown.
  - [ ] Nothing swapped.
  - [ ] Newer version named.
  - [ ] Older still there.
  - [ ] Older available again.
- **Test plan:** unit (version path), manual script (take an update and then ask for the old one).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer whose item has had several updates at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35902 A buyer whose publisher account has closed

- **Parent / sub-features:** child of MKT-35900, children MKT-35902.1 (the closed account), MKT-35902.2 (the buyer), MKT-35902.3 (limits)
- **What it does:** Keeps a buyer's files reachable after the publisher's account closes, and never leaves them with a link that leads nowhere.
- **Rules and edge cases:**
  - 1. A buyer keeps access after the publisher's account closes, on the rule in MKT-34500.
  - 2. The app never leaves a buyer with a link that leads nowhere, on the rule in MKT-35904.
  - 3. A buyer who looks sees the account state in plain words, on the rule in MKT-35902.
  - 4. The app never changes the files the buyer already holds, on the rule in MKT-35902.
  - 5. A buyer who downloads sees the last version the publisher shipped, on the rule in MKT-35900.
  - 6. The app never counts the closed account as a refund, on the rule in MKT-35904.
  - 7. A buyer who asks for support sees plainly that none is left, on the rule in MKT-35902.
- **Data:** the buyer's own access to the item.
- **API and events:** none.
- **UI:** the library; states: publisher gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Access kept.
  - [ ] No dead link.
  - [ ] State shown.
  - [ ] Files kept.
  - [ ] No support promised.
- **Test plan:** unit (closed account path), manual script (download an item from a closed account).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer whose publisher account has closed at commit 37105ab.
- **Arabic and RTL:** The state line reads in the buyer's own direction.

### MKT-35903 A buyer who asks for the files on a new machine

- **Parent / sub-features:** child of MKT-35900, children MKT-35903.1 (the machine), MKT-35903.2 (the buyer), MKT-35903.3 (limits)
- **What it does:** Lets a buyer sign in on a new machine and get their files, and never counts a new machine as a new buyer.
- **Rules and edge cases:**
  - 1. A buyer signs in on a new machine and gets their files, on the rule in MKT-31000.
  - 2. The app never counts a new machine as a new buyer, on the rule in MKT-35904.
  - 3. A buyer who signs in sees their library as before, on the rule in MKT-35903.
  - 4. The app never changes the buyer's own sign-in on the old machine, on the rule in MKT-35903.
  - 5. A buyer who downloads sees the same files as on the old one, on the rule in MKT-35900.
  - 6. The app never counts a second download as a second licence, on the rule in MKT-35904.
  - 7. A buyer who loses the old machine still reaches everything, on the rule in MKT-35903.
- **Data:** the buyer's own access to the item.
- **API and events:** none.
- **UI:** the library; states: new machine.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Files on the new machine.
  - [ ] Same buyer.
  - [ ] Library as before.
  - [ ] Old sign-in kept.
  - [ ] Lost machine no loss.
- **Test plan:** unit (machine path), manual script (sign in on a second machine and download).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer asking for files on a new machine at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35904 What downloading again never changes

- **Parent / sub-features:** child of MKT-35900, children MKT-35904.1 (the limits), MKT-35904.2 (the buyer), MKT-35904.3 (limits)
- **What it does:** Keeps a download a way to get files a buyer already paid for, and never a new purchase, a new licence or a change to the publisher's listing.
- **Rules and edge cases:**
  - 1. A download never changes what the buyer paid, on the rule in MKT-35904.
  - 2. A download never changes the listing's own price, on the rule in MKT-25600.
  - 3. A download never changes the listing's own licence, on the rule in MKT-26200.
  - 4. A download never changes the publisher's own buyer count, on the rule in MKT-35904.
  - 5. A download never changes the item's own files, on the rule in MKT-35904.
  - 6. A download never changes another buyer's own access, on the rule in MKT-35904.
  - 7. A download never changes the support period, on the rule in MKT-33300.
- **Data:** none.
- **API and events:** none.
- **UI:** the library; states: any download.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Paid amount kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Buyer count kept.
  - [ ] Others untouched.
- **Test plan:** unit (no stored change), manual script (download three times and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what downloading again never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
