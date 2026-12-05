# 06.174 Page designer: a word the page marks as misspelled

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Text editing is DSG-3400 and a page in another language is DSG-11200. Text is stored through `packages/db/src/repos/canvas.ts`.

### DSG-17400 A word the page marks as misspelled

- **Parent / sub-features:** child of DSG-3400, children DSG-17400.1 (the mark), DSG-17400.2 (the word), DSG-17400.3 (limits)
- **What it does:** Marks a word the app does not know without changing it or saving the mark.
- **Rules and edge cases:**
  - 1. A marked word keeps its own letters and the app never changes it on its own.
  - 2. The app never saves a mark with the page and the app never shows it to a reader, on the rule in DSG-2900.
  - 3. The app never marks a word in a block the user is not editing.
  - 4. The app marks a word in the page's own language and the app never marks a word for another language's spelling, on the rule in DSG-11200.
  - 5. The app never marks a name, an address or a code the user typed in capitals, on the rule in DSG-14400.
  - 6. The app never shows a line about a mark.
  - 7. The app keeps the mark under the word when the text around it changes and the app never moves it to another word.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the text block; states: unmarked, marked.
- **Repo placement:** web page body (path unknown at 37105ab), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-3400, DSG-11200, DSG-14400.
- **Acceptance:**
  - [ ] Word unchanged.
  - [ ] Mark not saved.
  - [ ] Only the edited block.
  - [ ] Page language used.
  - [ ] Mark follows its word.
- **Test plan:** unit (mark a word), manual script (type an unknown word and save the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block text at commit 37105ab and no rule covers a spelling mark.
- **Arabic and RTL:** A mark sits under its own word in a right to left line and the app never moves it to the word on the left.

### DSG-17401 A word the user adds to the page's own list

- **Parent / sub-features:** child of DSG-17400, children DSG-17401.1 (the list), DSG-17401.2 (the page), DSG-17401.3 (limits)
- **What it does:** Lets the user stop the app marking a word they use, and keeps that list with the page.
- **Rules and edge cases:**
  - 1. A word the user adds to the page's list stops being marked and the app never marks it again in that page.
  - 2. The app keeps the list with the page and the app never applies it to another page, on the rule in DSG-5200.
  - 3. The app never adds a word to the list on its own.
  - 4. The app keeps the list through a save and the app never drops it on a reload.
  - 5. The app never shows the list to a reader.
  - 6. The app never counts how many words a page's list holds.
  - 7. The app never shows a line after a word is added.
- **Data:** pages.words per page, migration 040.
- **API and events:** PATCH `/api/pages/:id` with `words`.
- **UI:** the text block's own menu; states: marked, added to the list.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17400, DSG-5200.
- **Acceptance:**
  - [ ] Word not marked again.
  - [ ] List kept with the page.
  - [ ] Nothing added on its own.
  - [ ] List survives a reload.
  - [ ] No line shown.
- **Test plan:** unit (page word list), manual script (add a word and reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no page word list exists at commit 37105ab.
- **Arabic and RTL:** A word in another script is kept as typed and the app never normalises its letters.

### DSG-17402 A page in a language the app has no spelling for

- **Parent / sub-features:** child of DSG-17400, children DSG-17402.1 (the language), DSG-17402.2 (the text), DSG-17402.3 (limits)
- **What it does:** Keeps the page from marking every word when the app has no spelling for its language.
- **Rules and edge cases:**
  - 1. A page in a language the app has no spelling for shows no marks and the app never marks every word.
  - 2. The app never marks a word in a script it does not know.
  - 3. The app keeps the text as the user typed it and the app never changes a letter.
  - 4. The app never shows a line about a language without spelling.
  - 5. The app never switches the page's language to one it knows, on the rule in DSG-1700.
  - 6. The app never marks a word in a page whose language the user has not set.
  - 7. The app keeps the user's own list of words for the page, on the rule in DSG-17401.
- **Data:** pages.language.
- **API and events:** none.
- **UI:** the text block; states: marks shown, no marks.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17400, DSG-1700, DSG-11200.
- **Acceptance:**
  - [ ] No marks.
  - [ ] Text unchanged.
  - [ ] Language not switched.
  - [ ] No line shown.
  - [ ] Word list kept.
- **Test plan:** unit (unknown language), manual script (set a page to a language with no spelling and type).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a language without spelling at commit 37105ab.
- **Arabic and RTL:** A page in a right to left language with no spelling keeps its direction and no marks.

### DSG-17403 A mark on a word in a table

- **Parent / sub-features:** child of DSG-17400, children DSG-17403.1 (the cell), DSG-17403.2 (the table), DSG-17403.3 (limits)
- **What it does:** Keeps a table's cells readable when a word in one is marked.
- **Rules and edge cases:**
  - 1. A marked word in a table cell keeps the cell's own width and the app never widens the column for a mark.
  - 2. The app never marks a number in a cell as a misspelling.
  - 3. The app keeps the table's own rows and columns and the app never reflows them for a mark.
  - 4. The app never marks a word in a cell the user is not editing.
  - 5. The app never shows the mark in a printed table, on the rule in DSG-9500.
  - 6. The app never shows a line about a mark in a table.
  - 7. The app keeps the mark under its word when the column is resized.
- **Data:** none.
- **API and events:** none.
- **UI:** the table block; states: marked cell, unmarked.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, table block (path unknown).
- **Dependencies:** DSG-17400, DSG-13600, DSG-9500.
- **Acceptance:**
  - [ ] Column width kept.
  - [ ] Numbers not marked.
  - [ ] Table not reflowed.
  - [ ] Not printed.
  - [ ] Mark follows its word.
- **Test plan:** unit (mark in a table), manual script (type a wrong word in a table cell).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a mark in a table at commit 37105ab.
- **Arabic and RTL:** The mark stays under its word when the table's direction is right to left.

### DSG-17404 What a spelling mark never does

- **Parent / sub-features:** child of DSG-17400, children DSG-17404.1 (no change), DSG-17404.2 (no report), DSG-17404.3 (limits)
- **What it does:** Keeps a mark from editing text, correcting a word or reporting what the user typed.
- **Rules and edge cases:**
  - 1. A mark never changes a word and the app never corrects it without the user's choice.
  - 2. The app never shows a correction the user did not ask for and never replaces a word on a save.
  - 3. The app never sends the page's text to a spelling service, on the rule in DSG-3800.
  - 4. The app never reports marked words and never counts them.
  - 5. The app never tells a reader or another editor which words were marked.
  - 6. The app never shows a line suggesting a change to the page's text.
  - 7. The help states in one sentence that a mark is only a hint while the user types.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17400, DSG-3800.
- **Acceptance:**
  - [ ] No word changed.
  - [ ] No correction applied.
  - [ ] Nothing sent out.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (type a wrong word and save the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a mark may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
