# 07.374 Design marketplace: a listing whose files sit elsewhere

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing installed into a shared page is MKT-35500, a publisher who ships a fix is MKT-36800, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37400 A listing whose files sit elsewhere

- **Parent / sub-features:** child of MKT-35500, children MKT-37400.1 (the host), MKT-37400.2 (the publisher), MKT-37400.3 (limits)
- **What it does:** Sells a listing whose files sit on the publisher's own host, and never sends a buyer to a host the publisher has not named.
- **Rules and edge cases:**
  - 1. A listing names the host its files sit on, on the rule in MKT-35500.
  - 2. The app never sends a buyer to a host the publisher has not named, on the rule in MKT-37404.
  - 3. A publisher who lists one sees the host named, on the rule in MKT-37400.
  - 4. The app never changes the item's own files for the host, on the rule in MKT-37400.
  - 5. A buyer who looks sees where the files come from before paying, on the rule in MKT-37402.
  - 6. The app never counts the host as a second listing, on the rule in MKT-37404.
  - 7. A publisher who moves the files sees the new host named, on the rule in MKT-37401.
- **Data:** the listing's own file locations.
- **API and events:** none.
- **UI:** the listing; states: files elsewhere.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35500.
- **Acceptance:**
  - [ ] Host named.
  - [ ] Nothing unnamed.
  - [ ] Shown before paying.
  - [ ] Files kept.
  - [ ] Moving works.
- **Test plan:** unit (host path), manual script (open a listing hosted elsewhere).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers files sitting on another host.
- **Arabic and RTL:** Direction independent.

### MKT-37401 A host that stops answering

- **Parent / sub-features:** child of MKT-37400, children MKT-37401.1 (the outage), MKT-37401.2 (the buyer), MKT-37401.3 (limits)
- **What it does:** Says plainly when the publisher's own host stops answering, and never blames the buyer's connection for it.
- **Rules and edge cases:**
  - 1. A host that stops answering is named plainly, on the rule in MKT-35500.
  - 2. The app never blames a buyer's own connection for it, on the rule in MKT-37404.
  - 3. A buyer who looks sees the host named with the line, on the rule in MKT-37401.
  - 4. The app never changes the buyer's own library for the outage, on the rule in MKT-37401.
  - 5. A buyer who waits sees the files when the host answers, on the rule in MKT-37400.
  - 6. The app never counts the outage as a removed listing, on the rule in MKT-37404.
  - 7. A buyer who asks sees a plain way to reach the publisher, on the rule in MKT-37401.
- **Data:** the listing's own file locations.
- **API and events:** none.
- **UI:** the library; states: host down.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37400.
- **Acceptance:**
  - [ ] Host named.
  - [ ] Buyer not blamed.
  - [ ] Library kept.
  - [ ] Files return.
  - [ ] Publisher reachable.
- **Test plan:** unit (outage path), manual script (block the host and open the library).
- **Sources:** our design.
- **Baseline:** no rule covers a host that stops answering at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-37402 A host the buyer does not trust

- **Parent / sub-features:** child of MKT-37400, children MKT-37402.1 (the doubt), MKT-37402.2 (the buyer), MKT-37402.3 (limits)
- **What it does:** Shows a buyer what the host is before they download, and never asks them to sign in there with this account.
- **Rules and edge cases:**
  - 1. A buyer sees what the host is before downloading, on the rule in MKT-35500.
  - 2. The app never asks a buyer to sign in to a host with this account, on the rule in MKT-37404.
  - 3. A buyer who looks sees the host's own address in plain words, on the rule in MKT-37402.
  - 4. The app never changes the item's own files for the note, on the rule in MKT-37402.
  - 5. A buyer who downloads gets a plain file with no account needed, on the rule in MKT-37400.
  - 6. The app never counts the doubt as a complaint, on the rule in MKT-37404.
  - 7. A buyer who would rather not sees a plain way to ask the publisher, on the rule in MKT-37402.
- **Data:** the listing's own file locations.
- **API and events:** none.
- **UI:** the library; states: host shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37400.
- **Acceptance:**
  - [ ] Host shown.
  - [ ] No sign-in asked.
  - [ ] Address named.
  - [ ] Files kept.
  - [ ] Asking offered.
- **Test plan:** unit (doubt path), manual script (download from a host the buyer has not seen).
- **Sources:** our design.
- **Baseline:** no rule covers a host the buyer does not trust at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37403 A host that changes its own address

- **Parent / sub-features:** child of MKT-37400, children MKT-37403.1 (the change), MKT-37403.2 (the publisher), MKT-37403.3 (limits)
- **What it does:** Points a listing at a host's new address, and never leaves a buyer with a link that stops working.
- **Rules and edge cases:**
  - 1. A listing follows its host's new address, on the rule in MKT-35500.
  - 2. The app never leaves a buyer with a link that stops working, on the rule in MKT-37404.
  - 3. A publisher who changes it sees the new address named, on the rule in MKT-37403.
  - 4. The app never changes the item's own files for the address, on the rule in MKT-37403.
  - 5. A buyer who downloads sees the files from the new address, on the rule in MKT-37400.
  - 6. The app never counts the change as a new listing, on the rule in MKT-37404.
  - 7. A buyer who kept the old link sees it lead to the new one, on the rule in MKT-37403.
- **Data:** the listing's own file locations.
- **API and events:** none.
- **UI:** the publisher's own page; states: address changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37400.
- **Acceptance:**
  - [ ] Follows the change.
  - [ ] No dead links.
  - [ ] New address named.
  - [ ] Files kept.
  - [ ] Old links lead on.
- **Test plan:** unit (address path), manual script (change the host address and use an old link).
- **Sources:** our design.
- **Baseline:** no rule covers a host that changes its own address at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37404 What a host never changes

- **Parent / sub-features:** child of MKT-37400, children MKT-37404.1 (the limits), MKT-37404.2 (the buyer), MKT-37404.3 (limits)
- **What it does:** Keeps a host where files sit, and never a change to the listing, its price or a buyer's own account.
- **Rules and edge cases:**
  - 1. A host never changes the listing's own price, on the rule in MKT-25600.
  - 2. A host never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A host never changes what a buyer paid, on the rule in MKT-37404.
  - 4. A host never asks a buyer for this account's own password, on the rule in MKT-37404.
  - 5. A host never changes the item's own other files, on the rule in MKT-37404.
  - 6. A host never changes the support period, on the rule in MKT-33300.
  - 7. A host never changes another listing's own file locations, on the rule in MKT-37404.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any host.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37400.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] No password asked.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (download from a host and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a host never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
