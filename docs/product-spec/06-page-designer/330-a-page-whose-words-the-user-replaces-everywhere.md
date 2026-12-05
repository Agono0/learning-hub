# 06.330 Page designer: a page whose own words the user replaces everywhere

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Finding words in a page is DSG-16700, a page that keeps its own text readable is DSG-9300, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33000 A page whose own words the user replaces everywhere

- **Parent / sub-features:** child of DSG-16700, children DSG-33000.1 (the replace), DSG-33000.2 (the reader), DSG-33000.3 (limits)
- **What it does:** Replaces one set of words with another across the page's own blocks, and never changes a block the user left out.
- **Rules and edge cases:**
  - 1. A user replaces words across the page's own blocks, on the rule in DSG-16700.
  - 2. The app never changes a block the user left out, on the rule in DSG-33004.
  - 3. A user who replaces sees how many blocks changed before they confirm, on the rule in DSG-33000.
  - 4. The app never replaces words inside a block the user hid from readers, on the rule in DSG-33000.
  - 5. A reader sees the new words wherever the old ones were, on the rule in DSG-33002.
  - 6. The app never counts a replace as a new block, on the rule in DSG-33004.
  - 7. A user who replaces again sees the count go down, on the rule in DSG-33001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: replace preview.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-16700.
- **Acceptance:**
  - [ ] Replaces across blocks.
  - [ ] Left-out blocks kept.
  - [ ] Count shown.
  - [ ] Hidden blocks left alone.
  - [ ] Second replace counts.
- **Test plan:** unit (replace path), manual script (replace a word used in three blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers replacing words across a page.
- **Arabic and RTL:** The words keep the direction of each block.

### DSG-33001 A replace that would hit a word inside another

- **Parent / sub-features:** child of DSG-33000, children DSG-33001.1 (the shorter word), DSG-33001.2 (the reader), DSG-33001.3 (limits)
- **What it does:** Replaces whole words only when the user asks for whole words, and never hits the middle of a longer word.
- **Rules and edge cases:**
  - 1. A user picks whole words only, on the rule in DSG-16700.
  - 2. The app never changes part of a longer word when whole words are on, on the rule in DSG-33004.
  - 3. A user who picks it sees how many matches it left out, on the rule in DSG-33001.
  - 4. The app never changes a word's own case unless the user asks, on the rule in DSG-33001.
  - 5. A reader sees the longer words untouched, on the rule in DSG-33000.
  - 6. The app never counts a skipped match as an error, on the rule in DSG-33004.
  - 7. A user who turns it off sees the shorter matches again, on the rule in DSG-33001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: whole words.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33000.
- **Acceptance:**
  - [ ] Whole words only.
  - [ ] Longer words kept.
  - [ ] Skipped count shown.
  - [ ] Case kept.
  - [ ] Turning off works.
- **Test plan:** unit (whole word path), manual script (replace a word that sits inside another).
- **Sources:** our design.
- **Baseline:** no rule covers a replace that would hit a word inside another at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-33002 A replace the user undoes

- **Parent / sub-features:** child of DSG-33000, children DSG-33002.1 (the undo), DSG-33002.2 (the reader), DSG-33002.3 (limits)
- **What it does:** Puts the old words back in one step, and never leaves the page half replaced.
- **Rules and edge cases:**
  - 1. A user undoes a replace in one step, on the rule in DSG-16700.
  - 2. The app never leaves a page half replaced after an undo, on the rule in DSG-33004.
  - 3. A user who undoes sees every block back as it was, on the rule in DSG-33002.
  - 4. The app never changes the user's own newer edits for an undo, on the rule in DSG-33002.
  - 5. A reader who reloads sees the old words, on the rule in DSG-33000.
  - 6. The app never counts an undo as a second replace, on the rule in DSG-33004.
  - 7. A user who undoes twice sees nothing more change, on the rule in DSG-33002.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33000.
- **Acceptance:**
  - [ ] One step back.
  - [ ] Nothing half done.
  - [ ] Newer edits kept.
  - [ ] Reader sees old words.
  - [ ] Second undo is quiet.
- **Test plan:** unit (undo path), manual script (replace and undo).
- **Sources:** our design.
- **Baseline:** no rule covers undoing a replace at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-33003 A replace on a page someone else edits

- **Parent / sub-features:** child of DSG-33000, children DSG-33003.1 (the clash), DSG-33003.2 (the reader), DSG-33003.3 (limits)
- **What it does:** Replaces in the blocks the user holds and says plainly which blocks another person was editing.
- **Rules and edge cases:**
  - 1. A replace skips a block another person is editing, on the rule in DSG-16700.
  - 2. The app never changes a block another person is editing, on the rule in DSG-33004.
  - 3. A user who replaces sees which blocks were skipped in one plain line, on the rule in DSG-33003.
  - 4. The app never changes the other person's own place in the page, on the rule in DSG-33003.
  - 5. A reader who reloads sees both sets of words, on the rule in DSG-33000.
  - 6. The app never counts a skipped block as a lost change, on the rule in DSG-33004.
  - 7. A user who replaces again after the other person stops sees those blocks change, on the rule in DSG-33003.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: some blocks skipped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33000.
- **Acceptance:**
  - [ ] Busy blocks skipped.
  - [ ] Nothing overwritten.
  - [ ] Skipped listed.
  - [ ] Other's place kept.
  - [ ] Second replace reaches them.
- **Test plan:** unit (clash path), manual script (replace while another window edits a block).
- **Sources:** our design.
- **Baseline:** no rule covers a replace on a page someone else edits at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33004 What a replace never changes

- **Parent / sub-features:** child of DSG-33000, children DSG-33004.1 (the limits), DSG-33004.2 (the reader), DSG-33004.3 (limits)
- **What it does:** Keeps a replace a change of words the user picked, and never a change to the page's own style, readers or other pages.
- **Rules and edge cases:**
  - 1. A replace never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 2. A replace never changes who can read the page, on the rule in DSG-33004.
  - 3. A replace never changes another page the user owns, on the rule in DSG-33004.
  - 4. A replace never changes a block's own picture or table, on the rule in DSG-16700.
  - 5. A replace never changes what a search finds about the old words once it lands, on the rule in DSG-27900.
  - 6. A replace never changes a reader's own notes or ticks, on the rule in DSG-33004.
  - 7. A replace never changes what the app stores about a reader, on the rule in DSG-33004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any replace.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33000.
- **Acceptance:**
  - [ ] Style kept.
  - [ ] Readers kept.
  - [ ] Other pages kept.
  - [ ] Pictures and tables kept.
  - [ ] Reader notes kept.
- **Test plan:** unit (no stored change), manual script (replace words and compare the page's style).
- **Sources:** our design.
- **Baseline:** no rule covers what a replace never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
