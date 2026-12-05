# 06.296 Page designer: a block whose own numbered list starts where the user chooses

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a list of steps is DSG-15100, a block whose own number the user hides is DSG-25100, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29600 A block whose own numbered list starts where the user chooses

- **Parent / sub-features:** child of DSG-15100, children DSG-29600.1 (the start), DSG-29600.2 (the reader), DSG-29600.3 (limits)
- **What it does:** Starts a numbered list at the number the user picks, and never renumbers it from one on the page.
- **Rules and edge cases:**
  - 1. A numbered list starts at the number the user set, on the rule in DSG-15100.
  - 2. The app never renumbers a list from one when the user set another start, on the rule in DSG-29604.
  - 3. A user who sets a start of five sees the first line as five, on the rule in DSG-29600.
  - 4. The app never changes the numbers of a list that follows the same block, on the rule in DSG-29600.
  - 5. A reader sees the numbers the user set, on the rule in DSG-29602.
  - 6. The app never lets a start number be a word, on the rule in DSG-29604.
  - 7. A user who removes the start sees the list begin at one again, on the rule in DSG-29601.
- **Data:** the list's own lines and its start.
- **API and events:** none.
- **UI:** the block editor; states: start set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-15100.
- **Acceptance:**
  - [ ] Starts at the chosen number.
  - [ ] Nothing renumbered to one.
  - [ ] First line shows it.
  - [ ] Next list unaffected.
  - [ ] Numbers as set for readers.
- **Test plan:** unit (start path), manual script (set a start of five and read the block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a list starting where the user chooses.
- **Arabic and RTL:** The numbers sit on the side the list's own text starts from.

### DSG-29601 A list that carries on from the block above

- **Parent / sub-features:** child of DSG-29600, children DSG-29601.1 (the continuation), DSG-29601.2 (the reader), DSG-29601.3 (limits)
- **What it does:** Lets a second list carry on from the numbers in the block above it, and never guesses where it should start.
- **Rules and edge cases:**
  - 1. A list set to carry on starts after the last number above it, on the rule in DSG-29600.
  - 2. The app never guesses a start for a list the user did not set, on the rule in DSG-29604.
  - 3. A user who sets a list to carry on sees it start at the right number, on the rule in DSG-29601.
  - 4. The app never carries on across a block that is not a list, on the rule in DSG-29601.
  - 5. A reader sees two lists as one count, on the rule in DSG-29602.
  - 6. The app never counts a carried on list as one list in the page's own outline, on the rule in DSG-29604.
  - 7. A user who inserts a block between the two sees the second start change, on the rule in DSG-29600.
- **Data:** the list's own lines and its start.
- **API and events:** none.
- **UI:** the block editor; states: carrying on.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29600.
- **Acceptance:**
  - [ ] Starts after the number above.
  - [ ] Nothing guessed.
  - [ ] Right number shown.
  - [ ] No carry on across other blocks.
  - [ ] Two lists read as one count.
- **Test plan:** unit (continuation path), manual script (split a list in two and set the second to carry on).
- **Sources:** our design.
- **Baseline:** no rule covers a list that carries on from the block above at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.

### DSG-29602 A numbered list read aloud

- **Parent / sub-features:** child of DSG-29600, children DSG-29602.1 (the reading), DSG-29602.2 (the reader), DSG-29602.3 (limits)
- **What it does:** Reads a list's own numbers as the user set them, and never reads a number the user hid.
- **Rules and edge cases:**
  - 1. A list reads each line with its own number, on the rule in `packages/core/src/a11y.ts`.
  - 2. The app never reads a number the user hid from the page, on the rule in DSG-25100.
  - 3. A reader hears a list that starts at five begin at five, on the rule in DSG-29600.
  - 4. The app never reads the count of lines before the first line, on the rule in DSG-29602.
  - 5. A user who hides numbers sees the list read without them, on the rule in DSG-29602.
  - 6. The app never reads a number twice for one line, on the rule in DSG-29604.
  - 7. A reader who jumps to a line hears its own number first, on the rule in DSG-29602.
- **Data:** the list's own lines and its numbers.
- **API and events:** none.
- **UI:** the block; states: read aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for the list's own reading.
- **Dependencies:** DSG-29600.
- **Acceptance:**
  - [ ] Numbers read as set.
  - [ ] Hidden numbers not read.
  - [ ] Start honoured aloud.
  - [ ] Nothing read twice.
  - [ ] Number first on a jump.
- **Test plan:** unit (reading path), manual script (read a list that starts at five with a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers a numbered list read aloud at commit 37105ab.
- **Arabic and RTL:** Numbers read in the reader's own language.

### DSG-29603 A start number the user sets twice

- **Parent / sub-features:** child of DSG-29600, children DSG-29603.1 (the second start), DSG-29603.2 (the reader), DSG-29603.3 (limits)
- **What it does:** Keeps the last start the user set when they set one twice, and never keeps two starts for one list.
- **Rules and edge cases:**
  - 1. The last start the user set wins, on the rule in DSG-29600.
  - 2. The app never keeps two starts for one list, on the rule in DSG-29604.
  - 3. A user who sets a start twice sees the second one on the list, on the rule in DSG-29603.
  - 4. The app never adds the two starts together, on the rule in DSG-29603.
  - 5. A reader sees one numbering, on the rule in DSG-29602.
  - 6. The app never counts a second start as a new list, on the rule in DSG-29604.
  - 7. A user who takes the start back sees the list begin at one, on the rule in DSG-29601.
- **Data:** the list's own lines and its start.
- **API and events:** none.
- **UI:** the block editor; states: start changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29600.
- **Acceptance:**
  - [ ] Last start wins.
  - [ ] One start only.
  - [ ] One numbering for readers.
  - [ ] Not a new list.
  - [ ] Back to one when removed.
- **Test plan:** unit (second start path), manual script (set a start twice and read the block).
- **Sources:** our design.
- **Baseline:** no rule covers a start number the user sets twice at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.

### DSG-29604 What a start number never changes

- **Parent / sub-features:** child of DSG-29600, children DSG-29604.1 (the limits), DSG-29604.2 (the reader), DSG-29604.3 (limits)
- **What it does:** Keeps a start number a matter of where counting begins, and never a change to the lines or the block around them.
- **Rules and edge cases:**
  - 1. A start number never changes a line's own words, on the rule in DSG-3400.
  - 2. A start number never changes the number of lines in the list, on the rule in DSG-29604.
  - 3. A start number never changes the block's own kind, on the rule in DSG-8800.
  - 4. A start number never changes another list's own numbers, on the rule in DSG-29600.
  - 5. A start number never changes what a search finds in the block, on the rule in DSG-27900.
  - 6. A start number never changes the page's own outline, on the rule in DSG-14500.
  - 7. A start number never changes what a printed copy shows beyond the number, on the rule in DSG-24300.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any start.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29600.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Line count kept.
  - [ ] Block kind kept.
  - [ ] Other lists kept.
  - [ ] Outline kept.
- **Test plan:** unit (no stored change beyond the start), manual script (set a start and compare the block and the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a start number never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.
