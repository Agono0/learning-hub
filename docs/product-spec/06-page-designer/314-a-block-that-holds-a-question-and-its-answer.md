# 06.314 Page designer: a block that holds a question and its answer

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds terms and their meanings is DSG-28100, a block whose lines the user reveals one at a time is DSG-29800, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31400 A block that holds a question and its answer

- **Parent / sub-features:** child of DSG-28100, children DSG-31400.1 (the pair), DSG-31400.2 (the reader), DSG-31400.3 (limits)
- **What it does:** Holds a question with its answer folded under it, and never hides the question from a reader.
- **Rules and edge cases:**
  - 1. A question and its answer sit in one block with the answer folded, on the rule in DSG-28100.
  - 2. The app never hides the question from a reader, on the rule in DSG-31404.
  - 3. A user who writes a pair sees both parts in the editor, on the rule in DSG-31400.
  - 4. The app never shows an answer without its question, on the rule in DSG-31400.
  - 5. A reader who opens the answer sees it in place, on the rule in DSG-31402.
  - 6. The app never counts a folded answer as a hidden block, on the rule in DSG-31404.
  - 7. A user who removes a question sees its answer go with it, on the rule in DSG-31401.
- **Data:** the block's own question and answer.
- **API and events:** none.
- **UI:** the block editor; states: pair written.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28100.
- **Acceptance:**
  - [ ] Answer folded.
  - [ ] Question always shown.
  - [ ] Both parts in the editor.
  - [ ] No answer alone.
  - [ ] Answer goes with the question.
- **Test plan:** unit (pair path), manual script (write a pair and open the page as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a question with its answer.
- **Arabic and RTL:** The question and the answer each read in their own direction.

### DSG-31401 A question the user reorders

- **Parent / sub-features:** child of DSG-31400, children DSG-31401.1 (the order), DSG-31401.2 (the reader), DSG-31401.3 (limits)
- **What it does:** Moves a question and its answer together when the user reorders them, and never leaves an answer under the wrong question.
- **Rules and edge cases:**
  - 1. A moved question takes its own answer with it, on the rule in DSG-31400.
  - 2. The app never leaves an answer under another question, on the rule in DSG-31404.
  - 3. A user who moves a pair sees both parts move at once, on the rule in DSG-31401.
  - 4. The app never reorders pairs the user did not move, on the rule in DSG-31401.
  - 5. A reader sees the new order on reload, on the rule in DSG-31400.
  - 6. The app never counts a move as a new pair, on the rule in DSG-31404.
  - 7. A user who moves a pair back sees the old order again, on the rule in DSG-31401.
- **Data:** the block's own pairs.
- **API and events:** none.
- **UI:** the block editor; states: pair moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31400.
- **Acceptance:**
  - [ ] Answer moves along.
  - [ ] Nothing left behind.
  - [ ] Other pairs still.
  - [ ] New order for readers.
  - [ ] Move back works.
- **Test plan:** unit (order path), manual script (move a pair among three).
- **Sources:** our design.
- **Baseline:** no rule covers a question the user reorders at commit 37105ab.
- **Arabic and RTL:** Direction follows each part's own text.

### DSG-31402 A reader who opens every answer

- **Parent / sub-features:** child of DSG-31400, children DSG-31402.1 (open all), DSG-31402.2 (the reader), DSG-31402.3 (limits)
- **What it does:** Lets a reader open or close every answer at once, and never changes what the user wrote.
- **Rules and edge cases:**
  - 1. A reader can open every answer in the block at once, on the rule in DSG-31400.
  - 2. The app never changes the user's own text when answers open, on the rule in DSG-31404.
  - 3. A reader who opens all sees every answer in place, on the rule in DSG-31402.
  - 4. The app never opens answers in another block, on the rule in DSG-31402.
  - 5. A reader who closes all sees the questions alone, on the rule in DSG-31400.
  - 6. The app never counts an open answer as a page view, on the rule in DSG-31404.
  - 7. A reader who prints sees every answer open, on the rule in DSG-31402.
- **Data:** the block's own pairs.
- **API and events:** none.
- **UI:** the block for a reader; states: all open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31400.
- **Acceptance:**
  - [ ] All open at once.
  - [ ] Text unchanged.
  - [ ] Other blocks untouched.
  - [ ] All close.
  - [ ] Print shows answers.
- **Test plan:** unit (open-all path), manual script (open all answers and print).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who opens every answer at commit 37105ab.
- **Arabic and RTL:** Direction follows each part's own text.

### DSG-31403 A question with no answer yet

- **Parent / sub-features:** child of DSG-31400, children DSG-31403.1 (no answer), DSG-31403.2 (the reader), DSG-31403.3 (limits)
- **What it does:** Shows a question with a plain note when it has no answer, and never fills the answer in for the user.
- **Rules and edge cases:**
  - 1. A question with no answer shows a plain note instead of a folded answer, on the rule in DSG-31400.
  - 2. The app never writes an answer for the user, on the rule in DSG-31404.
  - 3. A user who sees the note can write the answer later, on the rule in DSG-31403.
  - 4. The app never hides the question for lack of an answer, on the rule in DSG-31403.
  - 5. A reader sees the question and no answer, on the rule in DSG-31400.
  - 6. The app never counts a missing answer as a broken block, on the rule in DSG-31404.
  - 7. A user who writes the answer sees the note go, on the rule in DSG-31403.
- **Data:** the block's own pairs.
- **API and events:** none.
- **UI:** the block editor; states: no answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31400.
- **Acceptance:**
  - [ ] Note shown.
  - [ ] Nothing written for them.
  - [ ] Question still shown.
  - [ ] Answer added later.
  - [ ] Note gone after.
- **Test plan:** unit (missing answer path), manual script (write a question with no answer).
- **Sources:** our design.
- **Baseline:** no rule covers a question with no answer yet at commit 37105ab.
- **Arabic and RTL:** The note reads in the user's own direction.

### DSG-31404 What a question block never changes

- **Parent / sub-features:** child of DSG-31400, children DSG-31404.1 (the limits), DSG-31404.2 (the reader), DSG-31404.3 (limits)
- **What it does:** Keeps a question block a pair of the user's own words, and never a change to the page or to what a reader can do with it.
- **Rules and edge cases:**
  - 1. A question block never changes a reader's own place on the page, on the rule in DSG-31404.
  - 2. A question block never changes another block's own words, on the rule in DSG-31404.
  - 3. A question block never changes what a search finds beyond the question's own words, on the rule in DSG-27900.
  - 4. A question block never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 5. A question block never changes the block's own position on the page, on the rule in DSG-31404.
  - 6. A question block never changes a reader's own printed copy, on the rule in DSG-9500.
  - 7. A question block never changes what the app stores about a reader, on the rule in DSG-31404.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any pair.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31400.
- **Acceptance:**
  - [ ] Reader's place kept.
  - [ ] Other blocks kept.
  - [ ] Search kept.
  - [ ] Style kept.
  - [ ] Position kept.
- **Test plan:** unit (no stored change), manual script (open and close answers and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a question block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
