# 06.198 Page designer: a page whose sections are numbered

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's blocks are stored through `packages/db/src/repos/canvas.ts`, the heading outline is DSG-14500, and the reading rules are in `packages/core/src/a11y.ts`.

### DSG-19800 A page whose sections are numbered

- **Parent / sub-features:** child of DSG-14500, children DSG-19800.1 (the numbers), DSG-19800.2 (the reader), DSG-19800.3 (limits)
- **What it does:** Numbers a page's sections in reading order from the headings the page already has, without writing the numbers into the headings.
- **Rules and edge cases:**
  - 1. The numbers follow the headings' own levels, so a lower heading restarts its own count under the one above it.
  - 2. The app draws the numbers and never stores them in a heading's text, so a reader who copies a heading gets the words alone.
  - 3. A page with no headings shows no numbers and the app never numbers a paragraph.
  - 4. The numbers are drawn in the reader's own digits and the app never forces Latin digits, on the rule in DSG-14500.
  - 5. The app never numbers a heading the user hid, on the rule in DSG-14100.
  - 6. A heading the user moves takes its own number and the app renumbers the ones after it.
  - 7. A page whose headings are all one level numbers them in one run and the app never invents sub-levels.
- **Data:** none beyond the headings.
- **API and events:** none.
- **UI:** the page's headings; states: numbered, unnumbered.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks; `packages/core/src/a11y.ts` for the reading order.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Levels respected.
  - [ ] Not stored in text.
  - [ ] No headings means no numbers.
  - [ ] Reader's digits.
  - [ ] Renumbered on a move.
- **Test plan:** unit (numbering from heading levels), manual script (move a heading and read the numbers).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's blocks at commit 37105ab and no rule covers numbering sections.
- **Arabic and RTL:** Numbers sit on the reader's own side of the heading and the words keep their own direction.

### DSG-19801 A section inserted in the middle

- **Parent / sub-features:** child of DSG-19800, children DSG-19801.1 (the insert), DSG-19801.2 (the reader), DSG-19801.3 (limits)
- **What it does:** Renumbers the sections after a new heading is inserted, without changing any heading's own words or any link that points at a section.
- **Rules and edge cases:**
  - 1. A heading inserted in the middle takes the next number and the app moves every number after it by one.
  - 2. A link that points at a heading keeps working after the renumbering.
  - 3. The app never renumbers while the user is typing the new heading and waits until they finish.
  - 4. A heading inserted and removed in the same edit leaves the numbers as they were.
  - 5. The app never renumbers a section the user marked as fixed, and never skips it in the count either.
  - 6. Two people inserting a heading at once leave one order and the app never shows two numbers for one heading.
  - 7. The insert is one step the user can undo and the app puts the numbers back with it.
- **Data:** none beyond the headings.
- **API and events:** none.
- **UI:** the page; states: before the insert, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-19800.
- **Acceptance:**
  - [ ] New number given.
  - [ ] Later numbers moved.
  - [ ] Links still work.
  - [ ] No renumber mid-typing.
  - [ ] Undo restores.
- **Test plan:** unit (renumbering after an insert), manual script (insert a heading and follow an old link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers renumbering after an insert at commit 37105ab; the page's blocks are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-19802 A numbered page printed

- **Parent / sub-features:** child of DSG-19800, children DSG-19802.1 (the print), DSG-19802.2 (the paper), DSG-19802.3 (limits)
- **What it does:** Prints a numbered page with the same numbers the screen shows, and never starts the count again on a new sheet.
- **Rules and edge cases:**
  - 1. The printed page carries the numbers the screen shows and the app never restarts them on a new sheet.
  - 2. A page printed in two parts keeps one run of numbers across both parts.
  - 3. The app never prints a number for a heading it did not print, on the rule in DSG-19503.
  - 4. The app never adds a table of contents to the print unless the page already has one.
  - 5. The numbers are printed in the reader's own digits and the app never switches them for the paper.
  - 6. A printed page keeps the headings' own direction and the numbers stay on the reader's side.
  - 7. The app prints the same numbers twice for the same page and never depends on the paper size, on the rule in DSG-17700.
- **Data:** none.
- **API and events:** none.
- **UI:** the print output; states: one sheet, several.
- **Repo placement:** `apps/web/app/globals.css` for the print rules; db repo `packages/db/src/repos/canvas.ts` for the headings.
- **Dependencies:** DSG-19800.
- **Acceptance:**
  - [ ] Same numbers as the screen.
  - [ ] One run across parts.
  - [ ] No number for a missing heading.
  - [ ] Reader's digits.
  - [ ] Same on two paper sizes.
- **Test plan:** manual script (print a long numbered page), unit (numbers across a page break).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the print rules at commit 37105ab and no rule covers numbered headings.
- **Arabic and RTL:** A printed number sits on the reader's side of the heading.

### DSG-19803 A number the user types by hand

- **Parent / sub-features:** child of DSG-19800, children DSG-19803.1 (the typed number), DSG-19803.2 (the page), DSG-19803.3 (limits)
- **What it does:** Keeps a number a user typed inside a heading as their own text, and never treats it as the page's numbering.
- **Rules and edge cases:**
  - 1. A number the user typed in a heading stays as they typed it and the app never draws its own number in front of it.
  - 2. The app never strips a typed number when the page turns numbering on.
  - 3. A heading whose typed number looks like the page's own numbering is still the user's text and the app never renumbers it.
  - 4. The app never counts a heading with a typed number twice.
  - 5. A user who types a number in another script keeps it and the app never converts it to the reader's digits.
  - 6. The app never suggests a typed number or offers to fix one.
  - 7. Copying a heading with a typed number carries the number, and the app never adds its own on the way out.
- **Data:** the heading's own text.
- **API and events:** none.
- **UI:** the page; states: typed number, page numbering.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-19800.
- **Acceptance:**
  - [ ] Typed number kept.
  - [ ] Nothing stripped.
  - [ ] Not double counted.
  - [ ] Script kept.
  - [ ] Copy carries it.
- **Test plan:** unit (typed number in a heading), manual script (type a number in a heading and turn numbering on).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a number typed inside a heading at commit 37105ab.
- **Arabic and RTL:** A typed number keeps its own characters and the heading keeps its own direction.

### DSG-19804 A numbered page read aloud

- **Parent / sub-features:** child of DSG-19800, children DSG-19804.1 (the reading), DSG-19804.2 (the reader), DSG-19804.3 (limits)
- **What it does:** Reads a numbered page's headings with their numbers as part of the heading, and never reads a number twice.
- **Rules and edge cases:**
  - 1. A screen reader hears a heading's number before its words and the app never reads the number as a separate item.
  - 2. The app never reads a number the screen does not draw, on the rule in DSG-19800.
  - 3. A heading the user hid is not read and its number is not read either.
  - 4. The number is read in the reader's own language and the app never reads Latin digits to a reader who set another script.
  - 5. The app never reads a heading's number twice when the reader moves back to the heading.
  - 6. A page with no headings reads as paragraphs and the app never announces a section.
  - 7. The heading's own level is announced before the number, so a reader knows where they are.
- **Data:** none.
- **API and events:** none.
- **UI:** the page as read aloud; states: heading, paragraph.
- **Repo placement:** `packages/core/src/a11y.ts` for the reading rules; db repo `packages/db/src/repos/canvas.ts` for the headings.
- **Dependencies:** DSG-19800.
- **Acceptance:**
  - [ ] Number read once.
  - [ ] Nothing read that is not drawn.
  - [ ] Hidden heading silent.
  - [ ] Reader's language.
  - [ ] Level announced first.
- **Test plan:** unit (heading announcement), manual script (read a numbered page with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds the reading rules at commit 37105ab and no rule covers a numbered heading.
- **Arabic and RTL:** The announcement follows the reader's own language and direction.
