# 07.153 Design marketplace: a search with a misspelled word

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What the search box suggests is MKT-13500 and a search with no results is MKT-7900. Search runs through `packages/core/src/online/index.ts`.

### MKT-15300 A search with a misspelled word

- **Parent / sub-features:** child of MKT-13500, children MKT-15300.1 (the search), MKT-15300.2 (the results), MKT-15300.3 (limits)
- **What it does:** Finds items when a reader types a word with a letter wrong, without changing what they typed.
- **Rules and edge cases:**
  - 1. A search with one letter wrong still finds items whose names match closely and the app never returns nothing for a near miss.
  - 2. The app keeps the reader's own words in the search box and the app never replaces them with its correction.
  - 3. The app never shows a line saying the reader spelled a word wrong.
  - 4. The app ranks an exact match above a near match and never puts the near match first, on the rule in MKT-9400.
  - 5. The app never corrects a publisher's name into another publisher's name.
  - 6. The app never corrects a word in a language the reader is not searching in.
  - 7. A search with two words wrong still finds nothing rather than a loose match, and the app shows the page for no results, on the rule in MKT-7900.
- **Data:** item names and publishers indexed for search.
- **API and events:** GET `/api/marketplace/search?q=`.
- **UI:** the search box and the results; states: exact, near match, nothing.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, web search page (path unknown at 37105ab).
- **Dependencies:** MKT-13500, MKT-9400, MKT-7900.
- **Acceptance:**
  - [ ] Near miss finds items.
  - [ ] Typed words kept.
  - [ ] No correction line.
  - [ ] Exact match first.
  - [ ] Two words wrong shows no results.
- **Test plan:** unit (near match ranking), manual script (search with a letter wrong).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no rule covers a misspelled search.
- **Arabic and RTL:** A near match works the same in a right to left script and the app never swaps letters to correct a word.

### MKT-15301 A search word in two scripts at once

- **Parent / sub-features:** child of MKT-15300, children MKT-15301.1 (the word), MKT-15301.2 (the results), MKT-15301.3 (limits)
- **What it does:** Finds an item whose name is written in one script when the reader types the other.
- **Rules and edge cases:**
  - 1. A search in one script finds items named in the other when the names are the same word and the app never returns nothing for that.
  - 2. The app keeps the reader's script in the search box and never rewrites it.
  - 3. The app never shows both scripts in one result's name.
  - 4. The app keeps the order of results the same whichever script was typed, on the rule in MKT-9400.
  - 5. The app never matches a word that only looks alike in another script.
  - 6. The app never corrects a script the reader did not use.
  - 7. The app never shows a line about a script.
- **Data:** item names with their script indexed.
- **API and events:** GET `/api/marketplace/search?q=`.
- **UI:** the results; states: same script, other script.
- **Repo placement:** core marketplace module, web search page (path unknown).
- **Dependencies:** MKT-15300, MKT-9400.
- **Acceptance:**
  - [ ] Cross script match found.
  - [ ] Typed script kept.
  - [ ] One script per name.
  - [ ] Order unchanged.
  - [ ] No line shown.
- **Test plan:** unit (cross script match), manual script (search a name in the other script).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers a search across scripts at commit 37105ab.
- **Arabic and RTL:** The search box's direction comes from what the reader types and never from the item's name.

### MKT-15302 A search that is only part of a word

- **Parent / sub-features:** child of MKT-15300, children MKT-15302.1 (the part), MKT-15302.2 (the results), MKT-15302.3 (limits)
- **What it does:** Finds items from the first letters of their name while the reader is still typing.
- **Rules and edge cases:**
  - 1. A search of the first letters of a name finds that item and the app never waits for the whole word.
  - 2. The app never reorders results while the reader types beyond the first match.
  - 3. The app never shows an item whose name only contains the letters in the middle and puts it after the ones that start with them, on the rule in MKT-9400.
  - 4. The app keeps the reader's place in the list when more results arrive and never jumps them to the top.
  - 5. A search of one letter returns the same first items every time and the app never shuffles them.
  - 6. The app never shows a line about a short search.
  - 7. The app never searches a part of a word the reader did not type.
- **Data:** item names indexed by prefix.
- **API and events:** GET `/api/marketplace/search?q=` per keystroke, debounced.
- **UI:** the results; states: one letter, full word.
- **Repo placement:** core marketplace module, web search page (path unknown).
- **Dependencies:** MKT-15300, MKT-9400.
- **Acceptance:**
  - [ ] Prefix finds the item.
  - [ ] Order stable while typing.
  - [ ] Reader's place kept.
  - [ ] One letter stable.
  - [ ] No line shown.
- **Test plan:** unit (prefix search), manual script (type a name one letter at a time).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a prefix search at commit 37105ab.
- **Arabic and RTL:** Prefix matching uses the letters the reader typed in their own script.

### MKT-15303 A search the reader repeats after a miss

- **Parent / sub-features:** child of MKT-15300, children MKT-15303.1 (the repeat), MKT-15303.2 (the words), MKT-15303.3 (limits)
- **What it does:** Keeps a reader's second try from being treated as a new search with new suggestions.
- **Rules and edge cases:**
  - 1. A search the reader repeats finds the same results and the app never returns a different set for the same words.
  - 2. The app keeps the reader's first words in the box when they go back to the results.
  - 3. The app never shows a suggestion based on the reader's earlier miss, on the rule in MKT-13500.
  - 4. The app never counts how many times a reader searched the same words.
  - 5. The app never tells a publisher what readers searched before they found an item.
  - 6. The app never shows a line about a repeated search.
  - 7. The app keeps the page for no results the same on a repeat, on the rule in MKT-7900.
- **Data:** none beyond items.
- **API and events:** GET `/api/marketplace/search?q=`.
- **UI:** the search box and the results; states: first try, repeat.
- **Repo placement:** core marketplace module, web search page (path unknown).
- **Dependencies:** MKT-15300, MKT-13500, MKT-7900.
- **Acceptance:**
  - [ ] Same results on a repeat.
  - [ ] Words kept.
  - [ ] No suggestion from a miss.
  - [ ] Nothing counted.
  - [ ] No line shown.
- **Test plan:** unit (repeat search), manual script (search twice with the same words).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a repeated search at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15304 What a misspelled search never does

- **Parent / sub-features:** child of MKT-15300, children MKT-15304.1 (no rewrite), MKT-15304.2 (no report), MKT-15304.3 (limits)
- **What it does:** Keeps a near match from changing the reader's words, a publisher's name or a listing's place.
- **Rules and edge cases:**
  - 1. A near match never changes the reader's words in the box and the app never stores a corrected version.
  - 2. The app never installs an item from a near match the reader did not open.
  - 3. The app never shows a near match as an exact one and never hides the difference from the reader's words.
  - 4. The app never reports a search that found nothing and never counts misses.
  - 5. The app never tells a publisher which words readers typed before finding their item.
  - 6. The app never renames an item to match a common misspelling.
  - 7. The help states in one sentence that a search finds items whose names are close to what was typed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15300, MKT-11700.
- **Acceptance:**
  - [ ] Words unchanged.
  - [ ] Nothing installed.
  - [ ] No miss counted.
  - [ ] Publisher not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (search a misspelling, then read the box).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a near match may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
