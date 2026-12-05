# 06.322 Page designer: a block whose words the user colours

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Text formatting in a block is DSG-8700, a block whose text contrast the user checks is DSG-9300, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32200 A block whose words the user colours

- **Parent / sub-features:** child of DSG-8700, children DSG-32200.1 (the colour), DSG-32200.2 (the reader), DSG-32200.3 (limits)
- **What it does:** Colours the words the user picked from a fixed set, and never lets a colour hide them on the page's own background.
- **Rules and edge cases:**
  - 1. Words the user picked show in the colour they picked, on the rule in DSG-8700.
  - 2. The app never lets a colour hide words on the page's own background, on the rule in DSG-32204.
  - 3. A user who colours words sees them at once in the editor, on the rule in DSG-32200.
  - 4. The app never colours words the user did not pick, on the rule in DSG-32200.
  - 5. A reader sees the same colour as the user, on the rule in DSG-32202.
  - 6. The app never counts a colour as a link, on the rule in DSG-32204.
  - 7. A user who clears a colour sees the page's own colour back, on the rule in DSG-32201.
- **Data:** the words' own colour.
- **API and events:** none.
- **UI:** the block editor; states: coloured.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Colour applied.
  - [ ] Words still readable.
  - [ ] Mark in the editor.
  - [ ] Only picked words.
  - [ ] Clearing restores.
- **Test plan:** unit (colour path), manual script (colour three words and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own words at commit 37105ab and no rule covers colouring words.
- **Arabic and RTL:** The colour applies to the words' own direction.

### DSG-32201 A colour a reader cannot tell apart

- **Parent / sub-features:** child of DSG-32200, children DSG-32201.1 (the pair), DSG-32201.2 (the reader), DSG-32201.3 (limits)
- **What it does:** Says plainly when two colours in one block look the same to some readers, and never changes either one.
- **Rules and edge cases:**
  - 1. Two colours too close in one block show the user one plain line, on the rule in DSG-32200.
  - 2. The app never changes a colour the user picked, on the rule in DSG-32204.
  - 3. A user who sees the line can pick another colour or use bold, on the rule in DSG-32201.
  - 4. The app never relies on colour alone to mark meaning, on the rule in DSG-32201.
  - 5. A reader who cannot tell them apart reads the words as words, on the rule in DSG-32200.
  - 6. The app never counts a close pair as a broken block, on the rule in DSG-32204.
  - 7. A user who changes one colour sees the line go, on the rule in DSG-32201.
- **Data:** the words' own colours.
- **API and events:** none.
- **UI:** the block editor; states: close colours.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Colours kept.
  - [ ] Bold offered.
  - [ ] Meaning not colour only.
  - [ ] Line gone after a change.
- **Test plan:** unit (close-pair path), manual script (colour two phrases in similar colours).
- **Sources:** our design.
- **Baseline:** no rule covers a colour a reader cannot tell apart at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-32202 A colour on a page with a dark style

- **Parent / sub-features:** child of DSG-32200, children DSG-32202.1 (the dark page), DSG-32202.2 (the reader), DSG-32202.3 (limits)
- **What it does:** Keeps coloured words readable when the page's own style is dark, and never swaps the user's colour for another.
- **Rules and edge cases:**
  - 1. Coloured words stay readable on a dark page's own background, on the rule in DSG-32200.
  - 2. The app never swaps a user's own colour on a dark page, on the rule in DSG-32204.
  - 3. A user who sets a dark page sees a plain note about colours, on the rule in DSG-32202.
  - 4. The app never adds a background behind coloured words on its own, on the rule in DSG-32202.
  - 5. A reader sees the user's own colour on both light and dark, on the rule in DSG-32200.
  - 6. The app never counts a dark page as a broken colour, on the rule in DSG-32204.
  - 7. A user who lightens the page sees the note go, on the rule in DSG-32202.
- **Data:** the words' own colour.
- **API and events:** none.
- **UI:** the page; states: dark style.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32200.
- **Acceptance:**
  - [ ] Readable on dark.
  - [ ] Colour kept.
  - [ ] Note shown.
  - [ ] No background added.
  - [ ] Note gone on a light page.
- **Test plan:** unit (dark path), manual script (colour words and switch the page to a dark style).
- **Sources:** our design.
- **Baseline:** no rule covers a colour on a page with a dark style at commit 37105ab.
- **Arabic and RTL:** Direction follows the words' own text.

### DSG-32203 A colour a reader prints

- **Parent / sub-features:** child of DSG-32200, children DSG-32203.1 (the print), DSG-32203.2 (the reader), DSG-32203.3 (limits)
- **What it does:** Keeps coloured words readable on paper, and never leaves them faint in a black and white print.
- **Rules and edge cases:**
  - 1. Coloured words print readable in black and white, on the rule in DSG-32200.
  - 2. The app never leaves coloured words faint on paper, on the rule in DSG-32204.
  - 3. A reader who prints in colour sees the user's own colour, on the rule in DSG-32203.
  - 4. The app never changes a colour in a print file, on the rule in DSG-32203.
  - 5. A user who prints sees a plain note about black and white, on the rule in DSG-32200.
  - 6. The app never counts a faint print as a broken block, on the rule in DSG-32204.
  - 7. A reader who prints in colour after the note sees the colour as on screen, on the rule in DSG-32203.
- **Data:** the words' own colour.
- **API and events:** none.
- **UI:** the page; states: printing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32200.
- **Acceptance:**
  - [ ] Readable in black and white.
  - [ ] Colour kept in colour print.
  - [ ] Note shown.
  - [ ] Nothing changed in the file.
  - [ ] Colour as on screen.
- **Test plan:** unit (print path), manual script (print a coloured block in black and white).
- **Sources:** our design.
- **Baseline:** no rule covers a colour a reader prints at commit 37105ab.
- **Arabic and RTL:** Direction follows the words' own text.

### DSG-32204 What a colour never changes

- **Parent / sub-features:** child of DSG-32200, children DSG-32204.1 (the limits), DSG-32204.2 (the reader), DSG-32204.3 (limits)
- **What it does:** Keeps a colour a mark on the user's own words, and never a change to their text, the page's own style or a reader's view.
- **Rules and edge cases:**
  - 1. A colour never changes the words' own text, on the rule in DSG-32204.
  - 2. A colour never changes the page's own style for other blocks, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 3. A colour never changes a link's own address, on the rule in DSG-32204.
  - 4. A colour never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A colour never changes the words' own size, on the rule in DSG-32204.
  - 6. A colour never changes another block's own words, on the rule in DSG-32204.
  - 7. A colour never changes what the app stores about a reader, on the rule in DSG-32204.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any colour.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32200.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Style kept.
  - [ ] Link kept.
  - [ ] Search kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (colour and clear words and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a colour never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
