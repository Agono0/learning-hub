# 07.187 Design marketplace: an item whose name holds a number

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. How results are ordered is MKT-9400 and a search with a typo is MKT-17100. Names are read through `packages/core/src/plugin.ts`.

### MKT-18700 An item whose name holds a number

- **Parent / sub-features:** child of MKT-9400, children MKT-18700.1 (the name), MKT-18700.2 (the reader), MKT-18700.3 (limits)
- **What it does:** Keeps a name's own number searchable as the publisher wrote it.
- **Rules and edge cases:**
  - 1. A name with a number is found by that number as written and the app never needs the reader to spell the number out.
  - 2. The app keeps the name's own digits as the publisher typed them.
  - 3. The app never rewrites a number in a name into words.
  - 4. The app keeps the name's own place in the results, on the rule in MKT-9400.
  - 5. The app never shows a line about a number.
  - 6. The app keeps a name with a number in another script searchable by that script.
  - 7. A reader who searches the number alone finds the item among the results.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the results list; states: name with a number.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-9400, MKT-17100.
- **Acceptance:**
  - [ ] Found by the number.
  - [ ] Digits kept.
  - [ ] Not rewritten into words.
  - [ ] Order kept.
  - [ ] Number alone finds it.
- **Test plan:** unit (name with a number), manual script (search an item's number).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's name at commit 37105ab and no rule covers a name holding a number.
- **Arabic and RTL:** The name keeps its own direction and the user's own digits are used in results.

### MKT-18701 A name whose number is written in another script

- **Parent / sub-features:** child of MKT-18700, children MKT-18701.1 (the script), MKT-18701.2 (the search), MKT-18701.3 (limits)
- **What it does:** Keeps a number written in one script from matching a different number in another.
- **Rules and edge cases:**
  - 1. A name with a number in one script is found by a search in that script and the app never matches the same digits in another script.
  - 2. The app keeps the name's own characters as the publisher typed them.
  - 3. The app never converts a number from one script to another.
  - 4. The app never reorders a name's own words around a number.
  - 5. The app never shows a line about a script.
  - 6. The app keeps a name with two scripts whole in the results.
  - 7. A reader who searches the number in the publisher's own script finds the item.
- **Data:** none.
- **API and events:** none.
- **UI:** the results list; states: another script.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18700, MKT-17102.
- **Acceptance:**
  - [ ] Same script matches.
  - [ ] Other script does not.
  - [ ] Characters kept.
  - [ ] Two script name whole.
  - [ ] Publisher's script works.
- **Test plan:** unit (number in two scripts), manual script (search an Arabic numeral name from an English page).
- **Sources:** research file `research/cldr-arabic-numbers-dates-bidi-04.md` and our design.
- **Baseline:** `[ ]` no rule covers a number in another script at commit 37105ab.
- **Arabic and RTL:** Covered by the rules above; the name never mirrors its number inside a mixed name.

### MKT-18702 A name whose number looks like a version

- **Parent / sub-features:** child of MKT-18700, children MKT-18702.1 (the version), MKT-18702.2 (the name), MKT-18702.3 (limits)
- **What it does:** Keeps a name's number from being read as the item's own version.
- **Rules and edge cases:**
  - 1. A name with a number that looks like a version shows its own name and the app never shows that number as the item's version, on the rule in MKT-7400.
  - 2. The app keeps the item's own version apart from its name.
  - 3. The app never changes a name to match a version.
  - 4. The app never shows a line about a version in the name.
  - 5. The app keeps the item's own last update date apart from its name.
  - 6. The app never hides a name for looking like a version.
  - 7. A reader who searches the version number finds the item by its own version, on the rule in MKT-6400.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: number in the name.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18700, MKT-7400, MKT-6400.
- **Acceptance:**
  - [ ] Name shown as written.
  - [ ] Version kept apart.
  - [ ] No name changed.
  - [ ] No line shown.
  - [ ] Version search works.
- **Test plan:** unit (version in a name), manual script (open an item named with a version number).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a name holding a version number at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18703 A name whose number the reader types as a word

- **Parent / sub-features:** child of MKT-18700, children MKT-18703.1 (the word), MKT-18703.2 (the results), MKT-18703.3 (limits)
- **What it does:** Keeps a number typed as a word from finding an item by a near match alone.
- **Rules and edge cases:**
  - 1. A number typed as a word finds nothing for a name that holds only the digits and the app never guesses the number.
  - 2. The app keeps the reader's own words in the field, on the rule in MKT-17100.
  - 3. The app shows nothing found in one short line, on the rule in MKT-17103.
  - 4. The app never converts a word into a number to search.
  - 5. The app never shows a line about a number.
  - 6. The app keeps the item's own name in the results where the word matches the name's own letters.
  - 7. A reader who types the digits after a word search finds the item.
- **Data:** none.
- **API and events:** none.
- **UI:** the search field; states: word typed, digits typed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18700, MKT-17100, MKT-17103.
- **Acceptance:**
  - [ ] No guess made.
  - [ ] Words kept.
  - [ ] Short empty line.
  - [ ] No conversion.
  - [ ] Digits find the item.
- **Test plan:** unit (word for a number), manual script (type a number as a word and search).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a number typed as a word at commit 37105ab.
- **Arabic and RTL:** The field follows the reader's own direction.

### MKT-18704 What a number in a name never does

- **Parent / sub-features:** child of MKT-18700, children MKT-18704.1 (no rewrite), MKT-18704.2 (no report), MKT-18704.3 (limits)
- **What it does:** Keeps a name's number from being rewritten, ranked up or used to judge a reader.
- **Rules and edge cases:**
  - 1. A number in a name is never rewritten, rounded or padded by the app.
  - 2. The app never ranks an item higher for holding a number in its name, on the rule in MKT-9400.
  - 3. The app never reports what numbers readers search for.
  - 4. The app never shows a name's number in a different script to a reader.
  - 5. The app never treats a name with a number as a different item.
  - 6. The app never strips a number from a name for a search.
  - 7. The help states in one sentence that a name is shown as its publisher typed it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18700, MKT-9400.
- **Acceptance:**
  - [ ] Number kept as typed.
  - [ ] No ranking change.
  - [ ] Nothing reported.
  - [ ] Same script shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (search a numbered name and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a number in a name may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
