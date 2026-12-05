# 06.218 Page designer: a block whose text the user underlines

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A mark on a word is DSG-17403, a word the user makes bold is DSG-21300, and a block's marks live in `packages/db/src/repos/canvas.ts`.

### DSG-21800 A block whose text the user underlines

- **Parent / sub-features:** child of DSG-21300, children DSG-21800.1 (the text), DSG-21800.2 (the reader), DSG-21800.3 (limits)
- **What it does:** Lets a user draw a line under words they want to come back to, and never lets the line look like a link.
- **Rules and edge cases:**
  - 1. The line sits under the words the user picked and the app never underlines the whole block.
  - 2. The app never shows an underlined word as something the reader can press, on the rule in DSG-21900.
  - 3. The app never stores the line as a character and keeps it as the block's own mark.
  - 4. An underlined word keeps the block's own line breaks.
  - 5. The app never makes a word's own descenders touch the line.
  - 6. A word the user underlines and then clears returns to the block's own look with nothing left.
  - 7. The app never shows the mark in the block's own count of words, on the rule in DSG-16100.
- **Data:** the block's own marks.
- **API and events:** none.
- **UI:** the page; states: plain, underlined.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's marks; `apps/web/app/globals.css` for the line.
- **Dependencies:** DSG-21300.
- **Acceptance:**
  - [ ] Only the selection.
  - [ ] Not pressable.
  - [ ] Stored as a mark.
  - [ ] Line breaks kept.
  - [ ] Clearing works.
- **Test plan:** unit (mark applied), manual script (underline a phrase and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's marks at commit 37105ab and no rule covers an underline.
- **Arabic and RTL:** The line runs under a right to left word the same way.

### DSG-21801 An underline under a link

- **Parent / sub-features:** child of DSG-21800, children DSG-21801.1 (the link), DSG-21801.2 (the reader), DSG-21801.3 (limits)
- **What it does:** Keeps a link's own line apart from a mark the user drew, and never lets a reader press a marked word by mistake.
- **Rules and edge cases:**
  - 1. A link keeps its own line and the app never shows a user's mark on top of it as a second line.
  - 2. The app never makes a marked word inside a link pressable, on the rule in DSG-6600.
  - 3. A user who marks words across a link's own text marks the words and the app never splits the link, on the rule in DSG-6800.
  - 4. The app never shows a marked word beside a link as part of that link.
  - 5. A link the user removes leaves the mark on its words as it was.
  - 6. The app never changes a link's own colour through a mark, on the rule in DSG-21900.
  - 7. A reader who copies a marked link copies the words without the mark.
- **Data:** the block's own marks.
- **API and events:** none.
- **UI:** the page; states: mark near a link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's marks and the link.
- **Dependencies:** DSG-21800.
- **Acceptance:**
  - [ ] One line on a link.
  - [ ] Not pressable.
  - [ ] Link not split.
  - [ ] Colour unchanged.
  - [ ] Copy clean.
- **Test plan:** unit (mark inside a link), manual script (underline words that include a link).
- **Sources:** our design.
- **Baseline:** no rule covers a mark under a link at commit 37105ab.
- **Arabic and RTL:** The link keeps the sentence's own direction.

### DSG-21802 An underline a reader turns off

- **Parent / sub-features:** child of DSG-21800, children DSG-21802.1 (the reader), DSG-21802.2 (the page), DSG-21802.3 (limits)
- **What it does:** Lets a reader read a page with no marks under words, and never hides a word because the line was the only thing marking it.
- **Rules and edge cases:**
  - 1. A reader who turns marks off reads the page's words with no lines and the app never removes the words.
  - 2. The app never turns off a link's own line with the reader's choice, on the rule in DSG-21801.
  - 3. The app never writes the reader's choice into the page.
  - 4. The app never keeps the choice for a page the reader opens next, on the rule in DSG-21303.
  - 5. The app never shows the page's other readers that marks were turned off.
  - 6. A guest sees the marks as the page's author made them, on the rule in DSG-21002.
  - 7. The app never shows the reader a line about the choice.
- **Data:** the reader's own choice.
- **API and events:** none.
- **UI:** the page; states: marks on, marks off.
- **Repo placement:** `apps/web/app/globals.css` for the plain look; `packages/db/src/repos/canvas.ts` for the marks.
- **Dependencies:** DSG-21800.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Link line kept.
  - [ ] Nothing written.
  - [ ] Next page default.
  - [ ] Guest unaffected.
- **Test plan:** unit (marks off), manual script (turn marks off on a page with underlines).
- **Sources:** our design.
- **Baseline:** no rule covers a reader turning underlines off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21803 An underline in a printout

- **Parent / sub-features:** child of DSG-21800, children DSG-21803.1 (the printout), DSG-21803.2 (the reader), DSG-21803.3 (limits)
- **What it does:** Prints a marked word with its line, and never prints a line the app draws for something else.
- **Rules and edge cases:**
  - 1. A printed page shows the mark under the same words, on the rule in DSG-20104.
  - 2. The app never prints a line under a word the user did not mark.
  - 3. The app never prints a mark thicker than the page's own text weight.
  - 4. A marked word at the end of a printed line keeps its line whole.
  - 5. The app never prints a mark under a link's own line as a second one, on the rule in DSG-21801.
  - 6. A page printed on another paper size keeps the mark, on the rule in DSG-17700.
  - 7. The app never prints a mark the reader turned off on screen, on the rule in DSG-21802.
- **Data:** the block's own marks.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the marks; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-21800.
- **Acceptance:**
  - [ ] Mark printed.
  - [ ] No extra lines.
  - [ ] Weight kept.
  - [ ] Whole line.
  - [ ] Paper size free.
- **Test plan:** unit (print with a mark), manual script (print a page with an underlined phrase).
- **Sources:** our design.
- **Baseline:** no rule covers an underline in a printout at commit 37105ab.
- **Arabic and RTL:** The printed mark follows the page's direction.

### DSG-21804 What an underline never changes

- **Parent / sub-features:** child of DSG-21800, children DSG-21804.1 (the limits), DSG-21804.2 (the reader), DSG-21804.3 (limits)
- **What it does:** Keeps a mark a line under words, and never a change to what the words say or who can read them.
- **Rules and edge cases:**
  - 1. A mark never changes a block's words, its order, or its own place in the page.
  - 2. A mark never reaches a block the user did not select.
  - 3. A mark never changes what a search inside the page finds, on the rule in DSG-21101.
  - 4. A mark never changes the block's own count of words, on the rule in DSG-16104.
  - 5. A mark never appears in the page's own history as a change of its own, on the rule in DSG-4300.
  - 6. A mark never changes what a reader copies out of the page.
  - 7. A mark never survives into a page the text is pasted into, on the rule in DSG-21304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-21800.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Only the selection.
  - [ ] Search unchanged.
  - [ ] Count unchanged.
  - [ ] Copy unchanged.
- **Test plan:** unit (stored text after a mark), manual script (mark words and search the page for them).
- **Sources:** our design.
- **Baseline:** no rule covers what an underline never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
