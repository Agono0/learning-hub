# 07.303 Design marketplace: a reader whose app is older than the item needs

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader moves to another device is MKT-25900, an item whose pack needs an update is AMB-26800 in the ambient lane, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30300 A reader whose app is older than the item needs

- **Parent / sub-features:** child of MKT-25900, children MKT-30300.1 (the older app), MKT-30300.2 (the publisher), MKT-30300.3 (limits)
- **What it does:** Tells a reader plainly that their app is older than an item needs, and never takes their money first.
- **Rules and edge cases:**
  - 1. A reader whose app is older than the item needs sees one plain line before paying, on the rule in MKT-25900.
  - 2. The app never takes a reader's money before saying the app is too old, on the rule in MKT-30304.
  - 3. A reader who sees the line sees which app version the item needs, on the rule in MKT-30300.
  - 4. The app never installs an item into an app that cannot run it, on the rule in MKT-30300.
  - 5. A publisher who sets a version sees it in plain words on the listing, on the rule in MKT-30301.
  - 6. The app never counts an older app as a broken device, on the rule in MKT-30304.
  - 7. A reader who updates the app sees the item install, on the rule in MKT-30302.
- **Data:** the item's own required app version.
- **API and events:** none.
- **UI:** the item page; states: app too old.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25900.
- **Acceptance:**
  - [ ] Line before paying.
  - [ ] Version named.
  - [ ] Nothing installed.
  - [ ] Version on the listing.
  - [ ] Install after an update.
- **Test plan:** unit (version path), manual script (open an item on an older app version).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an app older than an item needs.
- **Arabic and RTL:** The version words read in the reader's own direction.

### MKT-30301 A publisher who raises the app version an item needs

- **Parent / sub-features:** child of MKT-30300, children MKT-30301.1 (the raise), MKT-30301.2 (the publisher), MKT-30301.3 (limits)
- **What it does:** Applies a higher required version to new buyers only, and never takes an item from a reader who already has it.
- **Rules and edge cases:**
  - 1. A publisher raises the required app version on the item's own page, on the rule in MKT-30300.
  - 2. The app never takes an item from a reader who already has it, on the rule in MKT-30304.
  - 3. A publisher who raises the version sees the new one in plain words on the listing, on the rule in MKT-30301.
  - 4. The app never applies the new version to readers who bought earlier, on the rule in MKT-30301.
  - 5. A reader who bought earlier keeps their own version, on the rule in MKT-30300.
  - 6. The app never counts a raised version as a new item, on the rule in MKT-30304.
  - 7. A reader who reads the listing sees the version before paying, on the rule in MKT-30301.
- **Data:** the item's own required app version.
- **API and events:** none.
- **UI:** the publisher's own page; states: version raised.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30300.
- **Acceptance:**
  - [ ] Version raisable.
  - [ ] Earlier buyers kept.
  - [ ] Version on the listing.
  - [ ] Nothing taken away.
  - [ ] Version before paying.
- **Test plan:** unit (raise path), manual script (raise the version and check an earlier buyer's own app).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who raises the required app version at commit 37105ab.
- **Arabic and RTL:** The version reads in the reader's own direction.

### MKT-30302 An app that updates while the reader waits

- **Parent / sub-features:** child of MKT-30300, children MKT-30302.1 (the update), MKT-30302.2 (the publisher), MKT-30302.3 (limits)
- **What it does:** Lets a reader come back after an app update and install, and never asks them to pay again.
- **Rules and edge cases:**
  - 1. A reader who updates the app can install an item they already paid for, on the rule in MKT-30300.
  - 2. The app never asks a reader to pay again after an app update, on the rule in MKT-30304.
  - 3. A reader who comes back sees the item on their own list, on the rule in MKT-30302.
  - 4. The app never loses a purchase because the app was too old at the time, on the rule in MKT-30302.
  - 5. A publisher who sees the install sees one sale, on the rule in MKT-30301.
  - 6. The app never counts the update as a new purchase, on the rule in MKT-30304.
  - 7. A reader who still cannot install sees one plain line and a way to reach the publisher, on the rule in MKT-30302.
- **Data:** the reader's own purchase.
- **API and events:** none.
- **UI:** the item page; states: app updated.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30300.
- **Acceptance:**
  - [ ] Install after an update.
  - [ ] No second payment.
  - [ ] Purchase kept.
  - [ ] One sale recorded.
  - [ ] Way to reach the publisher.
- **Test plan:** unit (update path), manual script (buy on an old app, update, install).
- **Sources:** our design.
- **Baseline:** no rule covers an app that updates while the reader waits at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-30303 An item that needs a newer phone than the reader has

- **Parent / sub-features:** child of MKT-30300, children MKT-30303.1 (the phone), MKT-30303.2 (the publisher), MKT-30303.3 (limits)
- **What it does:** Says plainly when an item needs a newer phone, and never sells it to a reader who cannot run it.
- **Rules and edge cases:**
  - 1. A reader whose phone is older than an item needs sees one plain line before paying, on the rule in MKT-30300.
  - 2. The app never sells an item to a reader who cannot run it, on the rule in MKT-30304.
  - 3. A reader who sees the line sees what the item needs in plain words, on the rule in MKT-30303.
  - 4. The app never guesses a reader's own phone from their app version alone, on the rule in MKT-30303.
  - 5. A publisher who sets a phone requirement sees it on the listing, on the rule in MKT-30301.
  - 6. The app never counts a phone that is too old as a refund, on the rule in MKT-30304.
  - 7. A reader who moves to a newer phone can buy the item, on the rule in MKT-30303.
- **Data:** the item's own phone requirement.
- **API and events:** none.
- **UI:** the item page; states: phone too old.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30300.
- **Acceptance:**
  - [ ] Line before paying.
  - [ ] Nothing sold.
  - [ ] Requirement in words.
  - [ ] No phone guessed.
  - [ ] Buyable on a newer phone.
- **Test plan:** unit (phone path), manual script (open an item that needs a newer phone).
- **Sources:** our design.
- **Baseline:** no rule covers an item that needs a newer phone than the reader has at commit 37105ab.
- **Arabic and RTL:** The requirement reads in the reader's own direction.

### MKT-30304 What a version check never changes

- **Parent / sub-features:** child of MKT-30300, children MKT-30304.1 (the limits), MKT-30304.2 (the publisher), MKT-30304.3 (limits)
- **What it does:** Keeps a version check a line before paying, and never a change to the item, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A version check never changes an item's own price, on the rule in MKT-25600.
  - 2. A version check never changes an item's own licence, on the rule in MKT-27800.
  - 3. A version check never changes a reader's own purchase, on the rule in MKT-30304.
  - 4. A version check never changes the item's own words or screenshots, on the rule in MKT-30304.
  - 5. A version check never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A version check never changes another reader's own install, on the rule in MKT-30304.
  - 7. A version check never changes what the marketplace stores about a reader beyond their app version, on the rule in MKT-30304.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30300.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Listing words kept.
  - [ ] Other installs kept.
- **Test plan:** unit (no stored change), manual script (open the same item on two app versions).
- **Sources:** our design.
- **Baseline:** no rule covers what a version check never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
