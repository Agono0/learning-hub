# 06.161 Page designer: a page's own word count

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that counts is DSG-13900 and the page's outline is DSG-14500. Block text is read through `packages/db/src/repos/canvas.ts`.

### DSG-16100 A page's own word count

- **Parent / sub-features:** child of DSG-13900, children DSG-16100.1 (the count), DSG-16100.2 (the words), DSG-16100.3 (limits)
- **What it does:** Counts the words a page holds, so a user can tell how long it is without reading it.
- **Rules and edge cases:**
  - 1. The count includes the words in every visible text block and the app never counts a hidden block, on the rule in DSG-14100.
  - 2. The app never counts a picture's caption, a table's cells or a link's address, on the rule in DSG-15500.
  - 3. The app counts a number as one word and never splits it into digits.
  - 4. The app counts a word in any script as one word and the app never counts by characters instead.
  - 5. The app shows the count in the page's own settings and the app never shows it on the page itself.
  - 6. The app never shows a target or a limit beside the count.
  - 7. The app updates the count when the page is saved and the app never counts while the user types.
- **Data:** none stored; the count is computed from blocks.
- **API and events:** none.
- **UI:** the page settings screen; states: count shown.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page settings screen (path unknown at 37105ab).
- **Dependencies:** DSG-13900, DSG-14500, DSG-10600.
- **Acceptance:**
  - [ ] Visible text counted.
  - [ ] Captions and links not counted.
  - [ ] Numbers counted as one word.
  - [ ] Shown in settings only.
  - [ ] Updated on save.
- **Test plan:** unit (word count over blocks), manual script (count a page with a hidden block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block text at commit 37105ab and no rule covers counting it.
- **Arabic and RTL:** A word in a right to left script counts as one and the app never counts its letters.

### DSG-16101 The count of a page with a very long block

- **Parent / sub-features:** child of DSG-16100, children DSG-16101.1 (the block), DSG-16101.2 (the count), DSG-16101.3 (limits)
- **What it does:** Keeps the count right on a page whose single block holds most of its text.
- **Rules and edge cases:**
  - 1. A page whose text sits in one long block counts every word in it and the app never stops at a size limit, on the rule in DSG-15900.
  - 2. The app counts the words in a block the user scrolled past and the app never counts only what was on screen.
  - 3. The app never shows the count as an estimate or with a plus sign.
  - 4. The app keeps the count the same however the block is displayed and never changes it with the page's width.
  - 5. The app never splits the count by block in the settings.
  - 6. The app never slows the settings screen for a long page and shows the count when it is ready.
  - 7. The app never counts a word twice when two blocks hold the same text.
- **Data:** none.
- **API and events:** none.
- **UI:** the page settings screen; states: count ready, count pending.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16100, DSG-15900.
- **Acceptance:**
  - [ ] Every word counted.
  - [ ] No estimate shown.
  - [ ] Same count at any width.
  - [ ] Not split by block.
  - [ ] No double count.
- **Test plan:** unit (long block), manual script (count a page with one long block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a long block in a count at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16102 A count that changed after the user shared the page

- **Parent / sub-features:** child of DSG-16100, children DSG-16102.1 (the share), DSG-16102.2 (the reader), DSG-16102.3 (limits)
- **What it does:** Keeps a page's word count out of what a reader sees.
- **Rules and edge cases:**
  - 1. A reader never sees the page's word count and the app never shows it in a shared copy, on the rule in DSG-2900.
  - 2. The app never shows the count in a print or export.
  - 3. The app never sends the count to a reader's app in the page's data.
  - 4. The app keeps the count only for the page's owner and the app never shares it with a guest.
  - 5. The app never shows a line about the page's length to a reader.
  - 6. The app never compares two pages' counts.
  - 7. The app never tells the owner that a reader opened a page of a given length.
- **Data:** none stored.
- **API and events:** the page read leaves the count out for a guest.
- **UI:** the shared page; states: no count shown.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16100, DSG-2900, DSG-9500.
- **Acceptance:**
  - [ ] Not shown to a reader.
  - [ ] Not in exports.
  - [ ] Not sent to a reader.
  - [ ] No comparison.
  - [ ] No line shown.
- **Test plan:** unit (guest page read), manual script (share a page, open it as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a count and a guest at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16103 A page whose count the user reads in another script

- **Parent / sub-features:** child of DSG-16100, children DSG-16103.1 (the digits), DSG-16103.2 (the words), DSG-16103.3 (limits)
- **What it does:** Shows the count's number the way the user's app is set to show numbers.
- **Rules and edge cases:**
  - 1. The count's digits follow the app's number setting and the app never keeps one script's digits in another setting, on the rule in DSG-1700.
  - 2. The app keeps the number left to right inside a right to left sentence and never reverses its digits.
  - 3. The app never writes the count in words instead of digits.
  - 4. The app never rounds the count and never shows thousands with a separator the app's setting does not use.
  - 5. The app keeps the count's own label translated and the app never leaves it in the app's original language.
  - 6. The app never changes the count when the number setting changes and only changes how it is written.
  - 7. The app never shows the count with a unit the user did not choose.
- **Data:** none.
- **API and events:** none.
- **UI:** the page settings screen; states: one number setting, another.
- **Repo placement:** web styles `apps/web/app/globals.css`, page settings screen (path unknown).
- **Dependencies:** DSG-16100, DSG-1700, DSG-5600.
- **Acceptance:**
  - [ ] Digits follow the setting.
  - [ ] Digits not reversed.
  - [ ] No words instead of digits.
  - [ ] No rounding.
  - [ ] Label translated.
- **Test plan:** unit (number formatting), manual script (switch the app's number setting).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's text styles at commit 37105ab and no rule covers a count's digits.
- **Arabic and RTL:** The count reads left to right inside a right to left line and its label follows the line's direction.

### DSG-16104 What a word count never does

- **Parent / sub-features:** child of DSG-16100, children DSG-16104.1 (no limit), DSG-16104.2 (no report), DSG-16104.3 (limits)
- **What it does:** Keeps a count from becoming a limit, a score or a report about a page.
- **Rules and edge cases:**
  - 1. A count never stops the user writing and the app never refuses a save for a page's length, on the rule in DSG-4900.
  - 2. The app never shows a goal, a progress bar or a warning beside the count.
  - 3. The app never counts a page to rank it or to score its writing.
  - 4. The app never reports a page's count and never counts pages by length.
  - 5. The app never sends the count anywhere but the page's settings screen, on the rule in DSG-3800.
  - 6. The app never keeps a history of a page's counts.
  - 7. The help states in one sentence that the count covers the page's visible text.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16100, DSG-4900.
- **Acceptance:**
  - [ ] No limit enforced.
  - [ ] No goal shown.
  - [ ] Not used to rank.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (write a long page and try to save).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a count may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
