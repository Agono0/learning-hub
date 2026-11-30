# 07.113 Design marketplace: finding designs by publisher

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search order is MKT-3000 and a listing's publisher name is MKT-9200. The publisher name is the only thing a search can match here; the app keeps no accounts.

### MKT-11300 A search that matches a publisher's name

- **Parent / sub-features:** child of MKT-3000, children MKT-11300.1 (the match), MKT-11300.2 (the order), MKT-11300.3 (limits)
- **What it does:** Finds the designs a named publisher put up, in the order search already uses.
- **Rules and edge cases:**
  - 1. A search that matches a publisher's name returns that publisher's listings and the app never returns another publisher's.
  - 2. The results keep the order in MKT-3000 and the app never puts a publisher's listings first for matching the name.
  - 3. The app never matches part of a publisher's name where it would return every listing.
  - 4. A match on a publisher's name and on a design's name in one search returns both kinds and the app never merges them into one row.
  - 5. The app never shows a publisher's page as a separate result and never links to one.
  - 6. A search with no match shows the empty state, on the rule in MKT-3000.
  - 7. The app never remembers a publisher a user searched for.
- **Data:** listings.
- **API and events:** none.
- **UI:** search.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-3000.
- **Acceptance:**
  - [ ] Publisher's listings returned.
  - [ ] Order unchanged.
  - [ ] No broad partial match.
  - [ ] Both kinds shown.
  - [ ] Nothing remembered.
- **Test plan:** unit (search by a publisher name), check the result order.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over listings exists at commit 37105ab; `packages/core/src/online/index.ts` carries the community item shape with no query.
- **Arabic and RTL:** A name in Arabic matches as it is written.

### MKT-11301 A publisher's name that is used twice

- **Parent / sub-features:** child of MKT-11300, children MKT-11301.1 (the results), MKT-11301.2 (the row), MKT-11301.3 (limits)
- **What it does:** Shows both publishers' designs without pretending they are one person.
- **Rules and edge cases:**
  - 1. Two publishers with the same name each keep their own listings, and the app never joins them.
  - 2. Each result row shows the design's own name and its publisher's name, and the app never adds a second name to tell them apart.
  - 3. The app never numbers two publishers and never shows a number beside a name.
  - 4. The app never hides one publisher's results because the name matched another.
  - 5. The app never says two listings come from the same publisher.
  - 6. A user who opens a listing sees that listing's own publisher, on the rule in MKT-9200.
  - 7. The app never keeps a list of publisher names and never shows one.
- **Data:** listings.
- **API and events:** none.
- **UI:** search.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11300.
- **Acceptance:**
  - [ ] Listings kept apart.
  - [ ] Both names on each row.
  - [ ] No numbering.
  - [ ] Nothing hidden.
  - [ ] No publisher list.
- **Test plan:** unit (two publishers, one name), visual check of the rows.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over listings exists at commit 37105ab.
- **Arabic and RTL:** Each name follows its own direction.

### MKT-11302 A publisher whose listings were taken down

- **Parent / sub-features:** child of MKT-11300, children MKT-11302.1 (the results), MKT-11302.2 (an installed copy), MKT-11302.3 (limits)
- **What it does:** Keeps a search from returning a listing that is gone, and keeps an installed design working.
- **Rules and edge cases:**
  - 1. A taken down listing never appears in a publisher's search results.
  - 2. The app never shows a row saying the listing was taken down.
  - 3. An installed design from that listing keeps working, on the rule in MKT-11101.
  - 4. A user who searches the publisher again sees only what is still up.
  - 5. The app never counts the listings a publisher has lost.
  - 6. The app never shows a publisher's name where every listing is gone and never shows an empty publisher.
  - 7. A listing taken down while a user reads it keeps its page until they leave it, on the rule in MKT-7200.
- **Data:** listings.
- **API and events:** none.
- **UI:** search.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11300.
- **Acceptance:**
  - [ ] Gone listing absent.
  - [ ] No notice row.
  - [ ] Installed design works.
  - [ ] Only live listings shown.
  - [ ] No counts.
- **Test plan:** unit (search after a takedown), check an installed design.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over listings exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11303 A publisher's name that is empty

- **Parent / sub-features:** child of MKT-11300, children MKT-11303.1 (the row), MKT-11303.2 (the search), MKT-11303.3 (limits)
- **What it does:** Keeps a listing whose publisher name is missing findable by its own name and never by nothing.
- **Rules and edge cases:**
  - 1. A listing with no publisher name shows the app's own words in its row and the app never leaves the name blank.
  - 2. A search never matches an empty publisher name and never returns every listing without one.
  - 3. A search that matches a listing's own name returns that listing, whatever its publisher name.
  - 4. The app never fills a publisher name from a design's own name.
  - 5. The app never hides a listing for having no publisher name.
  - 6. The app never groups listings with no publisher name under one heading.
  - 7. The app never shows a publisher's name as a link.
- **Data:** listings.
- **API and events:** none.
- **UI:** search.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11300.
- **Acceptance:**
  - [ ] App's own words in the row.
  - [ ] Empty name never matches.
  - [ ] Design name still matches.
  - [ ] Listing never hidden.
  - [ ] Name never a link.
- **Test plan:** unit (search over a listing with no publisher name), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over listings exists at commit 37105ab.
- **Arabic and RTL:** The app's own words follow the device's language.

### MKT-11304 What a publisher search never shows

- **Parent / sub-features:** child of MKT-11300, children MKT-11304.1 (no profile), MKT-11304.2 (no counts), MKT-11304.3 (limits)
- **What it does:** Keeps a publisher a name on a row rather than a page of their own.
- **Rules and edge cases:**
  - 1. The app never shows a publisher's other designs as a set and never offers a view of them.
  - 2. The app never shows how many designs a publisher has put up.
  - 3. The app never shows a publisher's name in a list of suggestions.
  - 4. The app never shows a publisher's name in the search field as the user types.
  - 5. The app never keeps a publisher's name in a saved search and never offers one.
  - 6. The app never orders results by a publisher's activity.
  - 7. The help states in one sentence that a search matches names and shows listings one by one.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11300.
- **Acceptance:**
  - [ ] No publisher view.
  - [ ] No counts.
  - [ ] No suggestions.
  - [ ] No saved search.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the search field has no suggestions.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over listings exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
