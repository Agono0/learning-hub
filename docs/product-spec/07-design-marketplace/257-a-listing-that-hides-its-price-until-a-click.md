# 07.257 Design marketplace: a listing that hides its own price until a click

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a listing must show is MKT-2700, the price on an item page is MKT-6000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25700 A listing that hides its own price until a click

- **Parent / sub-features:** child of MKT-2700, children MKT-25700.1 (the hiding), MKT-25700.2 (the reader), MKT-25700.3 (limits)
- **What it does:** Shows a reader a plain line where a listing's own price would be and the figure once they ask for it, and never leaves the price out of the marketplace's own record.
- **Rules and edge cases:**
  - 1. A listing that hides its own price shows a plain line in a search result, on the rule in MKT-2700.
  - 2. The app never leaves a search result with no figure and no line, on the rule in MKT-25704.
  - 3. A reader who asks for the figure sees it on the listing, on the rule in MKT-25700.
  - 4. The app never counts an ask for the figure as a purchase, on the rule in MKT-6000.
  - 5. A listing whose own price the publisher hides still shows it to a reader who bought, on the rule in MKT-9300.
  - 6. The app never hides a free listing's own line, on the rule in MKT-17400.
  - 7. A reader who sorts results by price sees hidden listings apart from the ones with figures, on the rule in MKT-25702.
- **Data:** the listing's own price and its hiding.
- **API and events:** none.
- **UI:** the listing; states: price hidden.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-2700.
- **Acceptance:**
  - [ ] Line in results.
  - [ ] Figure on ask.
  - [ ] Not a purchase.
  - [ ] Buyers see it.
  - [ ] Free not hidden.
- **Test plan:** unit (hidden price), manual script (read a listing with a hidden price).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own record at commit 37105ab and no rule covers a hidden price.
- **Arabic and RTL:** The figure follows the page's own direction.

### MKT-25701 A reader who never asks for the figure

- **Parent / sub-features:** child of MKT-25700, children MKT-25701.1 (the silence), MKT-25701.2 (the reader), MKT-25701.3 (limits)
- **What it does:** Lets a reader read a listing and leave without asking, and never charges them for a figure they did not see.
- **Rules and edge cases:**
  - 1. A reader who never asks sees the plain line and no figure, on the rule in MKT-25700.
  - 2. The app never charges a reader who did not see the figure, on the rule in MKT-25704.
  - 3. A reader who installs a free item with a hidden price pays nothing, on the rule in MKT-17400.
  - 4. The app never counts an install of a hidden price item as a purchase, on the rule in MKT-9300.
  - 5. A reader who never asks and comes back sees the line again, on the rule in MKT-25700.
  - 6. The app never tells the publisher which readers never asked.
  - 7. A reader who never asks keeps the item in their own collection, on the rule in MKT-21100.
- **Data:** the listing's own price and its hiding.
- **API and events:** none.
- **UI:** the listing; states: never asked.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25700.
- **Acceptance:**
  - [ ] No figure shown.
  - [ ] Nothing charged.
  - [ ] Free install pays nothing.
  - [ ] Not a purchase.
  - [ ] Collection kept.
- **Test plan:** unit (silent path), manual script (read a hidden price listing and leave).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who never asks for the figure at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25702 A sort that meets a hidden price

- **Parent / sub-features:** child of MKT-25700, children MKT-25702.1 (the sort), MKT-25702.2 (the reader), MKT-25702.3 (limits)
- **What it does:** Keeps hidden listings in a price sort without a figure, and never guesses one for them.
- **Rules and edge cases:**
  - 1. A price sort puts hidden listings after the ones with figures, on the rule in MKT-25700.
  - 2. The app never guesses a figure for a hidden listing to sort it, on the rule in MKT-25704.
  - 3. A reader who sorts by price sees the hidden ones at the end with their line, on the rule in MKT-25702.
  - 4. The app never leaves a hidden listing out of a sort, on the rule in MKT-19900.
  - 5. A reader who asks for one hidden figure and sorts again finds that listing in its place, on the rule in MKT-25701.
  - 6. The app never counts a hidden listing as free in a sort, on the rule in MKT-17400.
  - 7. A sort by name treats hidden listings like any other, on the rule in MKT-19900.
- **Data:** the listing's own price and its hiding.
- **API and events:** none.
- **UI:** the listing; states: sorted with hidden prices.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25700.
- **Acceptance:**
  - [ ] Hidden ones last.
  - [ ] Nothing guessed.
  - [ ] Nothing left out.
  - [ ] Asked figure sorts.
  - [ ] Never called free.
- **Test plan:** unit (sort path), manual script (sort results by price with a hidden listing).
- **Sources:** our design.
- **Baseline:** no rule covers a sort that meets a hidden price at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25703 A publisher who stops hiding the price

- **Parent / sub-features:** child of MKT-25700, children MKT-25703.1 (the change), MKT-25703.2 (the publisher), MKT-25703.3 (limits)
- **What it does:** Shows the figure to every reader once a publisher stops hiding it, and never leaves the plain line behind.
- **Rules and edge cases:**
  - 1. A publisher who stops hiding the price shows the figure in every result, on the rule in MKT-25700.
  - 2. The app never keeps the plain line after the publisher stops hiding, on the rule in MKT-25704.
  - 3. A reader who had asked for the figure sees the same one, on the rule in MKT-25701.
  - 4. The app never counts the change as a new listing, on the rule in MKT-25703.
  - 5. A publisher who hides the price again shows the line again, on the rule in MKT-25700.
  - 6. The app never changes the item's own figure through the change, on the rule in MKT-6000.
  - 7. A reader who bought before the change keeps their own past figure, on the rule in MKT-9300.
- **Data:** the listing's own price and its hiding.
- **API and events:** none.
- **UI:** the listing; states: price shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25700.
- **Acceptance:**
  - [ ] Figure everywhere.
  - [ ] No line left.
  - [ ] Same figure.
  - [ ] Not a new listing.
  - [ ] Past payments kept.
- **Test plan:** unit (unhide path), manual script (stop hiding a price and search).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who stops hiding the price at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25704 What a hidden price never changes

- **Parent / sub-features:** child of MKT-25700, children MKT-25704.1 (the limits), MKT-25704.2 (the reader), MKT-25704.3 (limits)
- **What it does:** Keeps a hidden price a display choice on a listing, and never a change to the item, its own record, or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A hidden price never changes the item's own figure, on the rule in MKT-6000.
  - 2. A hidden price never changes the licence line, on the rule in MKT-9100.
  - 3. A hidden price never changes what a reader who bought paid, on the rule in MKT-9300.
  - 4. A hidden price never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 5. A hidden price never changes an item's own count of installs, on the rule in MKT-13200.
  - 6. A hidden price never changes what a search finds beyond the line, on the rule in MKT-19900.
  - 7. A hidden price never changes the publisher's own record, on the rule in MKT-9000.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any hidden price.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25700.
- **Acceptance:**
  - [ ] Figure untouched.
  - [ ] Licence untouched.
  - [ ] Payments kept.
  - [ ] Reviews untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (hide a price and read the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a hidden price never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
