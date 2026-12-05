# 07.295 Design marketplace: a reader who keeps an older version the publisher dropped

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item whose publisher asks readers to try a new version is MKT-26800, an item withdrawn while another depends on it is MKT-18200, and item records live in `packages/db/src/repos/canvas.ts`.

### MKT-29500 A reader who keeps an older version the publisher dropped

- **Parent / sub-features:** child of MKT-26800, children MKT-29500.1 (the older version), MKT-29500.2 (the reader), MKT-29500.3 (limits)
- **What it does:** Keeps an older version of an item working for a reader who has it, and never takes it away because the publisher dropped it.
- **Rules and edge cases:**
  - 1. An older version a reader has keeps working, on the rule in MKT-26800.
  - 2. The app never removes an older version from a reader's own device, on the rule in MKT-29504.
  - 3. A reader who opens an older version sees which one they have, on the rule in MKT-29500.
  - 4. The app never forces an update on a reader who did not ask, on the rule in MKT-29504.
  - 5. A reader who wants the new one sees it offered in one line, on the rule in MKT-29500.
  - 6. The app never counts an older version as an unlicensed copy, on the rule in MKT-16200.
  - 7. A reader whose older version stops working sees why in one plain line, on the rule in MKT-29501.
- **Data:** the reader's own version and licence.
- **API and events:** none.
- **UI:** the item page; states: older version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own versions.
- **Dependencies:** MKT-26800.
- **Acceptance:**
  - [ ] Older version keeps working.
  - [ ] Nothing removed.
  - [ ] Version named.
  - [ ] No forced update.
  - [ ] New one offered.
- **Test plan:** unit (older version path), manual script (install an older version and open the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own versions at commit 37105ab and no rule covers keeping a dropped version.
- **Arabic and RTL:** The version line reads in the reader's own direction.

### MKT-29501 An older version that stops working

- **Parent / sub-features:** child of MKT-29500, children MKT-29501.1 (the stop), MKT-29501.2 (the reader), MKT-29501.3 (limits)
- **What it does:** Says plainly when an older version can no longer run, and never leaves a reader guessing why the item stopped.
- **Rules and edge cases:**
  - 1. An older version that can no longer run says why in one plain line, on the rule in MKT-29500.
  - 2. The app never leaves a reader guessing why an item stopped, on the rule in MKT-29504.
  - 3. A reader who sees the line can move to the new version, on the rule in MKT-29501.
  - 4. The app never counts a version that stopped as a broken licence, on the rule in MKT-16200.
  - 5. A reader whose new version is installed sees the item open again, on the rule in MKT-29500.
  - 6. The app never blames the reader's own device in the line, on the rule in MKT-29504.
  - 7. A publisher who keeps an older version running sees no line for it, on the rule in MKT-29501.
- **Data:** the reader's own version.
- **API and events:** none.
- **UI:** the item page; states: version stopped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own versions.
- **Dependencies:** MKT-29500.
- **Acceptance:**
  - [ ] Reason in one line.
  - [ ] Move offered.
  - [ ] Not counted as a broken licence.
  - [ ] Item opens after the update.
  - [ ] No blame on the device.
- **Test plan:** unit (stop path), manual script (run a version the publisher dropped and open it).
- **Sources:** our design.
- **Baseline:** no rule covers an older version that stops working at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29502 An older version with a fault the publisher fixed later

- **Parent / sub-features:** child of MKT-29500, children MKT-29502.1 (the fault), MKT-29502.2 (the reader), MKT-29502.3 (limits)
- **What it does:** Names the fault in an older version the publisher has since fixed, and never hides it from a reader who stays on it.
- **Rules and edge cases:**
  - 1. A known fault in an older version is named on the item's own version list, on the rule in MKT-29500.
  - 2. The app never hides a known fault from a reader who stays on that version, on the rule in MKT-29504.
  - 3. A reader who sees the fault can move to the version that fixes it, on the rule in MKT-29502.
  - 4. The app never takes back a licence over a fault, on the rule in MKT-16200.
  - 5. A publisher who fixed the fault sees it marked fixed on the new version, on the rule in MKT-29500.
  - 6. The app never counts a fault the publisher did not confirm, on the rule in MKT-29504.
  - 7. A reader who stays on the old version sees the fault line kept, on the rule in MKT-29502.
- **Data:** the item's own versions and their faults.
- **API and events:** none.
- **UI:** the item page; states: known fault.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own versions.
- **Dependencies:** MKT-29500.
- **Acceptance:**
  - [ ] Fault named.
  - [ ] Nothing hidden.
  - [ ] Fixed version offered.
  - [ ] Licence kept.
  - [ ] Nothing unconfirmed claimed.
- **Test plan:** unit (fault path), manual script (open a version with a fixed fault and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers an older version with a fault the publisher fixed later at commit 37105ab.
- **Arabic and RTL:** Direction follows the fault's own text.

### MKT-29503 An older version a reader shares with a friend

- **Parent / sub-features:** child of MKT-29500, children MKT-29503.1 (the share), MKT-29503.2 (the reader), MKT-29503.3 (limits)
- **What it does:** Keeps an older version from reaching a friend without a licence, and never lets a reader pass one on through their own device.
- **Rules and edge cases:**
  - 1. An older version stays under the reader's own licence, on the rule in MKT-16200.
  - 2. The app never lets a reader pass a version on to a friend without a licence, on the rule in MKT-29504.
  - 3. A reader who tries sees one plain line about the licence, on the rule in MKT-29503.
  - 4. The app never counts a friend who buys the item as a shared copy, on the rule in MKT-29503.
  - 5. A friend who buys sees the newest version, on the rule in MKT-29500.
  - 6. The app never removes the reader's own older version through that line, on the rule in MKT-29504.
  - 7. A publisher who offers an older version on purpose sees it listed, on the rule in MKT-29500.
- **Data:** the reader's own version and licence.
- **API and events:** none.
- **UI:** the item page; states: sharing attempt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own versions.
- **Dependencies:** MKT-29500.
- **Acceptance:**
  - [ ] Stays under one licence.
  - [ ] Nothing passed on.
  - [ ] Plain line shown.
  - [ ] Friend's buy counted.
  - [ ] Reader's version kept.
- **Test plan:** unit (share path), manual script (try to pass an older version to a friend's device).
- **Sources:** our design.
- **Baseline:** no rule covers an older version a reader shares with a friend at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29504 What an older version never changes

- **Parent / sub-features:** child of MKT-29500, children MKT-29504.1 (the limits), MKT-29504.2 (the reader), MKT-29504.3 (limits)
- **What it does:** Keeps an older version a copy a reader already has, and never a change to the item's own listing or to another reader.
- **Rules and edge cases:**
  - 1. An older version never changes the item's own listed version, on the rule in MKT-26800.
  - 2. An older version never changes the item's own price, on the rule in MKT-6000.
  - 3. An older version never changes a reader's own licence, on the rule in MKT-16200.
  - 4. An older version never changes another reader's own device, on the rule in MKT-29504.
  - 5. An older version never changes the item's own reviews, on the rule in MKT-25800.
  - 6. An older version never changes what a search finds for the item, on the rule in MKT-29504.
  - 7. An older version never changes the publisher's own word about the item, on the rule in MKT-29504.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any older version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own versions.
- **Dependencies:** MKT-29500.
- **Acceptance:**
  - [ ] Listed version kept.
  - [ ] Price kept.
  - [ ] Licences kept.
  - [ ] Other devices untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (open an older version and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what an older version never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
