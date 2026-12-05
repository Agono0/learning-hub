# 06.351 Page designer: a block the user makes a quote with a name

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A question and answer block is DSG-31400, formatting inside a text block is DSG-31700, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35100 A block the user makes a quote with a name

- **Parent / sub-features:** child of DSG-31700, children DSG-35100.1 (the quote), DSG-35100.2 (the user), DSG-35100.3 (limits)
- **What it does:** Marks words as someone's own quote with their name beside it, and never makes up a name the user did not give.
- **Rules and edge cases:**
  - 1. A user marks words as a quote with a name beside them, on the rule in DSG-31700.
  - 2. The app never makes up a name the user did not give, on the rule in DSG-35104.
  - 3. A user who sets it sees where the name will sit, on the rule in DSG-35100.
  - 4. The app never changes the quoted words, on the rule in DSG-35100.
  - 5. A reader who reads it sees the words and the name apart, on the rule in DSG-35102.
  - 6. The app never counts a quote as the page's own words, on the rule in DSG-35104.
  - 7. A user who takes the name off sees the words as a plain quote, on the rule in DSG-35101.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: quote with a name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Quote marked.
  - [ ] No invented name.
  - [ ] Name placement shown.
  - [ ] Words kept.
  - [ ] Name removable.
- **Test plan:** unit (quote path), manual script (make a quote and read it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a quote with a name.
- **Arabic and RTL:** The quote sits at the reader's own starting edge, and the name follows the reading direction.

### DSG-35101 A quote in another language

- **Parent / sub-features:** child of DSG-35100, children DSG-35101.1 (the language), DSG-35101.2 (the user), DSG-35101.3 (limits)
- **What it does:** Keeps a quote in its own language and direction inside a page written the other way, and never turns it round to match the page.
- **Rules and edge cases:**
  - 1. A quote in another language keeps its own direction, on the rule in DSG-31700.
  - 2. The app never turns a quote round to match the page, on the rule in DSG-35104.
  - 3. A user who pastes it sees the quote's own direction in plain words, on the rule in DSG-35101.
  - 4. The app never changes the quoted words for the page's own language, on the rule in DSG-35101.
  - 5. A reader who reads it sees the quote the right way round, on the rule in DSG-35100.
  - 6. The app never counts the quote as a page wide change, on the rule in DSG-35104.
  - 7. A user who adds a translation sees both kept apart, on the rule in DSG-35101.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: quote in another language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35100.
- **Acceptance:**
  - [ ] Direction kept.
  - [ ] Nothing turned round.
  - [ ] Direction stated.
  - [ ] Words kept.
  - [ ] Translation kept apart.
- **Test plan:** unit (language path), manual script (put an Arabic quote in an English page).
- **Sources:** our design.
- **Baseline:** no rule covers a quote in another language at commit 37105ab.
- **Arabic and RTL:** The quote keeps its own direction and its name follows the quote's.

### DSG-35102 A quote the user shortens

- **Parent / sub-features:** child of DSG-35100, children DSG-35102.1 (the cut), DSG-35102.2 (the user), DSG-35102.3 (limits)
- **What it does:** Cuts words out of a quote and marks where they went, and never joins two stretches as if they sat together.
- **Rules and edge cases:**
  - 1. A user cuts words out of a quote and the cut is marked, on the rule in DSG-31700.
  - 2. The app never joins two stretches as if they sat together, on the rule in DSG-35104.
  - 3. A user who cuts sees the mark in plain words, on the rule in DSG-35102.
  - 4. The app never changes the words that stay, on the rule in DSG-35102.
  - 5. A reader who reads it sees where words were left out, on the rule in DSG-35100.
  - 6. The app never counts the mark as the user's own words, on the rule in DSG-35104.
  - 7. A user who puts the words back sees the mark gone, on the rule in DSG-35102.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: quote shortened.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35100.
- **Acceptance:**
  - [ ] Cut marked.
  - [ ] No false join.
  - [ ] Mark stated.
  - [ ] Kept words unchanged.
  - [ ] Putting back works.
- **Test plan:** unit (cut path), manual script (shorten a quote and read it).
- **Sources:** our design.
- **Baseline:** no rule covers a quote the user shortens at commit 37105ab.
- **Arabic and RTL:** The mark follows the quote's own direction.

### DSG-35103 A quote whose speaker the user leaves out

- **Parent / sub-features:** child of DSG-35100, children DSG-35103.1 (no name), DSG-35103.2 (the user), DSG-35103.3 (limits)
- **What it does:** Lets a user keep a quote with no name and never fills one in from the page's own text.
- **Rules and edge cases:**
  - 1. A quote with no name shows without one, on the rule in DSG-31700.
  - 2. The app never fills a name in from the page's own text, on the rule in DSG-35104.
  - 3. A user who leaves it out sees one plain line that the quote stands alone, on the rule in DSG-35103.
  - 4. The app never changes the quoted words for a missing name, on the rule in DSG-35103.
  - 5. A reader who reads it sees the words without a name, on the rule in DSG-35100.
  - 6. The app never counts a nameless quote as an error, on the rule in DSG-35104.
  - 7. A user who adds a name later sees it sit beside the quote, on the rule in DSG-35103.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: quote with no name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35100.
- **Acceptance:**
  - [ ] No name shown.
  - [ ] Nothing filled in.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Name added later.
- **Test plan:** unit (nameless path), manual script (make a quote with no name).
- **Sources:** our design.
- **Baseline:** no rule covers a quote with no name at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35104 What a quote never changes

- **Parent / sub-features:** child of DSG-35100, children DSG-35104.1 (the limits), DSG-35104.2 (the user), DSG-35104.3 (limits)
- **What it does:** Keeps a quote a stretch of someone's own words, and never a change to the page's own text, its styling or another block.
- **Rules and edge cases:**
  - 1. A quote never changes the page's own text around it, on the rule in DSG-35104.
  - 2. A quote never changes the block's own kind, on the rule in DSG-28600.
  - 3. A quote never changes the page's own tokens, on the rule in DSG-28200.
  - 4. A quote never changes another block's own text, on the rule in DSG-35104.
  - 5. A quote never changes what a reader's own search finds, on the rule in DSG-35104.
  - 6. A quote never changes the page's own order, on the rule in DSG-35104.
  - 7. A quote never changes the source the user took it from, on the rule in DSG-35104.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any quote.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35100.
- **Acceptance:**
  - [ ] Surrounding text kept.
  - [ ] Kind kept.
  - [ ] Tokens kept.
  - [ ] Other blocks kept.
  - [ ] Source untouched.
- **Test plan:** unit (no stored change), manual script (add a quote and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a quote never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
