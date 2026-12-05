# 07.220 Design marketplace: an item whose publisher writes a longer description

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A description says what the item does in MKT-5000, an item a publisher lists with no description is MKT-14600, and a listing's record is described in `packages/core/src/plugin.ts`.

### MKT-22000 An item whose publisher writes a longer description

- **Parent / sub-features:** child of MKT-5000, children MKT-22000.1 (the description), MKT-22000.2 (the reader), MKT-22000.3 (limits)
- **What it does:** Lets a publisher write as much as the item needs, and never makes a reader read all of it to find the price or the install control.
- **Rules and edge cases:**
  - 1. A long description sits under the listing's own first lines and the app never puts the install control below it, on the rule in MKT-5000.
  - 2. The app never cuts the publisher's own words.
  - 3. A reader who wants the rest opens it and the app never loads the whole description first, on the rule in MKT-22001.
  - 4. The app never shows a long description in a search result, on the rule in MKT-22003.
  - 5. The app never counts a description's own length as a sign the item is good.
  - 6. The app never shows the description in a link's own preview beyond its first lines.
  - 7. A description the publisher shortens later shows the shorter one, on the rule in MKT-22004.
- **Data:** the listing's own description.
- **API and events:** none.
- **UI:** the listing; states: short, long.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-5000.
- **Acceptance:**
  - [ ] Install control stays near the top.
  - [ ] Words kept.
  - [ ] Rest opens on press.
  - [ ] Not in results.
  - [ ] No length claim.
- **Test plan:** unit (long description), manual script (open a listing with a description of two thousand words).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's description at commit 37105ab and no rule covers a long one.
- **Arabic and RTL:** The description follows the page's own direction.

### MKT-22001 A description longer than the listing

- **Parent / sub-features:** child of MKT-22000, children MKT-22001.1 (the length), MKT-22001.2 (the reader), MKT-22001.3 (limits)
- **What it does:** Keeps a description that runs past the listing's own height from pushing everything else off the page, and never hides the end of it.
- **Rules and edge cases:**
  - 1. A description longer than the listing opens closed after its first lines and the app never shows it all at once, on the rule in DSG-21104.
  - 2. The app never cuts the description without a sign that there is more.
  - 3. A reader who opens it reads every word the publisher wrote.
  - 4. The app never loads the rest before the reader asks.
  - 5. The app never moves the reader's own place on the listing when the description opens.
  - 6. A description that holds a list or a table keeps its own shape when it opens, on the rule in MKT-5000.
  - 7. The app never counts the description's own length in a search result, on the rule in MKT-22003.
- **Data:** the listing's own description.
- **API and events:** none.
- **UI:** the listing; states: closed, open.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22000.
- **Acceptance:**
  - [ ] Opens closed.
  - [ ] Sign of more.
  - [ ] Every word shown.
  - [ ] Nothing loaded early.
  - [ ] Place kept.
- **Test plan:** unit (closed description), manual script (open a very long description and read to its end).
- **Sources:** our design.
- **Baseline:** no rule covers a description longer than the listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22002 A description the reader reads in parts

- **Parent / sub-features:** child of MKT-22000, children MKT-22002.1 (the reader), MKT-22002.2 (the words), MKT-22002.3 (limits)
- **What it does:** Keeps a reader's own place in a long description when they leave the listing and come back, and never makes them start again.
- **Rules and edge cases:**
  - 1. A reader who leaves a listing and comes back finds their own place in the description, on the rule in MKT-21900.
  - 2. The app never marks the description as read to the publisher, on the rule in MKT-21904.
  - 3. A reader who searches inside the description finds a word in it, on the rule in MKT-22001.
  - 4. The app never keeps the reader's own place for a listing they did not open before.
  - 5. A description the publisher changes while the reader is away opens where they left off and the app never moves them to the top.
  - 6. The app never counts a part the reader read as a reading of the whole listing.
  - 7. A reader who copies a part of the description copies the words as shown.
- **Data:** the reader's own place in the description.
- **API and events:** none.
- **UI:** the listing; states: place kept.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22000.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Nothing told.
  - [ ] Search works.
  - [ ] Nothing for a new reader.
  - [ ] Copy clean.
- **Test plan:** unit (place stored), manual script (read halfway, leave, come back).
- **Sources:** our design.
- **Baseline:** no rule covers a reader's place in a long description at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22003 A long description in a search result

- **Parent / sub-features:** child of MKT-22000, children MKT-22003.1 (the result), MKT-22003.2 (the reader), MKT-22003.3 (limits)
- **What it does:** Shows a short part of a long description in a search result, and never the whole of it.
- **Rules and edge cases:**
  - 1. A search result shows the description's own first words and the app never shows the whole of it, on the rule in MKT-19900.
  - 2. The app never cuts the first words in the middle of a word.
  - 3. The app never shows a part of the description that does not mention what the reader searched for.
  - 4. A reader who opens the result finds the whole description, on the rule in MKT-22001.
  - 5. The app never counts the description's own length in the result.
  - 6. The app never shows the description's own list or table in a result, on the rule in MKT-22001.
  - 7. The app never shows a description in a result for an item it does not belong to.
- **Data:** the listing's own description.
- **API and events:** none.
- **UI:** search results; states: short part.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22000.
- **Acceptance:**
  - [ ] First words only.
  - [ ] No cut word.
  - [ ] Relevant part.
  - [ ] Whole on the listing.
  - [ ] No length shown.
- **Test plan:** unit (result text), manual script (search for a word from deep in a long description).
- **Sources:** our design.
- **Baseline:** no rule covers a long description in a search result at commit 37105ab.
- **Arabic and RTL:** The result follows the reader's direction.

### MKT-22004 What a long description never changes

- **Parent / sub-features:** child of MKT-22000, children MKT-22004.1 (the limits), MKT-22004.2 (the reader), MKT-22004.3 (limits)
- **What it does:** Keeps a description words about an item, and never a change to what the item is or what it costs.
- **Rules and edge cases:**
  - 1. A long description never changes an item's own version, on the rule in MKT-11000.
  - 2. A long description never changes an item's own price, on the rule in MKT-6000.
  - 3. A long description never changes an item's own licence line, on the rule in MKT-9100.
  - 4. A long description never changes an item's own category, on the rule in MKT-18400.
  - 5. A long description never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 6. A long description never reaches a reader who has not opened the listing, on the rule in MKT-22000.
  - 7. A long description never survives a withdrawal as a separate page, on the rule in MKT-9900.
- **Data:** the listing's own description.
- **API and events:** none.
- **UI:** the listing; states: any description.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22000.
- **Acceptance:**
  - [ ] Version untouched.
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Category untouched.
  - [ ] Nothing reaches other readers.
- **Test plan:** unit (description has no other effect), manual script (write a long description and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a long description never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
