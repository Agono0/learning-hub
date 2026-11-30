# 07.94 Design marketplace: the order of what a reader finds

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Categories are MKT-8300; searching in two languages is MKT-9202.

### MKT-9400 How results are ordered

- **Parent / sub-features:** child of MKT-8300, children MKT-9400.1 (the order), MKT-9400.2 (ties), MKT-9400.3 (limits)
- **What it does:** Orders what a reader finds by how well the name matches, and by nothing else.
- **Rules and edge cases:**
  - 1. Results are ordered by how well an item's name matches the query, with an exact name first and a name that starts with the query next.
  - 2. Where two items match as well, the newer item stands first, and the app never uses installs or views to break a tie.
  - 3. The app shows no install count, no view count and no popularity mark beside a result.
  - 4. A result shows the item's name, its publisher's name and its block count, and nothing that ranks it.
  - 5. An item the reader already installed stays in the results and is marked as installed, rather than being pushed down or hidden.
  - 6. The app never re-orders results for a reader based on what they installed before.
  - 7. A search that matches nothing shows one line and the reader's query stays in the box.
- **Data:** listings.
- **API and events:** none.
- **UI:** the results page.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Match quality orders results.
  - [ ] Newest breaks a tie.
  - [ ] No counts shown.
  - [ ] Installed items marked, not moved.
  - [ ] No personal re-ordering.
- **Test plan:** unit (order across exact, prefix and partial matches, plus a tie), copy review of a result.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace search exists.
- **Arabic and RTL:** The result list mirrors and names follow their own direction.

### MKT-9401 A search that finds too much

- **Parent / sub-features:** child of MKT-9400, children MKT-9401.1 (narrowing), MKT-9401.2 (no filters), MKT-9401.3 (limits)
- **What it does:** Keeps a broad search from turning into a filter panel.
- **Rules and edge cases:**
  - 1. Results show the first twenty items and the app offers one control to show the next twenty, never a page count.
  - 2. A reader narrows a search by typing more words, and the app offers no filter by category, surface, publisher or language.
  - 3. Every word in a query must match the item's name, so a second word narrows rather than widens.
  - 4. The app never treats a query's words as optional and never falls back to a looser search without the reader typing it.
  - 5. Where the reader's query matches more than two hundred items, the app says so in one line and shows the first twenty.
  - 6. The app never suggests a search the reader did not type, and it never shows a list of popular searches.
  - 7. The show more control is not offered when the results end.
- **Data:** listings.
- **API and events:** none.
- **UI:** the results page.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-9400.
- **Acceptance:**
  - [ ] Twenty at a time.
  - [ ] No filters.
  - [ ] Every word must match.
  - [ ] No looser fallback.
  - [ ] No suggested searches.
- **Test plan:** unit (multi word queries, the two hundred case), check the show more control at the end.
- **Sources:** our design.
- **Baseline:** `[ ]` no search exists.
- **Arabic and RTL:** The control is translated and mirrors.

### MKT-9402 A reader who installed a lot

- **Parent / sub-features:** child of MKT-9400, children MKT-9402.1 (installed), MKT-9402.2 (their own pages), MKT-9402.3 (limits)
- **What it does:** Keeps a reader's own work out of the marketplace's results.
- **Rules and edge cases:**
  - 1. A reader's own pages never appear in marketplace results, since a page is not a listing.
  - 2. A design the reader installed appears in results as any listing does, marked as installed.
  - 3. The app never shows a reader a list of designs they installed inside the marketplace, and the installed list stands on its own.
  - 4. The app never hides a design from a reader because they installed something similar.
  - 5. Where a reader installed a design and its publisher unpublished it, the design does not appear in results and the reader's install stays.
  - 6. The app never counts a reader's installs on a listing or beside a result.
  - 7. The app never recommends a design based on what a reader installed, and it has no recommendation area.
- **Data:** listings, installs.
- **API and events:** none.
- **UI:** the results page.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-9400.
- **Acceptance:**
  - [ ] Own pages never listed.
  - [ ] Installed designs still appear, marked.
  - [ ] No install list in the marketplace.
  - [ ] Unpublished design leaves results.
  - [ ] No recommendations.
- **Test plan:** unit (results with an installed design and an unpublished one), check no recommendation path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no search and no install record exist.
- **Arabic and RTL:** Direction independent.

### MKT-9403 A name that matches a category

- **Parent / sub-features:** child of MKT-9400, children MKT-9403.1 (category), MKT-9403.2 (one item in two), MKT-9403.3 (limits)
- **What it does:** Decides what a search shows when a query is also a category's name.
- **Rules and edge cases:**
  - 1. A query that matches a category's name shows that category's items in the results, ordered as any results are.
  - 2. A category never takes the top of the results as a shortcut, and the app shows no category link above them.
  - 3. An item in two categories appears once in the results, since a result is an item and not a place.
  - 4. The app never counts a category as a match for an item whose name does not hold the query.
  - 5. Where a query matches a category and no item's name, the results say in one line that nothing matched by name and show the category's items under it.
  - 6. The app never renames a category to suit a search and never creates a category from a query.
  - 7. A category's items appear in results only while the category is one the reader may browse.
- **Data:** listings, categories.
- **API and events:** none.
- **UI:** the results page.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-9400.
- **Acceptance:**
  - [ ] Category items shown in results.
  - [ ] No shortcut link.
  - [ ] Item appears once.
  - [ ] One line when no name matched.
  - [ ] No category created from a query.
- **Test plan:** unit (query equal to a category name), check an item in two categories.
- **Sources:** our design.
- **Baseline:** `[ ]` no categories and no search exist.
- **Arabic and RTL:** Category names follow their own direction.

### MKT-9404 What ordering does not promise

- **Parent / sub-features:** child of MKT-9400, children MKT-9404.1 (no quality), MKT-9404.2 (no paid place), MKT-9404.3 (limits)
- **What it does:** Keeps the order from reading as a judgement about which design is better.
- **Rules and edge cases:**
  - 1. No copy says the first result is the best, the most used or the most loved, since the order is a name match.
  - 2. No publisher can pay for a place in the results, and the app has no promoted item.
  - 3. The app never shows a rating, a review or a count of installs anywhere in the marketplace.
  - 4. The app never learns from what a reader pressed in results and keeps no record of it.
  - 5. No copy promises that a search finds every item whose name matches, since unpublished items are left out.
  - 6. The app never adjusts the order for a reader's device or country.
  - 7. The help states in one sentence that results are ordered by how well a name matches.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9400.
- **Acceptance:**
  - [ ] No quality claim.
  - [ ] No paid placement.
  - [ ] No ratings or counts.
  - [ ] No press tracking.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no promoted field and no press record.
- **Sources:** our design.
- **Baseline:** `[ ]` no search exists.
- **Arabic and RTL:** The sentence is translated.
