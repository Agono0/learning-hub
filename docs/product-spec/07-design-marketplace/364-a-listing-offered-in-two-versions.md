# 07.364 Design marketplace: a listing offered in two versions

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two listings a publisher bundles are MKT-34400, a listing's own price is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36400 A listing offered in two versions

- **Parent / sub-features:** child of MKT-34400, children MKT-36400.1 (the versions), MKT-36400.2 (the publisher), MKT-36400.3 (limits)
- **What it does:** Offers a short version and a full one on one listing, and never sells the short one as if it were the full one.
- **Rules and edge cases:**
  - 1. A publisher offers a short and a full version, on the rule in MKT-34400.
  - 2. The app never sells the short one as the full one, on the rule in MKT-36404.
  - 3. A publisher who sets them sees what each holds in plain words, on the rule in MKT-36400.
  - 4. The app never changes either version's own files for the other, on the rule in MKT-36400.
  - 5. A buyer who looks sees what the short one leaves out, on the rule in MKT-36402.
  - 6. The app never counts the two versions as two listings, on the rule in MKT-36404.
  - 7. A publisher who adds a third version sees each priced apart, on the rule in MKT-36401.
- **Data:** the listing's own versions.
- **API and events:** none.
- **UI:** the listing; states: two versions.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34400.
- **Acceptance:**
  - [ ] Both offered.
  - [ ] Nothing mislabelled.
  - [ ] Contents named.
  - [ ] Files kept apart.
  - [ ] Third version works.
- **Test plan:** unit (version path), manual script (offer two versions and read the short one's page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers two versions on one listing.
- **Arabic and RTL:** Each version's name reads in its own language and direction.

### MKT-36401 A buyer who pays the difference for the full version

- **Parent / sub-features:** child of MKT-36400, children MKT-36401.1 (the difference), MKT-36401.2 (the buyer), MKT-36401.3 (limits)
- **What it does:** Lets a buyer who bought the short version pay only the difference for the full one, and never makes them pay twice.
- **Rules and edge cases:**
  - 1. A buyer pays only the difference for the full version, on the rule in MKT-34400.
  - 2. The app never makes a buyer pay twice for the same work, on the rule in MKT-36404.
  - 3. A buyer who looks sees the difference named, on the rule in MKT-36401.
  - 4. The app never changes the full version's own price for the difference, on the rule in MKT-25600.
  - 5. A buyer who pays sees the full files in their library, on the rule in MKT-36400.
  - 6. The app never counts the difference as a new buyer, on the rule in MKT-36404.
  - 7. A buyer who asks a day later sees the same difference, on the rule in MKT-36401.
- **Data:** the listing's own versions.
- **API and events:** none.
- **UI:** the listing; states: difference offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36400.
- **Acceptance:**
  - [ ] Difference only.
  - [ ] No double payment.
  - [ ] Amount named.
  - [ ] Full files appear.
  - [ ] Same later.
- **Test plan:** unit (difference path), manual script (buy the short version then the difference).
- **Sources:** our design.
- **Baseline:** no rule covers paying the difference for the full version at commit 37105ab.
- **Arabic and RTL:** The amount reads in the buyer's own number format.

### MKT-36402 A buyer who picks the short version by mistake

- **Parent / sub-features:** child of MKT-36400, children MKT-36402.1 (the mistake), MKT-36402.2 (the buyer), MKT-36402.3 (limits)
- **What it does:** Says plainly what the short version leaves out before a buyer pays, and never hides the full one behind a click.
- **Rules and edge cases:**
  - 1. A buyer sees what the short version leaves out before paying, on the rule in MKT-34400.
  - 2. The app never hides the full version behind an extra click, on the rule in MKT-36404.
  - 3. A buyer who looks sees both prices side by side, on the rule in MKT-36402.
  - 4. The app never changes the short version's own files for the display, on the rule in MKT-36402.
  - 5. A buyer who switches before paying sees the full one ready, on the rule in MKT-36400.
  - 6. The app never counts the switch as a purchase, on the rule in MKT-36404.
  - 7. A buyer who paid the short one by mistake sees the difference offered, on the rule in MKT-36402.
- **Data:** the listing's own versions.
- **API and events:** none.
- **UI:** the listing; states: both versions shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36400.
- **Acceptance:**
  - [ ] Omissions named.
  - [ ] Both visible.
  - [ ] Prices side by side.
  - [ ] Switching works.
  - [ ] Difference offered.
- **Test plan:** unit (display path), manual script (open a two version listing and switch before paying).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer picking the short version by mistake at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36403 A publisher who retires one version only

- **Parent / sub-features:** child of MKT-36400, children MKT-36403.1 (the retirement), MKT-36403.2 (the publisher), MKT-36403.3 (limits)
- **What it does:** Retires the short version and keeps the full one on sale, and never leaves a buyer's short version files behind.
- **Rules and edge cases:**
  - 1. A publisher retires one version and keeps the other, on the rule in MKT-34000.
  - 2. The app never takes a buyer's retired version files away, on the rule in MKT-36404.
  - 3. A publisher who retires sees which version stays, on the rule in MKT-36403.
  - 4. The app never changes the full version's own price for the retirement, on the rule in MKT-25600.
  - 5. A buyer who owns the short one still downloads it, on the rule in MKT-36400.
  - 6. The app never counts the retirement as retiring the listing, on the rule in MKT-36404.
  - 7. A publisher who brings the short one back sees it on sale again, on the rule in MKT-36403.
- **Data:** the listing's own versions.
- **API and events:** none.
- **UI:** the publisher's own page; states: one version retired.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36400.
- **Acceptance:**
  - [ ] Other stays on sale.
  - [ ] Buyer files kept.
  - [ ] Which stays shown.
  - [ ] Price kept.
  - [ ] Bringing it back works.
- **Test plan:** unit (retire path), manual script (retire the short version and download it as a buyer).
- **Sources:** our design.
- **Baseline:** no rule covers retiring one version only at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36404 What a second version never changes

- **Parent / sub-features:** child of MKT-36400, children MKT-36404.1 (the limits), MKT-36404.2 (the buyer), MKT-36404.3 (limits)
- **What it does:** Keeps a version a separate set of files at its own price, and never a change to the other version or a buyer's own copy.
- **Rules and edge cases:**
  - 1. A second version never changes the first version's own files, on the rule in MKT-36404.
  - 2. A second version never changes the first version's own price, on the rule in MKT-25600.
  - 3. A second version never changes a buyer's own copy of the first, on the rule in MKT-36404.
  - 4. A second version never changes the listing's own reviews, on the rule in MKT-36404.
  - 5. A second version never changes the listing's own name, on the rule in MKT-36404.
  - 6. A second version never changes the support period, on the rule in MKT-33300.
  - 7. A second version never changes another listing's own versions, on the rule in MKT-36404.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any second version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36400.
- **Acceptance:**
  - [ ] First files kept.
  - [ ] First price kept.
  - [ ] Buyer copies kept.
  - [ ] Reviews kept.
  - [ ] Support kept.
- **Test plan:** unit (no stored change), manual script (add a version and compare the first one).
- **Sources:** our design.
- **Baseline:** no rule covers what a second version never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
