# 07.171 Design marketplace: a search with a typo

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. How results are ordered is MKT-9400 and a search by publisher is MKT-11300. Search runs over `packages/core/src/plugin-loader.ts`.

### MKT-17100 A search with a typo

- **Parent / sub-features:** child of MKT-9400, children MKT-17100.1 (the word), MKT-17100.2 (the results), MKT-17100.3 (limits)
- **What it does:** Finds items whose names the reader nearly typed, without changing what they typed.
- **Rules and edge cases:**
  - 1. A search with a typo keeps the reader's own words in the field and the app never corrects them in place.
  - 2. The app finds an item whose name matches the word with one letter wrong.
  - 3. The app never finds an item for a word that matches nothing else on the rule in MKT-9400.
  - 4. The app keeps the order of results by the reader's own words first and the near matches after.
  - 5. The app never shows a line saying the search was corrected.
  - 6. The app keeps a search with no results as no results and the app never fills the page with near matches.
  - 7. A word the reader typed in another script is searched as typed.
- **Data:** none.
- **API and events:** none.
- **UI:** the search field; states: exact match, near match, no results.
- **Repo placement:** `packages/core/src/plugin-loader.ts`, search path (path unknown at 37105ab).
- **Dependencies:** MKT-9400, MKT-11300.
- **Acceptance:**
  - [ ] Field keeps the typed words.
  - [ ] Near match found.
  - [ ] Order puts exact matches first.
  - [ ] No correction line.
  - [ ] Empty result stays empty.
- **Test plan:** unit (near match ranking), manual script (search for an item name with one letter changed).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin-loader.ts` lists items at commit 37105ab and no rule covers a misspelled search word.
- **Arabic and RTL:** The field keeps the reader's own direction and its words are never rewritten.

### MKT-17101 A search where a letter is left out

- **Parent / sub-features:** child of MKT-17100, children MKT-17101.1 (the letter), MKT-17101.2 (the results), MKT-17101.3 (limits)
- **What it does:** Finds an item when the reader leaves out a letter or adds one.
- **Rules and edge cases:**
  - 1. A word with one letter left out still finds the item whose name holds it.
  - 2. A word with one letter added finds the same item and the app never returns two copies of it.
  - 3. The app keeps the results in the order the reader would expect, on the rule in MKT-9400.
  - 4. The app never matches a word shorter than three letters on a missing letter.
  - 5. The app never shows a line about a near match.
  - 6. The app keeps a result's own name as the publisher wrote it.
  - 7. A reader who searches twice with the same typo sees the same results.
- **Data:** none.
- **API and events:** none.
- **UI:** the search field; states: letter left out, letter added.
- **Repo placement:** `packages/core/src/plugin-loader.ts`.
- **Dependencies:** MKT-17100, MKT-9400.
- **Acceptance:**
  - [ ] Missing letter finds the item.
  - [ ] Extra letter finds the item once.
  - [ ] Order kept.
  - [ ] Short words not matched loosely.
  - [ ] Same results twice.
- **Test plan:** unit (letter edit distance), manual script (search three item names with a letter removed).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a missing or added letter at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17102 A search in a language the reader typed wrong

- **Parent / sub-features:** child of MKT-17100, children MKT-17102.1 (the script), MKT-17102.2 (the results), MKT-17102.3 (limits)
- **What it does:** Keeps a search from matching items across scripts on a near match alone.
- **Rules and edge cases:**
  - 1. A word typed in one script near matches items in that script and the app never matches a word in another script.
  - 2. The app keeps the reader's own words when the page is in another language, on the rule in MKT-12400.
  - 3. The app never transliterates a word to find more results.
  - 4. The app never shows a line about a script.
  - 5. The app keeps an item whose name is written in two scripts reachable from either.
  - 6. The app never reorders results for a change of script.
  - 7. A word with a mark above a letter matches the same word without the mark.
- **Data:** none.
- **API and events:** none.
- **UI:** the search field; states: one script, two scripts.
- **Repo placement:** `packages/core/src/plugin-loader.ts`.
- **Dependencies:** MKT-17100, MKT-12400.
- **Acceptance:**
  - [ ] No cross script near match.
  - [ ] Reader's words kept.
  - [ ] No transliteration.
  - [ ] Two script names reachable from both.
  - [ ] Marked letter matches unmarked.
- **Test plan:** unit (script separation), manual script (search an Arabic item name from an English page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a near match across scripts at commit 37105ab.
- **Arabic and RTL:** The field follows the reader's own direction.

### MKT-17103 A search with a typo that finds nothing

- **Parent / sub-features:** child of MKT-17100, children MKT-17103.1 (the empty result), MKT-17103.2 (the words), MKT-17103.3 (limits)
- **What it does:** Keeps an empty result honest and useful without guessing what the reader meant.
- **Rules and edge cases:**
  - 1. A search that finds nothing shows nothing found and the app never shows a made up result, on the rule in MKT-4200.
  - 2. The app keeps the reader's words in the field so they can fix the typo.
  - 3. The app never offers a suggestion the reader did not type as if it were their search.
  - 4. The app never shows an item from another category to fill the page.
  - 5. The app never shows a line blaming the reader's spelling.
  - 6. The app keeps the empty state's own words short and the app never lists what to try.
  - 7. A reader who clears the field returns to the list they came from, on the rule in MKT-12900.
- **Data:** none.
- **API and events:** none.
- **UI:** the search field; states: no results.
- **Repo placement:** `packages/core/src/plugin-loader.ts`.
- **Dependencies:** MKT-17100, MKT-4200, MKT-12900.
- **Acceptance:**
  - [ ] Nothing found shown.
  - [ ] Words kept in the field.
  - [ ] No filled page.
  - [ ] No blame.
  - [ ] Clearing returns to the list.
- **Test plan:** unit (empty result), manual script (search a word that matches no item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a misspelled search that finds nothing at commit 37105ab.
- **Arabic and RTL:** The empty state follows the page's direction.

### MKT-17104 What a near match never does

- **Parent / sub-features:** child of MKT-17100, children MKT-17104.1 (no rewrite), MKT-17104.2 (no report), MKT-17104.3 (limits)
- **What it does:** Keeps a near match from rewriting the reader's words, reporting them or widening a search on its own.
- **Rules and edge cases:**
  - 1. A near match never rewrites the reader's words in the field or in the address of the page.
  - 2. The app never reports what a reader misspelled.
  - 3. The app never widens a search to another category without the reader.
  - 4. The app never learns a spelling from one reader and uses it for another.
  - 5. The app never sends a reader's words to another service for spelling, on the rule in MKT-13800.
  - 6. The app never shows a result whose name only shares a common word with the search.
  - 7. The help states in one sentence that a search finds near spellings of the same words.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17100, MKT-13800.
- **Acceptance:**
  - [ ] Words not rewritten.
  - [ ] Nothing reported.
  - [ ] No widening.
  - [ ] Nothing sent out.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (search with a typo and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a near match may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
