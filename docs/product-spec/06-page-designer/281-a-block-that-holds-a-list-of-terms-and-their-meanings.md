# 06.281 Page designer: a block that holds a list of terms and their meanings

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a list of steps is DSG-15100, formatting inside a text block is DSG-8700, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-28100 A block that holds a list of terms and their meanings

- **Parent / sub-features:** child of DSG-15100, children DSG-28100.1 (the list), DSG-28100.2 (the user), DSG-28100.3 (limits)
- **What it does:** Holds a term and its meaning as one pair in a block, and never mixes one pair's own words into another.
- **Rules and edge cases:**
  - 1. A term and its meaning sit together as one pair, on the rule in DSG-15100.
  - 2. The app never moves a meaning under another term, on the rule in DSG-28104.
  - 3. A user who adds a term sees the pair in the block in the order they typed them, on the rule in DSG-28100.
  - 4. The app never numbers the pairs on its own, on the rule in DSG-28104.
  - 5. A user who reads a page with several pairs sees each meaning beside its own term, on the rule in DSG-28100.
  - 6. The app never counts a pair as two blocks, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who moves a pair to the top of the block sees the rest keep their order, on the rule in DSG-28100.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: pairs.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-15100.
- **Acceptance:**
  - [ ] Pairs stay together.
  - [ ] Nothing moved.
  - [ ] Order as typed.
  - [ ] No numbering.
  - [ ] One block.
- **Test plan:** unit (pair path), manual script (add three terms with meanings to one block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a list of terms and meanings.
- **Arabic and RTL:** A term in one direction and a meaning in the other each read in their own, and the pair stays together on the page.

### DSG-28101 A term with two meanings

- **Parent / sub-features:** child of DSG-28100, children DSG-28101.1 (the two meanings), DSG-28101.2 (the user), DSG-28101.3 (limits)
- **What it does:** Keeps two meanings under one term in the order the user wrote them, and never merges them into one line.
- **Rules and edge cases:**
  - 1. A term with two meanings keeps both under it, on the rule in DSG-28100.
  - 2. The app never merges two meanings into one line, on the rule in DSG-28104.
  - 3. A user who writes a second meaning sees it under the first, on the rule in DSG-28101.
  - 4. The app never reorders two meanings, on the rule in DSG-28101.
  - 5. A user who deletes the first meaning keeps the second under the term, on the rule in DSG-28100.
  - 6. The app never counts the two meanings as two terms, on the rule in DSG-28101.
  - 7. A user who moves the term to another block takes both meanings, on the rule in DSG-28100.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: two meanings.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-28100.
- **Acceptance:**
  - [ ] Both meanings kept.
  - [ ] Nothing merged.
  - [ ] Order kept.
  - [ ] One term.
  - [ ] Both move together.
- **Test plan:** unit (two meaning path), manual script (write a term with two meanings and delete the first).
- **Sources:** our design.
- **Baseline:** no rule covers a term with two meanings at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28102 A list of terms that a reader searches

- **Parent / sub-features:** child of DSG-28100, children DSG-28102.1 (the search), DSG-28102.2 (the user), DSG-28102.3 (limits)
- **What it does:** Finds a pair by its term or its meaning, and never returns the meaning alone without its term.
- **Rules and edge cases:**
  - 1. A search for a term finds its pair, on the rule in DSG-3300.
  - 2. The app never shows a meaning in results without its term, on the rule in DSG-28104.
  - 3. A user who searches for a word in a meaning sees the term beside it, on the rule in DSG-28102.
  - 4. The app never counts one pair twice when both its words match, on the rule in DSG-28102.
  - 5. A user who searches for a term that appears twice sees both pairs, on the rule in DSG-28100.
  - 6. The app never searches a pair whose block is kept out of search, on the rule in DSG-27900.
  - 7. A user who opens a result lands on the pair in its block, on the rule in DSG-28102.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the search results; states: term found.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-28100.
- **Acceptance:**
  - [ ] Term finds the pair.
  - [ ] Meaning shown with its term.
  - [ ] One result per pair.
  - [ ] Both pairs found.
  - [ ] Lands on the pair.
- **Test plan:** unit (search path), manual script (search for a word that sits in a meaning).
- **Sources:** our design.
- **Baseline:** no rule covers a list of terms that a reader searches at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28103 A pair a guest reads

- **Parent / sub-features:** child of DSG-28100, children DSG-28103.1 (the guest), DSG-28103.2 (the user), DSG-28103.3 (limits)
- **What it does:** Shows a guest each pair as the user wrote it, and never hides a meaning the user left in the block.
- **Rules and edge cases:**
  - 1. A guest reads every pair in the block, on the rule in DSG-28100.
  - 2. The app never hides a meaning from a guest, on the rule in DSG-28104.
  - 3. A guest who reads a page with a long list sees each term with its own meaning, on the rule in DSG-28103.
  - 4. The app never shows a guest the block's own editing handles, on the rule in DSG-28103.
  - 5. A user who adds a pair after sharing sees the guest get it, on the rule in DSG-28100.
  - 6. The app never changes a pair's own order for a guest, on the rule in DSG-28103.
  - 7. A guest who prints the page sees each pair together, on the rule in DSG-4500.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the guest view; states: pairs.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-28100.
- **Acceptance:**
  - [ ] Every pair shown.
  - [ ] Nothing hidden.
  - [ ] No editing handles.
  - [ ] Order kept.
  - [ ] Print keeps pairs.
- **Test plan:** unit (guest path), manual script (share a page with a term list and read it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a pair a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28104 What a list of terms never changes

- **Parent / sub-features:** child of DSG-28100, children DSG-28104.1 (the limits), DSG-28104.2 (the user), DSG-28104.3 (limits)
- **What it does:** Keeps a pair a way of writing two things together, and never a change to the block's own kind, the page's layout, or another block.
- **Rules and edge cases:**
  - 1. A pair never changes the block's own kind or its settings, on the rule in DSG-8700.
  - 2. A pair never changes the page's own layout or the block's place, on the rule in `packages/db/src/repos/canvas.ts`.
  - 3. A pair never changes another block's own text, on the rule in DSG-28100.
  - 4. A pair never changes the page's own outline, on the rule in DSG-14500.
  - 5. A pair never changes what a search finds beyond the pair's own words, on the rule in DSG-28102.
  - 6. A pair never changes the page's own history beyond one entry, on the rule in DSG-28104.
  - 7. A pair never changes the block's own direction, on the rule in DSG-28100.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any pair.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-28100.
- **Acceptance:**
  - [ ] Kind kept.
  - [ ] Layout kept.
  - [ ] Other blocks kept.
  - [ ] Outline kept.
  - [ ] Direction kept.
- **Test plan:** unit (no stored change beyond the text), manual script (write a term list and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a list of terms never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
