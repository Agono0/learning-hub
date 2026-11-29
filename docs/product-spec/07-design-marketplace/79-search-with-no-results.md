# 07.79 Design marketplace: a search that finds nothing

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the search route. Everything below is our design unless a Sources line says otherwise. Search is MKT-5400s and the marketplace list is MKT-3500; this covers an empty result.

### MKT-7900 The page for no results

- **Parent / sub-features:** child of MKT-5400, children MKT-7900.1 (message), MKT-7900.2 (state), MKT-7900.3 (limits)
- **What it does:** States that nothing matched rather than leaving a reader looking at an empty area.
- **Rules and edge cases:**
  - 1. The page states that no item matches the words, and it repeats the words as the reader typed them.
  - 2. The search field keeps its text, so the reader can change it.
  - 3. The page shows no spinner and no loading state after the search has finished.
  - 4. The app never shows an empty list without the message.
  - 5. A test asserts the message and the words.
  - 6. A test asserts the field keeps the text.
  - 7. A test asserts no spinner after finishing.
- **Data:** search words.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** search.
- **Dependencies:** MKT-5400.
- **Acceptance:**
  - [ ] Message shown.
  - [ ] Words repeated.
  - [ ] Text kept.
  - [ ] No spinner.
- **Test plan:** unit (empty result), integration (search).
- **Sources:** our design.
- **Baseline:** `[ ]` no result message unstated.
- **Arabic and RTL:** The message is translated; words keep their direction.

### MKT-7901 What the page offers next

- **Parent / sub-features:** child of MKT-7900, children MKT-7901.1 (offers), MKT-7901.2 (not offered), MKT-7901.3 (limits)
- **What it does:** Gives a reader a way on without guessing what they meant.
- **Rules and edge cases:**
  - 1. The page offers the marketplace front page and the list of categories, and nothing else.
  - 2. The page never offers a similar word, a correction, a popular item or a recommended item.
  - 3. The app never searches again with different words on its own.
  - 4. The page never shows items that do not match as a fallback.
  - 5. A test asserts the two ways on and no others.
  - 6. A test asserts no correction path exists.
  - 7. A test asserts no fallback items.
- **Data:** none.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** search.
- **Dependencies:** MKT-7900.
- **Acceptance:**
  - [ ] Two ways on.
  - [ ] No correction.
  - [ ] No re-search.
  - [ ] No fallback items.
- **Test plan:** unit (offers), integration (empty result).
- **Sources:** our design.
- **Baseline:** `[ ]` next steps unstated.
- **Arabic and RTL:** The page mirrors.

### MKT-7902 A search with words in another script

- **Parent / sub-features:** child of MKT-7900, children MKT-7902.1 (script), MKT-7902.2 (mixed), MKT-7902.3 (limits)
- **What it does:** Keeps a search in Arabic from failing because of how the words are stored.
- **Rules and edge cases:**
  - 1. A search in Arabic matches Arabic item names, including where the name uses a different form of the same letter.
  - 2. A search mixing Arabic and Latin words matches items holding both.
  - 3. The app never transliterates a word to another script to find a match.
  - 4. A search never matches on a word's translation.
  - 5. A test asserts an Arabic search matches a name with a different letter form.
  - 6. A test asserts a mixed search works.
  - 7. A test asserts no transliteration path exists.
- **Data:** item name.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** search.
- **Dependencies:** MKT-7900.
- **Acceptance:**
  - [ ] Arabic matches.
  - [ ] Mixed words match.
  - [ ] No transliteration.
  - [ ] No translation match.
- **Test plan:** unit (matching), integration (search).
- **Sources:** our design.
- **Baseline:** `[ ]` script handling unstated.
- **Arabic and RTL:** Results mirror.

### MKT-7903 An empty search field

- **Parent / sub-features:** child of MKT-7900, children MKT-7903.1 (empty), MKT-7903.2 (whitespace), MKT-7903.3 (limits)
- **What it does:** Keeps an empty field from being treated as a search for everything.
- **Rules and edge cases:**
  - 1. Submitting an empty field shows the marketplace front page and runs no search.
  - 2. A field holding only spaces is treated as empty.
  - 3. The app never returns every item for an empty search and never states that everything matched.
  - 4. The empty case is not an error and shows no message.
  - 5. A test asserts the front page for an empty field.
  - 6. A test asserts a whitespace field is treated as empty.
  - 7. A test asserts no all items result.
- **Data:** search words.
- **API and events:** none.
- **UI:** the search field.
- **Repo placement:** search.
- **Dependencies:** MKT-7900.
- **Acceptance:**
  - [ ] Empty goes to the front page.
  - [ ] Whitespace is empty.
  - [ ] Never all items.
  - [ ] No error shown.
- **Test plan:** unit (empty), integration (search).
- **Sources:** our design.
- **Baseline:** `[ ]` empty field rule unstated.
- **Arabic and RTL:** Not applicable.

### MKT-7904 What an empty result does not promise

- **Parent / sub-features:** child of MKT-7900, children MKT-7904.1 (no record), MKT-7904.2 (wording), MKT-7904.3 (limits)
- **What it does:** Keeps a failed search from being recorded or reported anywhere.
- **Rules and edge cases:**
  - 1. The app records no search words and keeps no history of searches.
  - 2. The app never reports what a reader searched for to a publisher or to anyone else.
  - 3. No copy says the marketplace will have the item soon or invites the reader to ask for it.
  - 4. The help states that search looks at item names and descriptions, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no search history store exists.
  - 7. A test asserts no request an item path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7900.
- **Acceptance:**
  - [ ] No history.
  - [ ] Nothing reported.
  - [ ] No coming soon wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
