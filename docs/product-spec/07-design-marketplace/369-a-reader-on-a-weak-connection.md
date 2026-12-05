# 07.369 Design marketplace: a reader on a weak connection

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer who downloads again a year later is MKT-35900, a buyer's own library is MKT-31000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36900 A reader on a weak connection

- **Parent / sub-features:** child of MKT-35900, children MKT-36900.1 (the download), MKT-36900.2 (the reader), MKT-36900.3 (limits)
- **What it does:** Keeps a download going on a weak connection, and never starts it again from the beginning.
- **Rules and edge cases:**
  - 1. A download carries on after a drop, on the rule in MKT-35900.
  - 2. The app never starts a download again from the beginning, on the rule in MKT-36904.
  - 3. A reader who looks sees how much is left, on the rule in MKT-36900.
  - 4. The app never changes the files the reader already holds, on the rule in MKT-36900.
  - 5. A reader who waits sees the download pick up where it stopped, on the rule in MKT-36902.
  - 6. The app never counts the drop as a failed purchase, on the rule in MKT-36904.
  - 7. A reader who finishes sees every file whole, on the rule in MKT-36901.
- **Data:** the reader's own download.
- **API and events:** none.
- **UI:** the library; states: download interrupted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Carries on.
  - [ ] Nothing restarted.
  - [ ] Time left shown.
  - [ ] Local files kept.
  - [ ] Every file whole.
- **Test plan:** unit (resume path), manual script (drop the network mid download).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a weak connection.
- **Arabic and RTL:** Direction independent.

### MKT-36901 A download that never finishes

- **Parent / sub-features:** child of MKT-36900, children MKT-36901.1 (the stall), MKT-36901.2 (the reader), MKT-36901.3 (limits)
- **What it does:** Says plainly when a download has stopped making progress, and never leaves a reader watching a bar that does not move.
- **Rules and edge cases:**
  - 1. A download that stops making progress says so, on the rule in MKT-35900.
  - 2. The app never leaves a bar that does not move, on the rule in MKT-36904.
  - 3. A reader who sees it gets a plain way to try again, on the rule in MKT-36901.
  - 4. The app never changes the files already down, on the rule in MKT-36901.
  - 5. A reader who tries again sees it carry on from the same place, on the rule in MKT-36900.
  - 6. The app never counts the stall as a fault in the reader, on the rule in MKT-36904.
  - 7. A reader who comes back later sees the download still waiting, on the rule in MKT-36901.
- **Data:** the reader's own download.
- **API and events:** none.
- **UI:** the library; states: stalled.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36900.
- **Acceptance:**
  - [ ] Stall named.
  - [ ] No frozen bar.
  - [ ] Try again offered.
  - [ ] Files kept.
  - [ ] Waiting kept.
- **Test plan:** unit (stall path), manual script (throttle the network to a stop).
- **Sources:** our design.
- **Baseline:** no rule covers a download that never finishes at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-36902 A file that comes down damaged

- **Parent / sub-features:** child of MKT-36900, children MKT-36902.1 (the damage), MKT-36902.2 (the reader), MKT-36902.3 (limits)
- **What it does:** Checks a file after it lands and says plainly when it came down damaged, and never leaves a reader with a file that will not open.
- **Rules and edge cases:**
  - 1. A file is checked after it lands, on the rule in MKT-35900.
  - 2. The app never leaves a damaged file looking whole, on the rule in MKT-36904.
  - 3. A reader who sees it gets the one file again, on the rule in MKT-36902.
  - 4. The app never changes the other files already down, on the rule in MKT-36902.
  - 5. A reader who looks sees which file came down damaged, on the rule in MKT-36900.
  - 6. The app never counts the damage as a fault in the publisher, on the rule in MKT-36904.
  - 7. A reader who asks sees a plain way to reach the publisher, on the rule in MKT-36902.
- **Data:** the reader's own download.
- **API and events:** none.
- **UI:** the library; states: file damaged.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36900.
- **Acceptance:**
  - [ ] Checked after landing.
  - [ ] Nothing looks whole.
  - [ ] One file again.
  - [ ] Other files kept.
  - [ ] Publisher reachable.
- **Test plan:** unit (damage path), manual script (corrupt a file mid download).
- **Sources:** our design.
- **Baseline:** no rule covers a file that comes down damaged at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36903 A reader who downloads over a metered connection

- **Parent / sub-features:** child of MKT-36900, children MKT-36903.1 (the meter), MKT-36903.2 (the reader), MKT-36903.3 (limits)
- **What it does:** Says plainly how big a download is before it starts on a metered connection, and never spends a reader's data without telling them.
- **Rules and edge cases:**
  - 1. A metered connection shows the size before a download, on the rule in MKT-35900.
  - 2. The app never spends a reader's own data without telling them, on the rule in MKT-36904.
  - 3. A reader who looks sees the size in plain words, on the rule in MKT-36903.
  - 4. The app never changes the files for the meter, on the rule in MKT-36903.
  - 5. A reader who waits for a better connection sees it offered later, on the rule in MKT-36900.
  - 6. The app never counts the wait as a failed download, on the rule in MKT-36904.
  - 7. A reader who starts it sees the size counted down, on the rule in MKT-36903.
- **Data:** the reader's own download.
- **API and events:** none.
- **UI:** the library; states: metered connection.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36900.
- **Acceptance:**
  - [ ] Size shown first.
  - [ ] Nothing spent silently.
  - [ ] Size named.
  - [ ] Waiting offered.
  - [ ] Count down works.
- **Test plan:** unit (meter path), manual script (download on a metered connection).
- **Sources:** our design.
- **Baseline:** no rule covers a metered connection at commit 37105ab.
- **Arabic and RTL:** The size reads in the reader's own number format.

### MKT-36904 What a weak connection never changes

- **Parent / sub-features:** child of MKT-36900, children MKT-36904.1 (the limits), MKT-36904.2 (the reader), MKT-36904.3 (limits)
- **What it does:** Keeps a weak connection a state of the reader's own network, and never a change to what they own or what they paid.
- **Rules and edge cases:**
  - 1. A weak connection never changes what the reader owns, on the rule in MKT-31000.
  - 2. A weak connection never changes what the reader paid, on the rule in MKT-36904.
  - 3. A weak connection never changes the listing's own files, on the rule in MKT-36904.
  - 4. A weak connection never changes the reader's own licence, on the rule in MKT-26200.
  - 5. A weak connection never changes another reader's own download, on the rule in MKT-36904.
  - 6. A weak connection never changes the listing's own price, on the rule in MKT-25600.
  - 7. A weak connection never changes the support period, on the rule in MKT-33300.
- **Data:** none.
- **API and events:** none.
- **UI:** the library; states: any weak connection.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36900.
- **Acceptance:**
  - [ ] Ownership kept.
  - [ ] Paid amounts kept.
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Price kept.
- **Test plan:** unit (no stored change), manual script (drop the network and compare the library).
- **Sources:** our design.
- **Baseline:** no rule covers what a weak connection never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
