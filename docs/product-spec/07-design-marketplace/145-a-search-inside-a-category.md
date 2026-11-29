# 07.145 Design marketplace: a search inside a category

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The categories a reader browses are MKT-8300 and filters are MKT-5900. Search order is MKT-9400 and a search with no match is MKT-7900.

### MKT-14500 A search box inside a category

- **Parent / sub-features:** child of MKT-8300, children MKT-14500.1 (the box), MKT-14500.2 (the results), MKT-14500.3 (limits)
- **What it does:** Lets a reader search the items of one category without leaving the category.
- **Rules and edge cases:**
  - 1. A search box inside a category searches that category's items and the app never searches the whole marketplace from it.
  - 2. The results keep the category's own order, on the rule in MKT-5400, and the app never switches to the marketplace's order.
  - 3. The app never shows an item from another category in those results, even when its words match.
  - 4. The box stays on the category page while the results show and the app never sends the reader to the search page.
  - 5. The app keeps the words in the box when the reader opens an item and comes back, on the rule in MKT-13900.
  - 6. The app never shows a line about searching inside a category.
  - 7. An empty box shows the whole category and the app never shows no results for an empty box.
- **Data:** none beyond items and their categories.
- **API and events:** GET `/api/marketplace/categories/:id?q=` returns the matching items of that category.
- **UI:** the category page; states: empty box, words typed, no match.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for categories (path unknown at 37105ab).
- **Dependencies:** MKT-8300, MKT-5400, MKT-9400.
- **Acceptance:**
  - [ ] Only the category searched.
  - [ ] Category order kept.
  - [ ] Reader stays on the page.
  - [ ] Words kept on return.
  - [ ] Empty box shows everything.
- **Test plan:** unit (search scoped to a category), handler test (a match in another category is left out), manual script (search inside a category).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no search is scoped to a category.
- **Arabic and RTL:** The box follows the page's direction and a match on Arabic letters follows the letters as typed.

### MKT-14501 A search inside a category with filters

- **Parent / sub-features:** child of MKT-14500, children MKT-14501.1 (the filters), MKT-14501.2 (the results), MKT-14501.3 (limits)
- **What it does:** Keeps a reader's filters and their words working together inside a category.
- **Rules and edge cases:**
  - 1. A search inside a category keeps the filters the reader set and the app never drops one to fill the results.
  - 2. A filter changed after a search keeps the words in the box and the app never clears them.
  - 3. The app never widens the search beyond the category to show more results.
  - 4. The app shows the filters and the words as they stand when the reader comes back to the page.
  - 5. The app never applies a filter from another category.
  - 6. The app never shows a line about filters and words together.
  - 7. Results that match the words and fail a filter are left out and the app never shows them greyed out, on the rule in MKT-5900.
- **Data:** none.
- **API and events:** GET `/api/marketplace/categories/:id?q=&filters=`.
- **UI:** the category page; states: words and filters, filter changed.
- **Repo placement:** core marketplace module, web page for categories (path unknown).
- **Dependencies:** MKT-14500, MKT-5900.
- **Acceptance:**
  - [ ] Filters kept.
  - [ ] Words kept on a filter change.
  - [ ] No widening.
  - [ ] State kept on return.
  - [ ] Failing items left out.
- **Test plan:** unit (words with filters), manual script (search, then change a filter).
- **Sources:** our design.
- **Baseline:** `[ ]` no category search exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14502 A search inside a category with no match

- **Parent / sub-features:** child of MKT-14500, children MKT-14502.1 (the page), MKT-14502.2 (the words), MKT-14502.3 (limits)
- **What it does:** Keeps a reader in the category when their words match nothing there.
- **Rules and edge cases:**
  - 1. A search inside a category with no match shows one plain sentence and the app never shows the marketplace's no results page, on the rule in MKT-7900.
  - 2. The app never offers to search the whole marketplace in the same breath.
  - 3. The app keeps the box and the filters where they were so the reader can change the words.
  - 4. The app never shows a suggestion from another category.
  - 5. The app never shows a line about the category being small.
  - 6. A reader who clears the box sees the whole category again and the app never keeps the no results state.
  - 7. The app never counts a search with no match.
- **Data:** none.
- **API and events:** GET `/api/marketplace/categories/:id?q=` returns an empty list.
- **UI:** the category page; states: no match, cleared.
- **Repo placement:** core marketplace module, web page for categories (path unknown).
- **Dependencies:** MKT-14500, MKT-7900.
- **Acceptance:**
  - [ ] One plain sentence.
  - [ ] No offer to search everything.
  - [ ] Box and filters kept.
  - [ ] Whole category on a clear.
  - [ ] Nothing counted.
- **Test plan:** unit (empty result), copy review, manual script (search nonsense inside a category).
- **Sources:** our design.
- **Baseline:** `[ ]` no category search exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### MKT-14503 A search inside a category on a slow connection

- **Parent / sub-features:** child of MKT-14500, children MKT-14503.1 (the wait), MKT-14503.2 (an older answer), MKT-14503.3 (limits)
- **What it does:** Keeps the category readable while a search's answer is on its way.
- **Rules and edge cases:**
  - 1. A search whose answer has not come back leaves the category's items on screen and the app never clears them.
  - 2. The app keeps only the answer to the last words typed and never shows an older answer.
  - 3. The app never shows a spinner over the items and never blocks typing.
  - 4. A failed search leaves the items as they stood and the app never retries in a loop.
  - 5. The app never shows a line about a slow connection.
  - 6. A reader who leaves the page during a search drops the answer and the app never shows it elsewhere.
  - 7. The app never sends more than one request for one set of words.
- **Data:** none.
- **API and events:** one request at a time per category search.
- **UI:** the category page; states: answer open, answer shown, failed.
- **Repo placement:** core marketplace module, web page for categories (path unknown).
- **Dependencies:** MKT-14500, MKT-14502.
- **Acceptance:**
  - [ ] Items kept while waiting.
  - [ ] Last answer only.
  - [ ] No spinner.
  - [ ] No retry loop.
  - [ ] One request per search.
- **Test plan:** unit (stale answer dropped), manual script (throttle and type).
- **Sources:** our design.
- **Baseline:** `[ ]` no category search exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14504 What a category search never does

- **Parent / sub-features:** child of MKT-14500, children MKT-14504.1 (no record), MKT-14504.2 (no report), MKT-14504.3 (limits)
- **What it does:** Keeps a reader's words inside the category and out of any record.
- **Rules and edge cases:**
  - 1. The app never keeps the words a reader typed and never shows them on a later visit.
  - 2. The app never sends the words to a service beyond the search request itself and never to the model features.
  - 3. The app never tells a publisher what was searched for inside a category.
  - 4. The app never counts searches per category and never shows a popular search list.
  - 5. The app never changes a category's own order because of what readers searched, on the rule in MKT-5400.
  - 6. The app never shows a promoted item at the top of a category search.
  - 7. The help states in one sentence that a search inside a category looks at that category only.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14500, MKT-5400.
- **Acceptance:**
  - [ ] Words not kept.
  - [ ] Nothing sent to a model.
  - [ ] Nothing told to a publisher.
  - [ ] Order unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a search string, manual script (search, leave, come back).
- **Sources:** our design.
- **Baseline:** `[ ]` no category search exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
