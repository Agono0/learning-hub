# 06.213 Page designer: a block whose text the user makes bold

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A mark on a word is DSG-17403, a block's own font is DSG-19502, and a block's stored text lives in `packages/db/src/repos/canvas.ts`.

### DSG-21300 A block whose text the user makes bold

- **Parent / sub-features:** child of DSG-17403, children DSG-21300.1 (the text), DSG-21300.2 (the reader), DSG-21300.3 (limits)
- **What it does:** Lets a user make part of a block heavier, and keeps the rest of the block as it was.
- **Rules and edge cases:**
  - 1. The weight applies to the words the user selected and the app never makes the whole block bold.
  - 2. The app never stores the weight as a picture of the text and keeps it as the block's own mark.
  - 3. A block whose whole text is bold shows it the same way and the app never makes it heavier than a heading, on the rule in DSG-19502.
  - 4. The app never changes the block's own line breaks when the text gets heavier.
  - 5. A word the user marks bold and then unbold returns to the block's own weight and the app never leaves a trace of the mark.
  - 6. The app never shows the mark in the block's own count of words, on the rule in DSG-16100.
  - 7. The app never applies the weight to a block the page's author set in a font with one weight.
- **Data:** the block's own text with its marks.
- **API and events:** none.
- **UI:** the page; states: plain, bold.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's marks; `apps/web/app/globals.css` for the weights the app ships.
- **Dependencies:** DSG-17403.
- **Acceptance:**
  - [ ] Only selected words.
  - [ ] Mark stored.
  - [ ] Headings still heavier.
  - [ ] Line breaks kept.
  - [ ] Removing the mark works.
- **Test plan:** unit (weight applied to a range), manual script (bold part of a paragraph and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's marks at commit 37105ab and no rule covers a word made bold.
- **Arabic and RTL:** A bold run inside a right to left line keeps its own place and never reorders the words.

### DSG-21301 Bold inside a heading

- **Parent / sub-features:** child of DSG-21300, children DSG-21301.1 (the heading), DSG-21301.2 (the reader), DSG-21301.3 (limits)
- **What it does:** Keeps a heading readable when part of it is marked bold, and never makes a heading look like body text.
- **Rules and edge cases:**
  - 1. A heading that already carries its own weight shows a bold run no differently and the app never makes it heavier again.
  - 2. The app never shows the reader a heading that looks lighter than the text under it.
  - 3. A heading whose whole text the user marks bold keeps its own size, on the rule in DSG-21001.
  - 4. The app never shows a heading's bold run in the page's outline, on the rule in DSG-14500.
  - 5. A heading the user copies copies its text without the mark, on the rule in DSG-21304.
  - 6. The app never counts a heading's bold run as a separate line.
  - 7. The app never lets a heading's bold run break the heading's own numbering, on the rule in DSG-19802.
- **Data:** the heading's own text with its marks.
- **API and events:** none.
- **UI:** the page; states: heading, bold run inside it.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the heading's marks; `apps/web/app/globals.css` for heading weights.
- **Dependencies:** DSG-21300.
- **Acceptance:**
  - [ ] Heading weight kept.
  - [ ] Never lighter.
  - [ ] Size kept.
  - [ ] Outline unchanged.
  - [ ] Numbering unchanged.
- **Test plan:** unit (bold in a heading), manual script (bold a word in a heading and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers a bold run inside a heading at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21302 Bold in a block of code

- **Parent / sub-features:** child of DSG-21300, children DSG-21302.1 (the code), DSG-21302.2 (the reader), DSG-21302.3 (limits)
- **What it does:** Marks a line of code the user wants to point at, and never changes what a reader copies out of the block.
- **Rules and edge cases:**
  - 1. A bold run in a code block marks the words on screen and the app never adds a character to the code.
  - 2. A reader who copies the block gets the code without any mark, on the rule in DSG-14401.
  - 3. The app never changes the code block's own columns with the mark, on the rule in DSG-21203.
  - 4. A code block the user prints keeps the mark out of the printout, on the rule in DSG-14402.
  - 5. The app never shows a code block's bold run to a reader who turned marks off, on the rule in DSG-21303.
  - 6. The app never makes a code block's mark look like a selection.
  - 7. The app never lets the mark change the block's own check for a pasted line, on the rule in DSG-14403.
- **Data:** the code block's own marks.
- **API and events:** none.
- **UI:** the page; states: plain code, marked code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's marks; `apps/web/app/globals.css` for the code block's type.
- **Dependencies:** DSG-21300.
- **Acceptance:**
  - [ ] No character added.
  - [ ] Copy clean.
  - [ ] Columns kept.
  - [ ] Print clean.
  - [ ] Not mistaken for a selection.
- **Test plan:** unit (code copy with a mark), manual script (mark a line and copy the block).
- **Sources:** our design.
- **Baseline:** no rule covers a mark inside a code block at commit 37105ab.
- **Arabic and RTL:** A code block keeps its own left to right direction.

### DSG-21303 Bold a reader turns off

- **Parent / sub-features:** child of DSG-21300, children DSG-21303.1 (the reader), DSG-21303.2 (the page), DSG-21303.3 (limits)
- **What it does:** Lets a reader read a page with no bold at all, and never hides a word because a mark was the only thing that set it apart.
- **Rules and edge cases:**
  - 1. A reader who turns marks off reads the page's text as plain words and the app never removes the words themselves.
  - 2. The app never turns off a heading's own size with the marks.
  - 3. The app never shows the reader a block that loses its meaning because a mark is gone and adds no replacement.
  - 4. The app never writes the reader's choice into the page, on the rule in DSG-21300.
  - 5. The app never keeps the choice for a page the reader opens next.
  - 6. The app never shows the page's other readers that a mark was turned off.
  - 7. A guest sees the page's marks as the page's author made them, on the rule in DSG-21002.
- **Data:** the reader's own choice.
- **API and events:** none.
- **UI:** the page; states: marks on, marks off.
- **Repo placement:** `apps/web/app/globals.css` for the plain weights; `packages/db/src/repos/canvas.ts` for the marks.
- **Dependencies:** DSG-21300.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Heading size kept.
  - [ ] Nothing written.
  - [ ] Next page default.
  - [ ] Guest unaffected.
- **Test plan:** unit (marks off), manual script (turn marks off and read a page with bold runs).
- **Sources:** our design.
- **Baseline:** no rule covers a reader turning marks off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21304 What bold never changes

- **Parent / sub-features:** child of DSG-21300, children DSG-21304.1 (the text), DSG-21304.2 (the reader), DSG-21304.3 (limits)
- **What it does:** Keeps a mark a change to how words look, and never lets it touch what the words say or who reads them.
- **Rules and edge cases:**
  - 1. A mark never changes a block's words, its order, or its own place in the page.
  - 2. A mark never reaches a block the user did not select.
  - 3. A mark never changes what a search finds in the page, on the rule in DSG-21101.
  - 4. A mark never changes a block's own count of words, on the rule in DSG-16104.
  - 5. A mark never appears in the page's history as a change of its own, on the rule in DSG-4300.
  - 6. A mark never changes what a reader copies out of the page.
  - 7. A mark never survives into a page the user pastes the text into, on the rule in DSG-21001.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-21300.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Only the selection.
  - [ ] Search unchanged.
  - [ ] Count unchanged.
  - [ ] Copy unchanged.
- **Test plan:** unit (stored text after a mark), manual script (mark words and search the page for them).
- **Sources:** our design.
- **Baseline:** no rule covers what a mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
