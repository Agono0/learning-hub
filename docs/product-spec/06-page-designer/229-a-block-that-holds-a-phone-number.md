# 06.229 Page designer: a block that holds a phone number

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An address typed by hand is DSG-18800, a link in a block is DSG-6600, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-22900 A block that holds a phone number

- **Parent / sub-features:** child of DSG-18800, children DSG-22900.1 (the number), DSG-22900.2 (the reader), DSG-22900.3 (limits)
- **What it does:** Keeps a phone number in a block as the user typed it, and never changes its digits or its spacing.
- **Rules and edge cases:**
  - 1. A phone number shows with the digits and the spaces the user typed and the app never reformats it.
  - 2. The app never guesses which country a number belongs to.
  - 3. The app never stores the number as a link unless the user made one, on the rule in DSG-6600.
  - 4. A number with a plus sign keeps it and the app never drops it.
  - 5. The app never checks whether a number exists and never sends anything to it.
  - 6. The app never counts a number's own digits in the block's own count of words, on the rule in DSG-16100.
  - 7. A block the user deletes takes its number with it.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: with a number.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-18800.
- **Acceptance:**
  - [ ] Digits kept.
  - [ ] Spacing kept.
  - [ ] No country guessed.
  - [ ] No check made.
  - [ ] Nothing sent.
- **Test plan:** unit (number text), manual script (type a number with spaces and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's text at commit 37105ab and no rule covers a phone number.
- **Arabic and RTL:** A number stays in Latin digits and reads left to right inside a right to left line.

### DSG-22901 A phone number a reader presses

- **Parent / sub-features:** child of DSG-22900, children DSG-22901.1 (the press), DSG-22901.2 (the reader), DSG-22901.3 (limits)
- **What it does:** Lets a reader call a number the page's owner marked as one to call, and never makes every number pressable.
- **Rules and edge cases:**
  - 1. A number the owner marked as one to call opens the phone's own dialler and the app never places the call itself.
  - 2. The app never makes a number the owner did not mark pressable, on the rule in DSG-22900.
  - 3. A reader who presses sees the number in the dialler before anything happens.
  - 4. The app never stores the reader's own number and never sends it anywhere.
  - 5. The app never counts a press as a call.
  - 6. A guest can press a marked number the same way, on the rule in DSG-21503.
  - 7. The app never shows a pressable number differently from the page's own links, on the rule in DSG-21900.
- **Data:** the block's own mark.
- **API and events:** none.
- **UI:** the page; states: plain number, marked number.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-22900.
- **Acceptance:**
  - [ ] Dialler opens.
  - [ ] Nothing called by the app.
  - [ ] Only marked numbers.
  - [ ] Reader's number not kept.
  - [ ] Guest can press.
- **Test plan:** unit (mark on a number), manual script (press a marked number on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a phone number a reader presses at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22902 A phone number in another country's format

- **Parent / sub-features:** child of DSG-22900, children DSG-22902.1 (the format), DSG-22902.2 (the reader), DSG-22902.3 (limits)
- **What it does:** Keeps a number in a format the reader's own phone may not use, and never rewrites it for them.
- **Rules and edge cases:**
  - 1. A number in a format with brackets and dashes shows as typed and the app never rewrites it, on the rule in DSG-22900.
  - 2. The app never adds the reader's own country code to a number.
  - 3. A number the owner marked as one to call keeps its own digits in the dialler and the app never changes them, on the rule in DSG-22901.
  - 4. The app never tells the reader the number is in another format.
  - 5. A number with a leading zero keeps it.
  - 6. The app never shows the number's own country in words.
  - 7. A reader who copies the number copies it as typed.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: any format.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-22900.
- **Acceptance:**
  - [ ] Format kept.
  - [ ] No country code added.
  - [ ] Dialler digits kept.
  - [ ] Nothing said.
  - [ ] Copy as typed.
- **Test plan:** unit (number text), manual script (type a number with brackets and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers a number in another country's format at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22903 A phone number in a printout

- **Parent / sub-features:** child of DSG-22900, children DSG-22903.1 (the printout), DSG-22903.2 (the reader), DSG-22903.3 (limits)
- **What it does:** Prints a number as the page shows it, and never prints the mark that makes it pressable.
- **Rules and edge cases:**
  - 1. A printed page shows the number as typed, on the rule in DSG-20104.
  - 2. The app never prints a mark beside a pressable number, on the rule in DSG-22901.
  - 3. The app never prints the number as a link's own address, on the rule in DSG-10103.
  - 4. A number at the end of a printed line is not broken across two lines.
  - 5. A page printed on another paper size keeps the number whole, on the rule in DSG-17700.
  - 6. The app never adds a country code in print.
  - 7. The app never prints a number the reader turned out of the page's own marks.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-22900.
- **Acceptance:**
  - [ ] Number as typed.
  - [ ] No mark printed.
  - [ ] Whole on one line.
  - [ ] Paper size free.
  - [ ] No country code.
- **Test plan:** unit (print a number), manual script (print a page with a pressable number).
- **Sources:** our design.
- **Baseline:** no rule covers a phone number in a printout at commit 37105ab.
- **Arabic and RTL:** The number stays left to right on the printed line.

### DSG-22904 What a phone number never changes

- **Parent / sub-features:** child of DSG-22900, children DSG-22904.1 (the limits), DSG-22904.2 (the reader), DSG-22904.3 (limits)
- **What it does:** Keeps a number a piece of the page's own text, and never a thing the app checks, stores, or sends.
- **Rules and edge cases:**
  - 1. A number never changes a block's own words, its order, or its place in the page.
  - 2. A number never reaches the app's own records and is never kept apart from the page.
  - 3. A number never appears in a search result outside the page, on the rule in DSG-21101.
  - 4. A number never changes the page's own count of words, on the rule in DSG-16104.
  - 5. A number never appears in the page's own history as a change of its own, on the rule in DSG-4300.
  - 6. A number never reaches a reader who has not opened the page, on the rule in DSG-18100.
  - 7. A number never survives into a page the text is pasted into as a link, on the rule in DSG-21304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any number.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-22900.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Nothing kept apart.
  - [ ] Count unchanged.
  - [ ] History clean.
  - [ ] Paste plain.
- **Test plan:** unit (stored text after a number), manual script (copy a page holding a number).
- **Sources:** our design.
- **Baseline:** no rule covers what a phone number never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
