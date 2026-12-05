# 07.170 Design marketplace: a listing priced in another currency

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The licence line is MKT-9100 and what an item page states is MKT-6400. Item pages read through `packages/core/src/plugin.ts`.

### MKT-17000 A listing priced in another currency

- **Parent / sub-features:** child of MKT-6400, children MKT-17000.1 (the price), MKT-17000.2 (the reader), MKT-17000.3 (limits)
- **What it does:** Shows a price in the currency the publisher set, with no figure the app made up.
- **Rules and edge cases:**
  - 1. A price shows in the currency the publisher set and the app never converts it.
  - 2. The app shows the currency's own code beside the figure, on the rule in MKT-9100.
  - 3. The app never shows a price in the reader's currency without the publisher's own figure for it.
  - 4. The app keeps the price as the publisher typed it and the app never rounds it.
  - 5. The app never shows a line about a conversion rate.
  - 6. The app keeps a free item marked free and the app never shows a zero price for it.
  - 7. A listing with no price set shows no price and the app never shows a dash as a price.
- **Data:** the price and its currency.
- **API and events:** none.
- **UI:** the item page; states: priced, free, no price.
- **Repo placement:** `packages/core/src/plugin.ts`, item page (path unknown at 37105ab).
- **Dependencies:** MKT-6400, MKT-9100.
- **Acceptance:**
  - [ ] Publisher's currency shown.
  - [ ] No conversion.
  - [ ] Code beside the figure.
  - [ ] Figure not rounded.
  - [ ] Free shown as free.
- **Test plan:** unit (price rendering), manual script (open an item priced in another currency).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's declared fields at commit 37105ab and no rule covers a price in another currency.
- **Arabic and RTL:** The figure and its code keep the page's direction and the user's own digits are used.

### MKT-17001 A price the reader's device shows in its own digits

- **Parent / sub-features:** child of MKT-17000, children MKT-17001.1 (the digits), MKT-17001.2 (the code), MKT-17001.3 (limits)
- **What it does:** Keeps a price readable in a right to left page without changing its value.
- **Rules and edge cases:**
  - 1. A price in a right to left page keeps its figure and its currency code in one run and the app never splits them, on the rule in MKT-9100.
  - 2. The app keeps the decimal mark the currency uses and the app never swaps it for another.
  - 3. The app never reorders the code and the figure.
  - 4. The app keeps a thousands mark where the publisher put it.
  - 5. The app never shows a price in digits the user did not choose.
  - 6. The app never shows a line about a number's direction.
  - 7. A price with a currency name spelled out keeps the name after the figure.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: right to left page.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17000, MKT-9100.
- **Acceptance:**
  - [ ] Figure and code in one run.
  - [ ] Decimal mark kept.
  - [ ] No reordering.
  - [ ] User's digits used.
  - [ ] No line shown.
- **Test plan:** unit (bidi price rendering), manual script (open an item priced in euros in an Arabic page).
- **Sources:** research file `research/cldr-arabic-numbers-dates-bidi-04.md` and our design.
- **Baseline:** `[ ]` no rule covers a price on a right to left page at commit 37105ab.
- **Arabic and RTL:** Covered by the rules above; the price never wraps between its figure and its code.

### MKT-17002 A price that changed after the reader saved the item

- **Parent / sub-features:** child of MKT-17000, children MKT-17002.1 (the saved price), MKT-17002.2 (the change), MKT-17002.3 (limits)
- **What it does:** Keeps a saved item from showing an old price as the current one.
- **Rules and edge cases:**
  - 1. A saved item shows the publisher's current price and the app never shows the price from the day it was saved, on the rule in MKT-9500.
  - 2. The app never tells the reader that the price changed and the app never shows two prices.
  - 3. The app keeps the note the reader wrote with the item, on the rule in MKT-14200.
  - 4. The app never removes a saved item because its price changed.
  - 5. The app never shows a line about a price change.
  - 6. The app keeps a price the publisher set to free as free.
  - 7. An item withdrawn after it was saved shows as withdrawn and the app never shows its old price, on the rule in MKT-5800.
- **Data:** the saved item and its note.
- **API and events:** none.
- **UI:** the saved list; states: price changed, withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts`, saved items (path unknown at 37105ab).
- **Dependencies:** MKT-17000, MKT-9500, MKT-14200.
- **Acceptance:**
  - [ ] Current price shown.
  - [ ] No comparison shown.
  - [ ] Note kept.
  - [ ] Item kept when the price changes.
  - [ ] Withdrawn item shows as withdrawn.
- **Test plan:** unit (saved price read), manual script (save an item, change its price, reopen the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a saved item whose price changed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17003 A price on a listing a reader cannot buy

- **Parent / sub-features:** child of MKT-17000, children MKT-17003.1 (the item), MKT-17003.2 (the reader), MKT-17003.3 (limits)
- **What it does:** Keeps a price visible on an item the reader can only look at.
- **Rules and edge cases:**
  - 1. An item the reader cannot install still shows its price and the app never hides it.
  - 2. The app keeps the reason the reader cannot install it in one line and the app never lists several reasons.
  - 3. The app never shows a price as if the reader could buy it.
  - 4. The app never asks the reader to pay for an item they cannot install.
  - 5. The app keeps the item's licence line readable, on the rule in MKT-9100.
  - 6. The app never shows a line about a region or a store.
  - 7. An item withdrawn while the page is open shows as withdrawn on the next load, on the rule in MKT-5800.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: installable, not installable.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17000, MKT-9100, MKT-5800.
- **Acceptance:**
  - [ ] Price visible.
  - [ ] One reason line.
  - [ ] No buy path.
  - [ ] Licence line readable.
  - [ ] Withdrawal shown.
- **Test plan:** unit (price on a blocked item), manual script (open an item the reader may not install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a price on an item the reader cannot install at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17004 What a price never does

- **Parent / sub-features:** child of MKT-17000, children MKT-17004.1 (no conversion), MKT-17004.2 (no report), MKT-17004.3 (limits)
- **What it does:** Keeps a price from being converted, guessed at or used to judge a reader.
- **Rules and edge cases:**
  - 1. A price never changes with the reader's location and the app never converts it, on the rule in MKT-17000.
  - 2. The app never shows a price the publisher did not set.
  - 3. The app never reports what a reader looked at by price.
  - 4. The app never shows one reader a different price from another, on the rule in MKT-4500.
  - 5. The app never fetches a rate from another service.
  - 6. The app never shows a price in a listing's preview image alone without the page's own figure.
  - 7. The help states in one sentence that a price is the publisher's own figure.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17000, MKT-4500.
- **Acceptance:**
  - [ ] No conversion.
  - [ ] No invented price.
  - [ ] Nothing reported.
  - [ ] Same price for every reader.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open one item from two accounts and compare).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a price may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
