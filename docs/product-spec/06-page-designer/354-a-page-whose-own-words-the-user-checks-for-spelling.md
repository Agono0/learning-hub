# 06.354 Page designer: a page whose own words the user checks for spelling

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Formatting inside a text block is DSG-31700, replacing words everywhere is DSG-33000, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35400 A page whose own words the user checks for spelling

- **Parent / sub-features:** child of DSG-31700, children DSG-35400.1 (the check), DSG-35400.2 (the user), DSG-35400.3 (limits)
- **What it does:** Points out words it thinks are misspelled, and never changes one without the user's say.
- **Rules and edge cases:**
  - 1. A check points out words it thinks are misspelled, on the rule in DSG-31700.
  - 2. The app never changes a word without the user's say, on the rule in DSG-35404.
  - 3. A user who checks sees each word with its block named, on the rule in DSG-35400.
  - 4. The app never changes the page's own words for the check, on the rule in DSG-35400.
  - 5. A user who accepts one sees it changed in place, on the rule in DSG-35402.
  - 6. The app never counts a check as an edit, on the rule in DSG-35404.
  - 7. A user who leaves one alone sees it marked but kept, on the rule in DSG-35401.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: words pointed out.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Words listed.
  - [ ] Nothing changed alone.
  - [ ] Blocks named.
  - [ ] Text kept.
  - [ ] Accept works.
- **Test plan:** unit (check path), manual script (check a page with two misspellings).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers checking a page's spelling.
- **Arabic and RTL:** The check follows each block's own language and direction.

### DSG-35401 A name the check does not know

- **Parent / sub-features:** child of DSG-35400, children DSG-35401.1 (the name), DSG-35401.2 (the user), DSG-35401.3 (limits)
- **What it does:** Lets a user keep a name the check does not know, and never points it out again after that.
- **Rules and edge cases:**
  - 1. A user keeps a name the check flags, on the rule in DSG-31700.
  - 2. The app never flags that name again after the user keeps it, on the rule in DSG-35404.
  - 3. A user who keeps it sees one plain line that it is kept for this page, on the rule in DSG-35401.
  - 4. The app never changes the name's own letters, on the rule in DSG-35401.
  - 5. A user who checks again sees the name left alone, on the rule in DSG-35400.
  - 6. The app never counts a kept name as a fixed word, on the rule in DSG-35404.
  - 7. A user who unkeeps it sees it flagged again, on the rule in DSG-35401.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the check; states: name kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35400.
- **Acceptance:**
  - [ ] Name kept.
  - [ ] Nothing flagged again.
  - [ ] Line shown.
  - [ ] Letters kept.
  - [ ] Unkeep works.
- **Test plan:** unit (name path), manual script (keep a name and check again).
- **Sources:** our design.
- **Baseline:** no rule covers a name the check does not know at commit 37105ab.
- **Arabic and RTL:** The name keeps its own letters and direction.

### DSG-35402 A word the user accepts in many blocks

- **Parent / sub-features:** child of DSG-35400, children DSG-35402.1 (the many), DSG-35402.2 (the user), DSG-35402.3 (limits)
- **What it does:** Changes one word everywhere the user says, and never changes a block they left out.
- **Rules and edge cases:**
  - 1. A user changes a word in every block at once, on the rule in DSG-33000.
  - 2. The app never changes a block the user left out, on the rule in DSG-35404.
  - 3. A user who accepts everywhere sees how many blocks changed, on the rule in DSG-35402.
  - 4. The app never changes the surrounding words, on the rule in DSG-35402.
  - 5. A user who looks at one block sees the new word, on the rule in DSG-35400.
  - 6. The app never counts the change as a page wide rewrite, on the rule in DSG-35404.
  - 7. A user who undoes it sees every block back in one step, on the rule in DSG-35402.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the check; states: changed everywhere.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35400.
- **Acceptance:**
  - [ ] Every named block changed.
  - [ ] Left out blocks kept.
  - [ ] Count shown.
  - [ ] Surrounding words kept.
  - [ ] One step undo.
- **Test plan:** unit (everywhere path), manual script (accept a word in all blocks).
- **Sources:** our design.
- **Baseline:** no rule covers accepting a word in many blocks at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-35403 A check on a page in two languages

- **Parent / sub-features:** child of DSG-35400, children DSG-35403.1 (the two languages), DSG-35403.2 (the user), DSG-35403.3 (limits)
- **What it does:** Checks each block in its own language, and never flags a word because it does not fit the page's other language.
- **Rules and edge cases:**
  - 1. A check reads each block in its own language, on the rule in DSG-31700.
  - 2. The app never flags a word for not fitting the other language, on the rule in DSG-35404.
  - 3. A user who checks sees which language each block was read in, on the rule in DSG-35403.
  - 4. The app never changes a block's own language for the check, on the rule in DSG-35403.
  - 5. A user who looks at a block sees its words as they were, on the rule in DSG-35400.
  - 6. The app never counts a mixed page as a check failure, on the rule in DSG-35404.
  - 7. A user who checks one language only sees the other left alone, on the rule in DSG-35403.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the check; states: two languages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35400.
- **Acceptance:**
  - [ ] Each block read in its language.
  - [ ] No cross language flags.
  - [ ] Languages shown.
  - [ ] Words kept.
  - [ ] One language only works.
- **Test plan:** unit (two languages path), manual script (check a page in Arabic and English).
- **Sources:** our design.
- **Baseline:** no rule covers a check on a page in two languages at commit 37105ab.
- **Arabic and RTL:** Each block's words follow their own direction.

### DSG-35404 What a check never changes

- **Parent / sub-features:** child of DSG-35400, children DSG-35404.1 (the limits), DSG-35404.2 (the user), DSG-35404.3 (limits)
- **What it does:** Keeps a check a list of words to look at, and never a change to the page's own styling, its order or another page.
- **Rules and edge cases:**
  - 1. A check never changes the page's own styling, on the rule in DSG-35404.
  - 2. A check never changes the page's own order, on the rule in DSG-35404.
  - 3. A check never changes a block's own kind, on the rule in DSG-28600.
  - 4. A check never changes another page's own words, on the rule in DSG-35404.
  - 5. A check never changes what a reader's own search finds, on the rule in DSG-35404.
  - 6. A check never changes the page's own tokens, on the rule in DSG-28200.
  - 7. A check never changes a word the user did not accept, on the rule in DSG-35404.
- **Data:** none.
- **API and events:** none.
- **UI:** the check; states: any check.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35400.
- **Acceptance:**
  - [ ] Styling kept.
  - [ ] Order kept.
  - [ ] Kinds kept.
  - [ ] Other pages kept.
  - [ ] Unaccepted words kept.
- **Test plan:** unit (no stored change), manual script (check a page and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a check never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
