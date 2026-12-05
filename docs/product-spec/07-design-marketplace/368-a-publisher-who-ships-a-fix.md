# 07.368 Design marketplace: a publisher who ships a fix

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An update a publisher pushes is MKT-31900, a buyer who downloads again is MKT-35900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36800 A publisher who ships a fix

- **Parent / sub-features:** child of MKT-31900, children MKT-36800.1 (the fix), MKT-36800.2 (the publisher), MKT-36800.3 (limits)
- **What it does:** Ships a fixed file to everyone who bought the item, and never asks a buyer to pay again for it.
- **Rules and edge cases:**
  - 1. A fix reaches everyone who bought the item, on the rule in MKT-31900.
  - 2. The app never asks a buyer to pay again for a fix, on the rule in MKT-36804.
  - 3. A publisher who ships one says what it fixes in plain words, on the rule in MKT-36800.
  - 4. The app never changes the listing's own price for the fix, on the rule in MKT-25600.
  - 5. A buyer who looks sees the fix in their library, on the rule in MKT-35900.
  - 6. The app never counts the fix as a new listing, on the rule in MKT-36804.
  - 7. A publisher who ships two sees them listed in order, on the rule in MKT-36801.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the publisher's own page; states: fix shipped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] Reaches all buyers.
  - [ ] Nothing to pay.
  - [ ] What it fixes named.
  - [ ] Price kept.
  - [ ] Two fixes in order.
- **Test plan:** unit (fix path), manual script (ship a fix and open a buyer's library).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers shipping a fix to buyers.
- **Arabic and RTL:** The note reads in the buyer's own direction.

### MKT-36801 A fix that changes how the item looks

- **Parent / sub-features:** child of MKT-36800, children MKT-36801.1 (the look), MKT-36801.2 (the publisher), MKT-36801.3 (limits)
- **What it does:** Says plainly when a fix changes how the item looks, and never leaves a buyer wondering why their page moved.
- **Rules and edge cases:**
  - 1. A fix that changes how the item looks says so plainly, on the rule in MKT-31900.
  - 2. The app never leaves a buyer guessing why their page moved, on the rule in MKT-36804.
  - 3. A publisher who ships one sees the change named, on the rule in MKT-36801.
  - 4. The app never changes the buyer's own copy without telling them, on the rule in MKT-36801.
  - 5. A buyer who looks sees what changed in plain words, on the rule in MKT-36800.
  - 6. The app never counts the change as a new version number, on the rule in MKT-36804.
  - 7. A buyer who keeps the old look sees a plain way to stay on it, on the rule in MKT-36801.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the library; states: look changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36800.
- **Acceptance:**
  - [ ] Change named.
  - [ ] Nothing silent.
  - [ ] Buyer told.
  - [ ] Version number kept.
  - [ ] Staying offered.
- **Test plan:** unit (look path), manual script (ship a look change to a buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a fix that changes how the item looks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36802 A fix a buyer does not want

- **Parent / sub-features:** child of MKT-36800, children MKT-36802.1 (the refusal), MKT-36802.2 (the buyer), MKT-36802.3 (limits)
- **What it does:** Lets a buyer stay on the copy they already use, and never forces a fix into their own page.
- **Rules and edge cases:**
  - 1. A buyer stays on the copy they already use, on the rule in MKT-31900.
  - 2. The app never forces a fix into a buyer's own page, on the rule in MKT-36804.
  - 3. A buyer who stays sees which copy they hold, on the rule in MKT-36802.
  - 4. The app never changes the older copy's own availability, on the rule in MKT-36802.
  - 5. A buyer who looks sees the fix offered again later, on the rule in MKT-36800.
  - 6. The app never counts the refusal as a complaint, on the rule in MKT-36804.
  - 7. A buyer who takes the fix later sees it apply, on the rule in MKT-36802.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the library; states: staying on the old copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36800.
- **Acceptance:**
  - [ ] Stays put.
  - [ ] Nothing forced.
  - [ ] Copy named.
  - [ ] Old copy kept.
  - [ ] Taking it later works.
- **Test plan:** unit (refusal path), manual script (decline a fix and keep using the page).
- **Sources:** our design.
- **Baseline:** no rule covers a fix a buyer does not want at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36803 A fix that breaks something a buyer relied on

- **Parent / sub-features:** child of MKT-36800, children MKT-36803.1 (the break), MKT-36803.2 (the publisher), MKT-36803.3 (limits)
- **What it does:** Says plainly when a fix breaks something buyers relied on, and never hides it behind the word fix.
- **Rules and edge cases:**
  - 1. A fix that breaks something buyers relied on says so, on the rule in MKT-31900.
  - 2. The app never hides a break behind the word fix, on the rule in MKT-36804.
  - 3. A publisher who ships one sees what broke named, on the rule in MKT-36803.
  - 4. The app never changes the listing's own description for the break, on the rule in MKT-36803.
  - 5. A buyer who looks sees what changed and what to do, on the rule in MKT-36800.
  - 6. The app never counts the break as a refund, on the rule in MKT-36804.
  - 7. A publisher who ships a second fix sees the first named in it, on the rule in MKT-36803.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the publisher's own page; states: break named.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36800.
- **Acceptance:**
  - [ ] Break named.
  - [ ] Nothing hidden.
  - [ ] What to do shown.
  - [ ] Description kept.
  - [ ] Second fix names the first.
- **Test plan:** unit (break path), manual script (ship a fix that removes a block).
- **Sources:** our design.
- **Baseline:** no rule covers a fix that breaks something a buyer relied on at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-36804 What a fix never changes

- **Parent / sub-features:** child of MKT-36800, children MKT-36804.1 (the limits), MKT-36804.2 (the buyer), MKT-36804.3 (limits)
- **What it does:** Keeps a fix a change to the item's own files, and never a change to what a buyer paid, their licence or the listing's name.
- **Rules and edge cases:**
  - 1. A fix never changes what a buyer paid, on the rule in MKT-36804.
  - 2. A fix never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A fix never changes the listing's own name, on the rule in MKT-36804.
  - 4. A fix never changes the support period, on the rule in MKT-33300.
  - 5. A fix never changes another buyer's own copy without telling them, on the rule in MKT-36804.
  - 6. A fix never changes the listing's own preview by itself, on the rule in MKT-36000.
  - 7. A fix never changes the listing's own reviews, on the rule in MKT-36804.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any fix.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36800.
- **Acceptance:**
  - [ ] Paid amounts kept.
  - [ ] Licence kept.
  - [ ] Name kept.
  - [ ] Support kept.
  - [ ] Reviews kept.
- **Test plan:** unit (no stored change), manual script (ship a fix and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a fix never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
