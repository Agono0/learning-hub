# 06.317 Page designer: a block whose own words the user underlines

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Text formatting in a block is DSG-8700, a block whose picture the user describes is DSG-29000, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31700 A block whose own words the user underlines

- **Parent / sub-features:** child of DSG-8700, children DSG-31700.1 (the underline), DSG-31700.2 (the reader), DSG-31700.3 (limits)
- **What it does:** Underlines the words the user picked, and never underlines a space or a link on its own.
- **Rules and edge cases:**
  - 1. Words the user picked show underlined in the page, on the rule in DSG-8700.
  - 2. The app never underlines a word the user did not pick, on the rule in DSG-31704.
  - 3. A user who underlines sees the mark in the editor at once, on the rule in DSG-31700.
  - 4. The app never underlines a whole line for a few picked words, on the rule in DSG-31700.
  - 5. A reader sees the underline in the page's own words, on the rule in DSG-31702.
  - 6. The app never counts an underline as a link, on the rule in DSG-31704.
  - 7. A user who removes it sees the words plain again, on the rule in DSG-31701.
- **Data:** the words' own underline.
- **API and events:** none.
- **UI:** the block editor; states: underlined.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Picked words underlined.
  - [ ] Nothing else.
  - [ ] Mark in the editor.
  - [ ] Line not underlined.
  - [ ] Removal works.
- **Test plan:** unit (underline path), manual script (underline three words in a paragraph).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own words at commit 37105ab and no rule covers underlining.
- **Arabic and RTL:** The underline follows the words' own direction.

### DSG-31701 An underline the user keeps in two languages

- **Parent / sub-features:** child of DSG-31700, children DSG-31701.1 (the second language), DSG-31701.2 (the reader), DSG-31701.3 (limits)
- **What it does:** Keeps an underline on the same words when the block holds two languages, and never moves it to the wrong words.
- **Rules and edge cases:**
  - 1. An underline stays on the same words in a block's second language, on the rule in DSG-31700.
  - 2. The app never moves an underline to a word the user did not pick, on the rule in DSG-31704.
  - 3. A user who writes the second language sees the underline kept, on the rule in DSG-31701.
  - 4. The app never copies an underline to a word that has no match, on the rule in DSG-31701.
  - 5. A reader in either language sees the same words underlined, on the rule in DSG-31700.
  - 6. The app never counts a second language as a new underline, on the rule in DSG-31704.
  - 7. A user who removes it in one language sees it removed in both, on the rule in DSG-31701.
- **Data:** the words' own underline.
- **API and events:** none.
- **UI:** the block editor; states: two languages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Same words underlined.
  - [ ] Nothing moved.
  - [ ] Kept in the second language.
  - [ ] Removal applies to both.
  - [ ] Same for readers.
- **Test plan:** unit (two-language path), manual script (underline words in a block with two languages).
- **Sources:** our design.
- **Baseline:** no rule covers an underline kept in two languages at commit 37105ab.
- **Arabic and RTL:** The underline follows each language's own direction.

### DSG-31702 An underline a reader cannot see

- **Parent / sub-features:** child of DSG-31700, children DSG-31702.1 (the invisible mark), DSG-31702.2 (the reader), DSG-31702.3 (limits)
- **What it does:** Says in words what an underline marks for a reader who cannot see it, and never relies on the line alone.
- **Rules and edge cases:**
  - 1. A reader who cannot see an underline hears the words as words, on the rule in DSG-31700.
  - 2. The app never makes an underline the only sign of what matters, on the rule in DSG-31704.
  - 3. A user who underlines a word sees a plain note about readers who cannot see it, on the rule in DSG-31702.
  - 4. The app never reads the underline aloud as a word, on the rule in DSG-31702.
  - 5. A reader who prints sees the underline on paper, on the rule in DSG-9500.
  - 6. The app never counts a hidden underline as a broken block, on the rule in DSG-31704.
  - 7. A user who uses bold instead sees the same note, on the rule in DSG-31702.
- **Data:** the words' own underline.
- **API and events:** none.
- **UI:** the block; states: underline only.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Words read as words.
  - [ ] Nothing read aloud as a mark.
  - [ ] Note shown.
  - [ ] Underline on paper.
  - [ ] Note for bold too.
- **Test plan:** unit (reader path), manual script (read an underlined page with a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers an underline a reader cannot see at commit 37105ab.
- **Arabic and RTL:** Direction follows the words' own text.

### DSG-31703 An underline over a link

- **Parent / sub-features:** child of DSG-31700, children DSG-31703.1 (the link), DSG-31703.2 (the reader), DSG-31703.3 (limits)
- **What it does:** Shows a link and an underline on the same words without hiding either, and never drops the link for the underline.
- **Rules and edge cases:**
  - 1. Words that are both a link and underlined show both marks, on the rule in DSG-31700.
  - 2. The app never drops a link because the words are underlined, on the rule in DSG-31704.
  - 3. A user who underlines a link sees both marks in the editor, on the rule in DSG-31703.
  - 4. The app never changes the link's own address for an underline, on the rule in DSG-31703.
  - 5. A reader who taps the words sees the link open, on the rule in DSG-31700.
  - 6. The app never counts an underline on a link as a second link, on the rule in DSG-31704.
  - 7. A user who removes the underline sees the link still work, on the rule in DSG-31703.
- **Data:** the words' own marks.
- **API and events:** none.
- **UI:** the block editor; states: link and underline.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Both marks shown.
  - [ ] Link kept.
  - [ ] Address kept.
  - [ ] Tap opens.
  - [ ] Link works after removal.
- **Test plan:** unit (link path), manual script (underline a link and tap it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers an underline over a link at commit 37105ab.
- **Arabic and RTL:** Direction follows the words' own text.

### DSG-31704 What an underline never changes

- **Parent / sub-features:** child of DSG-31700, children DSG-31704.1 (the limits), DSG-31704.2 (the reader), DSG-31704.3 (limits)
- **What it does:** Keeps an underline a mark on the user's own words, and never a change to their text, the page or a reader's own view.
- **Rules and edge cases:**
  - 1. An underline never changes the words' own text, on the rule in DSG-31704.
  - 2. An underline never changes the words' own size or colour, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 3. An underline never changes a link's own address, on the rule in DSG-31704.
  - 4. An underline never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. An underline never changes a reader's own printed copy beyond the mark, on the rule in DSG-9500.
  - 6. An underline never changes another block's own words, on the rule in DSG-31704.
  - 7. An underline never changes what the app stores about a reader, on the rule in DSG-31704.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any underline.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Size and colour kept.
  - [ ] Link address kept.
  - [ ] Search kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (underline and ununderline and compare the block).
- **Sources:** our design.
- **Baseline:** no rule covers what an underline never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
