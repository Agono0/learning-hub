# 06.59 Page designer: searching the block library

Repo checked at commit ee1357e1. Template: `../00-entry-template.md`. Baseline read from the block library code and `apps/web/src/components/designer` usage. Everything below is our design unless a Sources line says otherwise. The library's categories are DSG-1100s; this covers the search inside it.

### DSG-5900 What a search matches

- **Parent / sub-features:** child of DSG-1103, children DSG-5900.1 (fields), DSG-5900.2 (matching), DSG-5900.3 (limits)
- **What it does:** Finds a block by the words a designer would use for it, in either of the app's languages.
- **Rules and edge cases:**
  - 1. Search matches a block's name, its short description and a small set of synonyms the app ships with it.
  - 2. A block's own settings, its values and its place on the page are never searched, since the library holds block types, not page content.
  - 3. Matching is by substring after trimming, case folding and Arabic normalisation, so a partial word finds the block.
  - 4. A search in Arabic finds a block whose name is Arabic, and an English name is not required to exist for it.
  - 5. A synonym list is fixed per block and never learned from what designers search for.
  - 6. A test asserts a partial word matches and that a page value does not.
  - 7. A test asserts an Arabic term matches without an English name.
- **Data:** block names, descriptions, synonyms.
- **API and events:** none.
- **UI:** a search field above the library.
- **Repo placement:** designer, block library.
- **Dependencies:** DSG-1103.
- **Acceptance:**
  - [ ] Name, description and synonyms.
  - [ ] Never page content.
  - [ ] Substring after normalisation.
  - [ ] Works in Arabic alone.
- **Test plan:** unit (matching fixtures), integration (search in both languages).
- **Sources:** our design.
- **Baseline:** `[ ]` no search rules.
- **Arabic and RTL:** Covered by rules 3 and 4.

### DSG-5901 The order results appear in

- **Parent / sub-features:** child of DSG-5900, children DSG-5901.1 (order), DSG-5901.2 (empty), DSG-5901.3 (limits)
- **What it does:** Keeps a short result list predictable, since a designer looking for a block wants it in the same place every time.
- **Rules and edge cases:**
  - 1. Results are ordered by whether the match is at the start of the name, then alphabetically by name.
  - 2. There is no relevance score, no popularity order and no suggestion from what other designers used.
  - 3. A search with no match shows one line stating that no block matched and the categories remain available below it.
  - 4. An empty search shows the categories as they were, and clearing the field returns to the last category the designer had open.
  - 5. The result count is shown, so a designer knows whether the list is everything.
  - 6. A test asserts the order and that a no-match search leaves the categories visible.
  - 7. A test asserts clearing the field returns to the last category.
- **Data:** search results.
- **API and events:** none.
- **UI:** the result list.
- **Repo placement:** designer, block library.
- **Dependencies:** DSG-5900.
- **Acceptance:**
  - [ ] Start of name first, then alphabetical.
  - [ ] No score or popularity.
  - [ ] No-match line with categories kept.
  - [ ] Clearing returns to the last category.
- **Test plan:** unit (ordering), integration (search then clear).
- **Sources:** our design.
- **Baseline:** `[ ]` no ordering rule.
- **Arabic and RTL:** Names sort with locale collation.

### DSG-5902 A block that is not available on this page

- **Parent / sub-features:** child of DSG-5900, children DSG-5902.1 (unavailable), DSG-5902.2 (reason), DSG-5902.3 (limits)
- **What it does:** Handles a block that exists but cannot be used here, so a designer does not think it is missing.
- **Rules and edge cases:**
  - 1. A block that is not allowed on this page still appears in results and is marked as not available here, with the reason in one line.
  - 2. The reason is one of three: the page is at its block limit, the block needs a wider screen than the page has, or the block needs data this page cannot reach.
  - 3. An unavailable block cannot be placed, and the library states that rather than silently doing nothing.
  - 4. The mark is never hidden behind a hover, since a phone has no hover.
  - 5. Availability is recomputed when the page changes, so a block becomes available again after space is freed.
  - 6. A test asserts an unavailable block is present, marked and unplaceable.
  - 7. A test asserts availability updates after a page change.
- **Data:** block availability per page.
- **API and events:** none.
- **UI:** the result row with a mark.
- **Repo placement:** designer, block library.
- **Dependencies:** DSG-5900.
- **Acceptance:**
  - [ ] Present with a mark.
  - [ ] One of three reasons.
  - [ ] Cannot be placed.
  - [ ] Recomputed on page change.
- **Test plan:** unit (availability), integration (fill the page then search).
- **Sources:** our design.
- **Baseline:** `[ ]` no unavailable state in the library.
- **Arabic and RTL:** Reasons are translated.

### DSG-5903 Adding from a search result

- **Parent / sub-features:** child of DSG-5900, children DSG-5903.1 (add), DSG-5903.2 (after), DSG-5903.3 (limits)
- **What it does:** Makes a result usable without a second trip through the categories.
- **Rules and edge cases:**
  - 1. A result can be added from the list, by tap or by the same keyboard shortcut the library uses (DSG-4700).
  - 2. The block is placed by the current placement rule, so a search never changes where a block lands.
  - 3. The search text is kept after an add, so a designer adding two of the same block does not retype it.
  - 4. The result list stays open until the designer closes it, and the placed block is selected.
  - 5. Adding from a result never inserts at a different position than adding from the category would.
  - 6. A test asserts the search text survives an add.
  - 7. A test asserts placement matches the category path.
- **Data:** search state.
- **API and events:** none.
- **UI:** the result row with an add action.
- **Repo placement:** designer, block library.
- **Dependencies:** DSG-5900, DSG-4700.
- **Acceptance:**
  - [ ] Add from the list.
  - [ ] Same placement as the category.
  - [ ] Search text kept.
  - [ ] Block selected after adding.
- **Test plan:** unit (placement), integration (add two blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` no add from search rule.
- **Arabic and RTL:** Not applicable beyond placement.

### DSG-5904 What library search does not do

- **Parent / sub-features:** child of DSG-5900, children DSG-5904.1 (no page search), DSG-5904.2 (wording), DSG-5904.3 (limits)
- **What it does:** Keeps the library's search from being mistaken for a search over the designer's own pages.
- **Rules and edge cases:**
  - 1. The library search never searches the designer's pages, blocks, notes or item data, and finding text on a page is a separate feature (DSG-5000).
  - 2. It never suggests a block from the page's content, such as a chart because the page has numbers.
  - 3. There is no search history and no recent searches list.
  - 4. No copy calls a result recommended, popular or best.
  - 5. The help states that the search finds block types, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts a page's text is not searched from the library.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-5900.
- **Acceptance:**
  - [ ] Never searches page content.
  - [ ] No content based suggestion.
  - [ ] No search history.
  - [ ] Block types only, stated.
- **Test plan:** copy review, unit (no page search path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
