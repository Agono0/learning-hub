# 07.381 Design marketplace: a publisher who earns a verified mark

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer's own library is MKT-31000, a reader who needs a receipt is MKT-34500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-38100 A publisher who earns a verified mark

- **Parent / sub-features:** child of MKT-34500, children MKT-38100.1 (the check), MKT-38100.2 (the publisher), MKT-38100.3 (limits)
- **What it does:** Shows a plain verified mark on a publisher whose email and name were checked, and never sells the mark.
- **Rules and edge cases:**
  - 1. A publisher whose email and name were checked shows a verified mark, on the rule in MKT-34500.
  - 2. The app never sells the mark, on the rule in MKT-38104.
  - 3. A publisher who earns it sees what was checked, on the rule in MKT-38100.
  - 4. The app never ties the mark to sales volume, on the rule in MKT-38100.
  - 5. A reader who sees it can read what it means, on the rule in MKT-38102.
  - 6. The app never calls a verified publisher's items safe, on the rule in MKT-38104.
  - 7. A publisher who loses the check loses the mark, on the rule in MKT-38101.
- **Data:** the publisher's own check state.
- **API and events:** none.
- **UI:** the publisher's shop page; states: verified.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Not for sale.
  - [ ] Checks listed.
  - [ ] Not tied to sales.
  - [ ] Loss removes it.
- **Test plan:** unit (check path), manual script (verify a publisher and open the shop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a verified mark.
- **Arabic and RTL:** The mark sits beside the name in both directions.

### MKT-38101 A publisher whose email changes

- **Parent / sub-features:** child of MKT-38100, children MKT-38101.1 (the change), MKT-38101.2 (the publisher), MKT-38101.3 (limits)
- **What it does:** Removes the mark until the new email is checked, and never leaves a stale mark on a changed account.
- **Rules and edge cases:**
  - 1. A publisher who changes email loses the mark until it is checked, on the rule in MKT-34500.
  - 2. The app never leaves a stale mark, on the rule in MKT-38104.
  - 3. A publisher who changes it is told the mark is paused, on the rule in MKT-38101.
  - 4. The app never pauses sales for the change, on the rule in MKT-38101.
  - 5. A reader who opens the shop sees no mark meanwhile, on the rule in MKT-38102.
  - 6. The app never hints at a problem on the shop page, on the rule in MKT-38104.
  - 7. A publisher who confirms the new email gets the mark back, on the rule in MKT-38100.
- **Data:** the publisher's own email check.
- **API and events:** none.
- **UI:** the publisher's settings page; states: mark paused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38100.
- **Acceptance:**
  - [ ] Mark paused.
  - [ ] Never stale.
  - [ ] Publisher told.
  - [ ] Sales continue.
  - [ ] Mark returns.
- **Test plan:** unit (change path), manual script (change an email and confirm it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an email change for a verified publisher.
- **Arabic and RTL:** Direction independent.

### MKT-38102 What the mark means to a reader

- **Parent / sub-features:** child of MKT-38100, children MKT-38102.1 (the words), MKT-38102.2 (the reader), MKT-38102.3 (limits)
- **What it does:** Explains the mark in two plain sentences on touch, and never uses words like trusted or approved.
- **Rules and edge cases:**
  - 1. A reader who touches the mark reads two plain sentences, on the rule in MKT-34500.
  - 2. The app never uses the words trusted or approved, on the rule in MKT-38104.
  - 3. A reader who reads them learns the email and name were checked, on the rule in MKT-38102.
  - 4. The app never says the items were reviewed, on the rule in MKT-38102.
  - 5. A reader who closes the note returns to the page, on the rule in MKT-38103.
  - 6. The app never opens the note on its own, on the rule in MKT-38104.
  - 7. A reader using a screen reader hears the same words, on the rule in MKT-38101.
- **Data:** the mark's own words.
- **API and events:** none.
- **UI:** the shop page; states: note open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38100.
- **Acceptance:**
  - [ ] Two sentences.
  - [ ] No trust words.
  - [ ] Checks named.
  - [ ] No review claim.
  - [ ] Screen reader works.
- **Test plan:** unit (words path), manual script (open the note with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers the words of a mark.
- **Arabic and RTL:** The words follow the app language.

### MKT-38103 A publisher who is not verified

- **Parent / sub-features:** child of MKT-38100, children MKT-38103.1 (the unmarked), MKT-38103.2 (the publisher), MKT-38103.3 (limits)
- **What it does:** Sells from an unverified publisher as before, and never shows a warning for lacking the mark.
- **Rules and edge cases:**
  - 1. An unverified publisher sells as before, on the rule in MKT-34500.
  - 2. The app never shows a warning for lacking the mark, on the rule in MKT-38104.
  - 3. A publisher who lacks it sees how to earn it, on the rule in MKT-38103.
  - 4. The app never ranks a shop by the mark, on the rule in MKT-38103.
  - 5. A reader sees the shop page like any other, on the rule in MKT-38102.
  - 6. The app never says the shop is unchecked, on the rule in MKT-38104.
  - 7. A publisher who starts the check sees its state, on the rule in MKT-38101.
- **Data:** the publisher's own check state.
- **API and events:** none.
- **UI:** the publisher's settings page; states: not verified.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38100.
- **Acceptance:**
  - [ ] Sells as before.
  - [ ] No warning.
  - [ ] Steps shown.
  - [ ] No ranking.
  - [ ] State shown.
- **Test plan:** unit (unmarked path), manual script (open an unverified shop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an unverified publisher.
- **Arabic and RTL:** Direction independent.

### MKT-38104 Limits of a verified mark

- **Parent / sub-features:** child of MKT-38100, children MKT-38104.1 (the limits), MKT-38104.2 (the publisher), MKT-38104.3 (checks)
- **What it does:** Holds the limits for the mark, and never lets one case widen what it claims.
- **Rules and edge cases:**
  - 1. A mark follows the limits here, on the rule in MKT-34500.
  - 2. The app never claims more than the email and name were checked, on the rule in MKT-38104.
  - 3. A publisher who reads the limits finds them in plain words, on the rule in MKT-38104.
  - 4. The app never changes a limit for one publisher, on the rule in MKT-38100.
  - 5. A publisher who hits a limit sees which one, on the rule in MKT-38101.
  - 6. The app never counts a limit hit as a fault, on the rule in MKT-38103.
  - 7. A publisher who reports a limit finds it logged, on the rule in MKT-38102.
- **Data:** the mark's own limits.
- **API and events:** none.
- **UI:** the publisher's settings page; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38100.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No wider claim.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (ask for a mark without a name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers mark limits.
- **Arabic and RTL:** Direction independent.
