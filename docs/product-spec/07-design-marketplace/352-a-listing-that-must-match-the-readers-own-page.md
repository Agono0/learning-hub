# 07.352 Design marketplace: a listing that must match the reader's own page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader whose app is older than the item needs is MKT-30300, a review before installing is MKT-26900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35200 A listing that must match the reader's own page

- **Parent / sub-features:** child of MKT-30300, children MKT-35200.1 (the match), MKT-35200.2 (the reader), MKT-35200.3 (limits)
- **What it does:** Says whether a listing's own colours and sizes fit a reader's page, and never promises a match it has not checked.
- **Rules and edge cases:**
  - 1. A listing states the page settings it fits, on the rule in MKT-30300.
  - 2. The app never promises a match it has not checked, on the rule in MKT-35204.
  - 3. A reader who looks sees what the listing fits in plain words, on the rule in MKT-35200.
  - 4. The app never changes the listing's own settings for a reader, on the rule in MKT-35200.
  - 5. A reader whose page differs sees one plain line about it, on the rule in MKT-35202.
  - 6. The app never counts a mismatch as a broken item, on the rule in MKT-35204.
  - 7. A reader who installs anyway sees the item with the page's own settings, on the rule in MKT-35201.
- **Data:** the listing's own settings.
- **API and events:** none.
- **UI:** the listing; states: fit stated.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30300.
- **Acceptance:**
  - [ ] Fit stated.
  - [ ] Nothing promised unchecked.
  - [ ] Settings shown.
  - [ ] Listing kept.
  - [ ] Installing anyway works.
- **Test plan:** unit (fit path), manual script (open a listing that does not fit the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing matched to a reader's own page.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-35201 A reader who installs a listing that does not fit

- **Parent / sub-features:** child of MKT-35200, children MKT-35201.1 (the install), MKT-35201.2 (the reader), MKT-35201.3 (limits)
- **What it does:** Lets a reader install an item that does not fit and keeps their page's own settings, and never overwrites them with the listing's.
- **Rules and edge cases:**
  - 1. An install into a page that does not fit keeps the page's settings, on the rule in MKT-29300.
  - 2. The app never overwrites a reader's own page settings, on the rule in MKT-35204.
  - 3. A reader who installs sees one plain line about what changed, on the rule in MKT-35201.
  - 4. The app never changes the item's own files for the page, on the rule in MKT-35201.
  - 5. A reader who looks sees the item with their own colours, on the rule in MKT-35200.
  - 6. The app never counts the install as a broken one, on the rule in MKT-35204.
  - 7. A reader who takes it out sees the page as it was, on the rule in MKT-35201.
- **Data:** the listing's own settings.
- **API and events:** none.
- **UI:** the page; states: installed anyway.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35200.
- **Acceptance:**
  - [ ] Page settings kept.
  - [ ] Nothing overwritten.
  - [ ] Line shown.
  - [ ] Files kept.
  - [ ] Taking out works.
- **Test plan:** unit (install path), manual script (install an item that does not fit).
- **Sources:** our design.
- **Baseline:** no rule covers installing an item that does not fit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35202 A listing whose own fonts the reader does not have

- **Parent / sub-features:** child of MKT-35200, children MKT-35202.1 (the fonts), MKT-35202.2 (the reader), MKT-35202.3 (limits)
- **What it does:** Says plainly which fonts a listing needs, and never swaps in a font the reader did not choose without saying so.
- **Rules and edge cases:**
  - 1. A listing names the fonts it needs, on the rule in MKT-30300.
  - 2. The app never swaps a font without saying so, on the rule in MKT-35204.
  - 3. A reader who lacks one sees one plain line before installing, on the rule in MKT-35202.
  - 4. The app never changes the listing's own files for a missing font, on the rule in MKT-35202.
  - 5. A reader who installs sees the item in a font their page has, on the rule in MKT-35200.
  - 6. The app never counts a missing font as a failed install, on the rule in MKT-35204.
  - 7. A reader who adds the font sees the item as the publisher made it, on the rule in MKT-35202.
- **Data:** the listing's own settings.
- **API and events:** none.
- **UI:** the listing; states: font missing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35200.
- **Acceptance:**
  - [ ] Fonts named.
  - [ ] No quiet swap.
  - [ ] Line before installing.
  - [ ] Files kept.
  - [ ] Adding the font works.
- **Test plan:** unit (font path), manual script (install a listing with a font the page lacks).
- **Sources:** our design.
- **Baseline:** no rule covers a listing whose fonts the reader lacks at commit 37105ab.
- **Arabic and RTL:** The line and the fonts follow the reader's own language.

### MKT-35203 A listing that fits a page the reader later restyles

- **Parent / sub-features:** child of MKT-35200, children MKT-35203.1 (the restyle), MKT-35203.2 (the reader), MKT-35203.3 (limits)
- **What it does:** Keeps an installed item working when a reader restyles their page, and never takes the item out because the colours moved.
- **Rules and edge cases:**
  - 1. An installed item keeps working after a restyle, on the rule in MKT-26900.
  - 2. The app never takes an item out because the colours moved, on the rule in MKT-35204.
  - 3. A reader who restyles sees one plain line about the items that fit, on the rule in MKT-35203.
  - 4. The app never changes the item's own files for the restyle, on the rule in MKT-35203.
  - 5. A reader who looks sees the item in the new colours, on the rule in MKT-35200.
  - 6. The app never counts the restyle as a new install, on the rule in MKT-35204.
  - 7. A reader who goes back sees the item as it was, on the rule in MKT-35203.
- **Data:** the listing's own settings.
- **API and events:** none.
- **UI:** the page; states: restyled.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35200.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] Nothing removed.
  - [ ] Line shown.
  - [ ] Files kept.
  - [ ] Going back works.
- **Test plan:** unit (restyle path), manual script (restyle a page with an installed item).
- **Sources:** our design.
- **Baseline:** no rule covers a listing after a reader restyles their page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35204 What a fit never changes

- **Parent / sub-features:** child of MKT-35200, children MKT-35204.1 (the limits), MKT-35204.2 (the reader), MKT-35204.3 (limits)
- **What it does:** Keeps a fit a statement about a listing, and never a change to the item, the reader's page or another listing.
- **Rules and edge cases:**
  - 1. A fit never changes the item's own files, on the rule in MKT-35204.
  - 2. A fit never changes the reader's own page settings, on the rule in MKT-35204.
  - 3. A fit never changes the listing's own price, on the rule in MKT-25600.
  - 4. A fit never changes the listing's own licence, on the rule in MKT-26200.
  - 5. A fit never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A fit never changes another listing's own settings, on the rule in MKT-35204.
  - 7. A fit never changes what the reader's own app version shows, on the rule in MKT-35204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any fit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35200.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Page settings kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (open a listing and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a fit never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
