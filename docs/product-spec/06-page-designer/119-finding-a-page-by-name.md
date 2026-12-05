# 06.119 Page designer: finding a page by its name

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's name and heading rule is DSG-9300 and the page list's order is DSG-2100. Nothing in the repo searches pages at this commit.

### DSG-12000 A search field over the page list

- **Parent / sub-features:** child of DSG-2100, children DSG-12000.1 (the field), DSG-12000.2 (the results), DSG-12000.3 (limits)
- **What it does:** Finds a page by the letters in its name as a user types, without a second screen.
- **Rules and edge cases:**
  - 1. The field sits above the page list and filters the rows in place, and the app never opens a search screen of its own.
  - 2. A match is on the letters a name holds and the app never matches a page's body text.
  - 3. The app never matches a block's text, a note or a page's description.
  - 4. Results keep the list's own order, on the rule in DSG-2100, and the app never ranks them by match.
  - 5. The app never shows a result count.
  - 6. A search with no match shows one line in the app's own words and the app never shows an empty list.
  - 7. The app never keeps a search after the list is closed.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Field above the list.
  - [ ] Name only.
  - [ ] List order kept.
  - [ ] No count.
  - [ ] One empty line.
- **Test plan:** unit (search over ten pages), visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over pages exists at commit 37105ab; the app's page list carries no query field.
- **Arabic and RTL:** Letters match as they are written in the device's language.

### DSG-12001 A search that matches several pages

- **Parent / sub-features:** child of DSG-12000, children DSG-12001.1 (the rows), DSG-12001.2 (the highlight), DSG-12001.3 (limits)
- **What it does:** Shows every page whose name holds the letters, in the list's order, and marks nothing else.
- **Rules and edge cases:**
  - 1. Every page whose name holds the letters shows as a row and the app never limits the number of rows.
  - 2. The app never highlights the matched letters inside a name and never bolds a part of one.
  - 3. A row keeps its own name as written and the app never cuts it to the match.
  - 4. Pinned pages keep their place in the results, on the rule in DSG-11600.
  - 5. The app never groups results by anything.
  - 6. A page whose name is empty never matches and never shows as a result.
  - 7. The app never shows the same page twice in one result list.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-12000.
- **Acceptance:**
  - [ ] Every match shown.
  - [ ] No highlight.
  - [ ] Names as written.
  - [ ] Pins kept.
  - [ ] No duplicates.
- **Test plan:** unit (search matching five pages), visual check of the rows.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over pages exists at commit 37105ab.
- **Arabic and RTL:** A name in Arabic matches its own letters.

### DSG-12002 A search while a page is open

- **Parent / sub-features:** child of DSG-12000, children DSG-12002.1 (the open page), DSG-12002.2 (returning), DSG-12002.3 (limits)
- **What it does:** Keeps an open page whole when a user searches from the list.
- **Rules and edge cases:**
  - 1. Searching from the list leaves an open page as it was and the app never closes it.
  - 2. Choosing a result opens that page and the app never opens it in a second place.
  - 3. A user who returns to the list finds the search as they left it, and the app never clears it on the way back.
  - 4. The app never changes an open page's name because it matched a search.
  - 5. A page opened from a result shows its own content and the app never marks it as a search result.
  - 6. The app never keeps a list of the pages a user searched for.
  - 7. The app never reorders the list after a search is cleared.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-12000.
- **Acceptance:**
  - [ ] Open page untouched.
  - [ ] One place per page.
  - [ ] Search kept on return.
  - [ ] No history kept.
  - [ ] Order restored.
- **Test plan:** unit (list state after a search and a return).
- **Sources:** our design.
- **Baseline:** `[ ]` no search over pages exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12003 A name in another language

- **Parent / sub-features:** child of DSG-12000, children DSG-12003.1 (the match), DSG-12003.2 (the row), DSG-12003.3 (limits)
- **What it does:** Matches a name written in the device's language and in the other one, without guessing spellings.
- **Rules and edge cases:**
  - 1. A name written in Arabic matches letters typed in Arabic and the app never swaps them for other letters.
  - 2. The app never folds two letters into one and never ignores a mark a letter carries.
  - 3. A name in one language never matches letters typed in the other and the app never transliterates.
  - 4. A matched row draws its name in its own direction, on the rule in DSG-11200.
  - 5. The app never sorts results by language.
  - 6. A name that holds both languages matches on either part.
  - 7. The app never adds a direction mark to a name in a result.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-12000.
- **Acceptance:**
  - [ ] Arabic matches Arabic.
  - [ ] No letter folding.
  - [ ] No transliteration.
  - [ ] Direction kept in the row.
  - [ ] Mixed names match either part.
- **Test plan:** unit (search in both languages), visual check of a mixed name.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no search over pages exists at commit 37105ab.
- **Arabic and RTL:** This entry is the direction case.

### DSG-12004 What a page search never does

- **Parent / sub-features:** child of DSG-12000, children DSG-12004.1 (no network), DSG-12004.2 (no counts), DSG-12004.3 (limits)
- **What it does:** Keeps a page search on the device and out of anyone else's hands.
- **Rules and edge cases:**
  - 1. The app never sends a search to a server and never asks one for results.
  - 2. The app never counts searches and never reports one.
  - 3. The app never shows a suggested search or a recent one.
  - 4. The app never searches a shared page's text on the reader's behalf.
  - 5. The app never keeps an index of page names anywhere but the device.
  - 6. The app never searches a page a user cannot open.
  - 7. The help states in one sentence that a search looks at page names on this device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12000.
- **Acceptance:**
  - [ ] Nothing sent.
  - [ ] No counts.
  - [ ] No suggestions.
  - [ ] No index elsewhere.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no request on a search.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over pages exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
