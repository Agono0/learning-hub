# 07.23 Design marketplace: search and ranking transparency

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and `packages/core/src/plugin-loader.ts`. Everything below is our design unless a Sources line says otherwise. Nothing in this file involves payment, sponsored placement or paid ranking.

### MKT-2200 Searching the marketplace

- **Parent / sub-features:** child of MKT-300, children MKT-2200.1 (fields), MKT-2200.2 (matching), MKT-2200.3 (limits)
- **What it does:** One search box matches item names, descriptions, tags, publisher names and block types used, so a user can find a theme by what it contains, not only by its title.
- **Rules and edge cases:**
  - 1. The search covers name, description, tags, publisher display name and the widget types an item uses.
  - 2. Matching is prefix and substring on words, with no fuzzy matching that could surface an unrelated item.
  - 3. Diacritics are normalised and Arabic letter variants are folded so a search without diacritics finds a title written with them.
  - 4. Results show the matched field with the match highlighted, so a result never looks unrelated.
  - 5. An empty query shows the browse view, not an error or an empty list.
  - 6. A query over 100 characters is trimmed to 100 rather than refused.
  - 7. Search runs over the locally cached catalog when the network is off, and says the results are from the cache (MKT-900).
- **Data:** search index over catalog fields.
- **API and events:** search query endpoint.
- **UI:** a single search field above results.
- **Repo placement:** marketplace catalog, search index.
- **Dependencies:** MKT-300, MKT-1900.
- **Acceptance:**
  - [ ] Five field kinds searched.
  - [ ] Arabic variant folding.
  - [ ] Matched field shown.
  - [ ] Cache search labelled.
- **Test plan:** integration (query each field kind), unit (normalisation), offline test.
- **Sources:** our design.
- **Baseline:** `[ ]` `plugins.ts` lists installed plugins; catalog search is not confirmed.
- **Arabic and RTL:** Search folds Arabic variants; the results list mirrors and highlights without breaking word order.

### MKT-2201 The order of results, stated plainly

- **Parent / sub-features:** child of MKT-2200, children MKT-2201.1 (factors), MKT-2201.2 (disclosure), MKT-2201.3 (no paid)
- **What it does:** Publishes the factors that decide result order, in a sentence a user can read, so the order is accountable and nobody has to guess whether placement was bought.
- **Rules and edge cases:**
  - 1. The order uses four factors: match quality, install count in the last 90 days, update recency, and a support signal from MKT-2105.
  - 2. A short disclosure line under the search field lists those factors and states that placement cannot be bought.
  - 3. There is no sponsored or promoted slot anywhere in results, and no paid tier exists in the product.
  - 4. Install count is bucketed in the ranking so a huge item cannot dominate forever: buckets of 10, 100, 1000, 10000 and above.
  - 5. An item with no support history is not penalised; it is treated as neutral rather than bad.
  - 6. A user can switch to a plain alphabetical order and to a newest first order, and the choice is remembered locally.
  - 7. Ranking weights are in one configuration file and a change to them requires review, not a silent edit.
- **Data:** ranking weights, per item counters.
- **API and events:** none.
- **UI:** a disclosure line and an order selector.
- **Repo placement:** marketplace search ranking.
- **Dependencies:** MKT-2200, MKT-2105.
- **Acceptance:**
  - [ ] Four stated factors.
  - [ ] No promoted slot exists.
  - [ ] Install buckets used.
  - [ ] Two plain orders available.
- **Test plan:** unit (ranking determinism with fixtures), review (no paid placement path in code), UI (order selector persists).
- **Sources:** our design.
- **Baseline:** `[ ]` no ranking exists.
- **Arabic and RTL:** The disclosure line is translated; the order selector mirrors.

### MKT-2202 Filters that map to real attributes

- **Parent / sub-features:** child of MKT-2200, children MKT-2202.1 (filters), MKT-2202.2 (empty), MKT-2202.3 (counts)
- **What it does:** Offers filters that name attributes the catalog actually stores, with counts, so a user can narrow to what exists instead of guessing.
- **Rules and edge cases:**
  - 1. Filters: item type, block types used, light or dark, accessibility conformance level, language coverage, offline capable, and last update window.
  - 2. Every filter value comes from the catalog data, not a fixed list, so a value with no items is not offered.
  - 3. Each filter shows the number of items it would return, computed against the other active filters.
  - 4. Combining filters is an AND, and the applied filters are listed as removable chips.
  - 5. A combination returning nothing shows which single filter to relax, with the counts that would result.
  - 6. Filters are reflected in the URL so a filtered view can be shared and reopened.
  - 7. Clearing all filters is one action and returns to the unfiltered order the user last chose.
- **Data:** catalog attributes, filter counts.
- **API and events:** none.
- **UI:** a filter panel with counts and chips.
- **Repo placement:** marketplace browse.
- **Dependencies:** MKT-2200, MKT-1300.
- **Acceptance:**
  - [ ] Seven filter kinds from catalog data.
  - [ ] Counts respect other active filters.
  - [ ] Empty combination names the filter to relax.
  - [ ] Filters in the URL.
- **Test plan:** integration (each filter and a combination), UI (URL round trip).
- **Sources:** our design.
- **Baseline:** `[ ]` no filters.
- **Arabic and RTL:** Filter labels translated; chips mirror; language coverage names languages in their own script.

### MKT-2203 Browsing without a query

- **Parent / sub-features:** child of MKT-2200, children MKT-2203.1 (shelves), MKT-2203.2 (rules), MKT-2203.3 (limits)
- **What it does:** Gives the marketplace a front page built from rules rather than editorial picks, so nothing on it depends on a person's taste or a commercial deal.
- **Rules and edge cases:**
  - 1. Shelves are: recently updated, new this month, most installed in 90 days, and accessibility conformance at the highest level.
  - 2. Every shelf is computed from catalog data by a stated rule, shown in a one line note on the shelf.
  - 3. No shelf is hand picked, curated by the marketplace team, or influenced by a publisher request.
  - 4. A shelf with fewer than 3 items is hidden rather than shown nearly empty.
  - 5. The same item can appear on more than one shelf, and each shelf de-duplicates internally only.
  - 6. Shelves are identical for every user; there is no personalisation from behaviour.
  - 7. The front page works from the offline cache with a note when the catalog is older than 7 days.
- **Data:** shelf definitions.
- **API and events:** none.
- **UI:** a shelf layout on the marketplace front page.
- **Repo placement:** marketplace front page.
- **Dependencies:** MKT-2201, MKT-900.
- **Acceptance:**
  - [ ] Four rule based shelves.
  - [ ] Rule stated on each shelf.
  - [ ] No curation or personalisation.
  - [ ] Works offline with a note.
- **Test plan:** unit (shelf rules with fixtures), offline test, review (no hand picked data path).
- **Sources:** our design.
- **Baseline:** `[ ]` no front page.
- **Arabic and RTL:** Shelf titles and rules translated; cards mirror.

### MKT-2204 Why an item is not in the results

- **Parent / sub-features:** child of MKT-2200, children MKT-2204.1 (exclusion), MKT-2204.2 (wording), MKT-2204.3 (publisher view)
- **What it does:** Explains why an item a user expected is missing, and gives a publisher the same answer for their own item, so neither has to guess.
- **Rules and edge cases:**
  - 1. A user searching for an exact item name that is withheld sees one line: unavailable, withdrawn, or not available for this workspace.
  - 2. No line ever reveals a moderation reason or a publisher's identity to a searching user.
  - 3. A publisher can see, for their own item only, which rule keeps it out of results: review pending, hold, withdrawn, or a filter it does not match.
  - 4. The publisher view names the filter it fails when that is the cause, for example no offline capability.
  - 5. Neither view explains ranking position, because position is not a rule the user can change.
  - 6. A withheld item's own page still explains its state when reached directly, consistent with the search line.
  - 7. All wording is descriptive and never suggests the user did something wrong.
- **Data:** item state, publisher facing exclusion reasons.
- **API and events:** none.
- **UI:** one line in results, an exclusion panel in the publisher console.
- **Repo placement:** marketplace search, publisher console.
- **Dependencies:** MKT-2200, MKT-1200.
- **Acceptance:**
  - [ ] Three user facing states, no reasons.
  - [ ] Publisher sees their own exclusion reason.
  - [ ] Ranking position never explained.
  - [ ] Wording is neutral.
- **Test plan:** integration (search a withdrawn item), permission test (publisher sees only their own), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no exclusion explanation.
- **Arabic and RTL:** All lines translated; item names keep their own direction.

### MKT-2205 Search quality signals without tracking people

- **Parent / sub-features:** child of MKT-2200, children MKT-2205.1 (aggregates), MKT-2205.2 (no profiles), MKT-2205.3 (retention)
- **What it does:** Improves search using aggregate counts only, so nothing about an individual's searches is stored or profiled.
- **Rules and edge cases:**
  - 1. The only recorded signal is an aggregate count of queries that returned no result and of items opened from a search, per item and per query term.
  - 2. No user identifier is attached to a search event, and no per user search history is stored.
  - 3. Zero result query terms are counted to find missing catalog content, and a term seen fewer than 20 times in 30 days is dropped before it is reviewed.
  - 4. Aggregates are per day and per item or term, with no session or device dimension.
  - 5. Aggregates are retained for 180 days and then deleted.
  - 6. Nothing from search aggregates is used for personalisation, advertising or ranking of a specific user's results.
  - 7. The aggregate table is not joinable to any user record by design, and a test asserts the schema has no user column.
- **Data:** daily aggregate counters.
- **API and events:** search event counters.
- **UI:** none.
- **Repo placement:** marketplace search metrics.
- **Dependencies:** MKT-2200.
- **Acceptance:**
  - [ ] Aggregates only, no user column.
  - [ ] Terms under 20 dropped.
  - [ ] 180 day retention.
  - [ ] Schema test enforces no user dimension.
- **Test plan:** unit (schema test), integration (counter rollup), review (no join path).
- **Sources:** our design.
- **Baseline:** `[ ]` no search metrics.
- **Arabic and RTL:** Query terms are stored as typed; nothing is normalised for storage beyond diacritic folding, so Arabic terms stay readable in review.

### MKT-2206 Search that works on a small screen

- **Parent / sub-features:** child of MKT-2200, children MKT-2206.1 (layout), MKT-2206.2 (keyboard), MKT-2206.3 (limits)
- **What it does:** Makes search, filters and results usable at phone width and by keyboard alone, since a marketplace is often browsed on the same device it is used on.
- **Rules and edge cases:**
  - 1. At phone width filters open in a full height sheet, and the result count is visible on the sheet's apply button.
  - 2. Result cards show name, type, publisher and conformance level without a horizontal scroll.
  - 3. Keyboard: slash focuses search, arrow keys move between results, enter opens, escape clears the query.
  - 4. Applied filters are reachable before the results in tab order, so a keyboard user can change them without scrolling past 50 cards.
  - 5. The result list announces the count when it changes, once, politely.
  - 6. A result card's target size is at least 44 by 44 pixels at phone width.
  - 7. Infinite scroll is capped at 200 items with a load more action, so the end is reachable by keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** phone layout, keyboard bindings.
- **Repo placement:** marketplace browse.
- **Dependencies:** MKT-2200, MKT-400.
- **Acceptance:**
  - [ ] Filter sheet at phone width with a count.
  - [ ] No horizontal scroll on cards.
  - [ ] Keyboard bindings work.
  - [ ] Result list capped with load more.
- **Test plan:** UI (phone width), a11y (keyboard only pass), visual check of a card at 320 pixels.
- **Sources:** our design.
- **Baseline:** `[ ]` no responsive marketplace browse.
- **Arabic and RTL:** Layout mirrors; the keyboard bindings are direction independent; counts use locale digits.
