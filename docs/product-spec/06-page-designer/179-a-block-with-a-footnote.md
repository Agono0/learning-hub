# 06.179 Page designer: a block with a footnote

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a quotation is DSG-13403 and a list of links is DSG-14000. Block text is stored through `packages/db/src/repos/canvas.ts`.

### DSG-17900 A block with a footnote

- **Parent / sub-features:** child of DSG-13403, children DSG-17900.1 (the mark), DSG-17900.2 (the note), DSG-17900.3 (limits)
- **What it does:** Keeps a short note at the foot of a page tied to the word it explains.
- **Rules and edge cases:**
  - 1. A footnote mark sits in the text where the user put it and the app never moves it to the end of the paragraph.
  - 2. The note itself sits at the foot of the page in the order its marks appear.
  - 3. The app never renumbers the marks when a block above them is removed and the app never leaves a number unused.
  - 4. The app keeps a footnote inside a block's own text and the app never turns it into a block of its own.
  - 5. The app never shows a footnote on a page where its mark is hidden, on the rule in DSG-14103.
  - 6. The app keeps the note's own text and the app never shortens it.
  - 7. A page with one footnote shows one mark and one note.
- **Data:** the mark's place and the note's text.
- **API and events:** none.
- **UI:** the page screen; states: mark in text, note at the foot.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page screen (path unknown at 37105ab).
- **Dependencies:** DSG-13403, DSG-14103.
- **Acceptance:**
  - [ ] Mark stays in place.
  - [ ] Notes ordered by mark.
  - [ ] Numbers reused after a removal.
  - [ ] Hidden mark hides its note.
  - [ ] Note text kept whole.
- **Test plan:** unit (footnote numbering), manual script (add two footnotes and remove the block between them).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block text at commit 37105ab and no rule covers a footnote.
- **Arabic and RTL:** The mark follows the text's own direction and the note sits at the foot of the page.

### DSG-17901 A footnote on a page with a second direction

- **Parent / sub-features:** child of DSG-17900, children DSG-17901.1 (the mark), DSG-17901.2 (the note), DSG-17901.3 (limits)
- **What it does:** Keeps a footnote's number and its place right when a page mixes two directions.
- **Rules and edge cases:**
  - 1. A footnote mark in a right to left paragraph sits at that paragraph's own side and the app never puts it at the left.
  - 2. The app keeps the note's own direction at the foot of the page, on the rule in DSG-1700.
  - 3. The app never flips the note's text to match the paragraph above it.
  - 4. The app keeps a number in the user's own digits, on the rule in DSG-5200.
  - 5. The app never reorders notes for a change of direction.
  - 6. The app never shows a line about a direction.
  - 7. A note that begins with a Latin word keeps that word whole.
- **Data:** none.
- **API and events:** none.
- **UI:** the page screen; states: one direction, two directions.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17900, DSG-1700, DSG-5200.
- **Acceptance:**
  - [ ] Mark at the right side.
  - [ ] Note direction kept.
  - [ ] Notes not reordered.
  - [ ] User's digits used.
  - [ ] No line shown.
- **Test plan:** unit (mixed direction footnote), manual script (write a footnote in an Arabic paragraph on an English page).
- **Sources:** research file `research/cldr-arabic-numbers-dates-bidi-04.md` and our design.
- **Baseline:** `[ ]` no rule covers a footnote in a second direction at commit 37105ab.
- **Arabic and RTL:** Covered by the rules above; a note never borrows the direction of the paragraph above it.

### DSG-17902 A footnote whose block is moved

- **Parent / sub-features:** child of DSG-17900, children DSG-17902.1 (the move), DSG-17902.2 (the order), DSG-17902.3 (limits)
- **What it does:** Keeps a note with its own mark when the block that holds it moves down the page.
- **Rules and edge cases:**
  - 1. A footnote moves with its block and the app never leaves the note at its old place.
  - 2. The app renumbers marks by their new order and the app never keeps an old number.
  - 3. The app keeps the note's text unchanged through the move.
  - 4. The app never copies a footnote when its block is copied, on the rule in DSG-5200.
  - 5. The app keeps the page's own order of notes after two moves.
  - 6. The app never shows a line about a moved note.
  - 7. A block moved to another page takes its footnote with it.
- **Data:** the block's place and its footnote.
- **API and events:** none.
- **UI:** the page screen; states: block moved.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17900, DSG-5200.
- **Acceptance:**
  - [ ] Note moved with the block.
  - [ ] Marks renumbered.
  - [ ] Text unchanged.
  - [ ] No copied note.
  - [ ] Note travels to another page.
- **Test plan:** unit (footnote renumber after a move), manual script (move a block with a footnote below another one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a footnote on a block that moves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17903 A footnote in a printed page

- **Parent / sub-features:** child of DSG-17900, children DSG-17903.1 (the sheet), DSG-17903.2 (the note), DSG-17903.3 (limits)
- **What it does:** Keeps each sheet's notes with the text they belong to when a page prints across sheets.
- **Rules and edge cases:**
  - 1. A footnote prints at the foot of the sheet that holds its mark and the app never puts all notes on the last sheet, on the rule in DSG-9500.
  - 2. The app keeps the note's own text and the app never shortens it to fit.
  - 3. The app never prints a note without its mark on the same sheet.
  - 4. The app keeps the marks' own numbers on every sheet.
  - 5. The app never adds a note to the file that the page does not hold.
  - 6. The app never shows a line about a note in the print view.
  - 7. A page that fits on one sheet prints its notes once.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: one sheet, several sheets.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-17900, DSG-9500.
- **Acceptance:**
  - [ ] Notes on their own sheet.
  - [ ] Text not shortened.
  - [ ] Mark and note together.
  - [ ] Numbers kept.
  - [ ] Printed once on one sheet.
- **Test plan:** unit (print footnote placement), manual script (print a long page with three footnotes).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a footnote on a printed sheet at commit 37105ab.
- **Arabic and RTL:** A printed note keeps its own direction on its sheet.

### DSG-17904 What a footnote never does

- **Parent / sub-features:** child of DSG-17900, children DSG-17904.1 (no link out), DSG-17904.2 (no report), DSG-17904.3 (limits)
- **What it does:** Keeps a footnote from becoming a link, a second page or a way to see who read it.
- **Rules and edge cases:**
  - 1. A footnote never becomes a link out of the app and the app never opens a page for it.
  - 2. The app never turns a note's text into a block of its own, on the rule in DSG-8800.
  - 3. The app never reports which notes a reader opened.
  - 4. The app never shows a note to a guest whose mark is in a block they cannot read.
  - 5. The app never adds a note to a page on its own.
  - 6. The app never counts a note as a comment on the page, on the rule in DSG-2100.
  - 7. The help states in one sentence that a footnote belongs to the word it marks.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17900, DSG-8800, DSG-2100.
- **Acceptance:**
  - [ ] No link out.
  - [ ] No block created.
  - [ ] Nothing reported.
  - [ ] Guest sees no hidden note.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (add a footnote and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a footnote may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
