# 06.308 Page designer: a block whose own long words the user shortens

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that follows the phone's larger font is DSG-28000, a block whose lines the user reveals one at a time is DSG-29800, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30800 A block whose own long words the user shortens

- **Parent / sub-features:** child of DSG-28000, children DSG-30800.1 (the short form), DSG-30800.2 (the reader), DSG-30800.3 (limits)
- **What it does:** Shows a block's own short form on a phone and the full words on a wide screen, and never drops the full words.
- **Rules and edge cases:**
  - 1. A block the user shortened shows the short form on a narrow screen, on the rule in DSG-28000.
  - 2. The app never drops the full words from the page, on the rule in DSG-30804.
  - 3. A user who shortens words sees both forms in the editor, on the rule in DSG-30800.
  - 4. The app never shortens a block the user did not mark, on the rule in DSG-30800.
  - 5. A reader on a wide screen sees the full words, on the rule in DSG-30802.
  - 6. The app never counts a short form as a separate block, on the rule in DSG-30804.
  - 7. A user who clears the short form sees the full words everywhere, on the rule in DSG-30801.
- **Data:** the block's own full and short words.
- **API and events:** none.
- **UI:** the block editor; states: short form set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28000.
- **Acceptance:**
  - [ ] Short form on a phone.
  - [ ] Full words kept.
  - [ ] Both forms in the editor.
  - [ ] Full words wide.
  - [ ] Clearing restores the full words.
- **Test plan:** unit (short path), manual script (set a short form and open the page on a phone and a laptop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own words at commit 37105ab and no rule covers a shortened form.
- **Arabic and RTL:** Both forms read in their own direction, whatever the screen.

### DSG-30801 A reader who wants the full words on a phone

- **Parent / sub-features:** child of DSG-30800, children DSG-30801.1 (the expand), DSG-30801.2 (the reader), DSG-30801.3 (limits)
- **What it does:** Opens the full words when a reader asks on a phone, and never hides the way to ask.
- **Rules and edge cases:**
  - 1. A shortened block on a phone offers one plain way to read the full words, on the rule in DSG-30800.
  - 2. The app never hides the way to the full words, on the rule in DSG-30804.
  - 3. A reader who expands sees the full words in place, on the rule in DSG-30801.
  - 4. The app never sends a reader to another page for the full words, on the rule in DSG-30801.
  - 5. A reader who collapses sees the short form again, on the rule in DSG-30800.
  - 6. The app never counts an expand as a page view, on the rule in DSG-30804.
  - 7. A reader who prints sees the full words whatever the screen, on the rule in DSG-30802.
- **Data:** the block's own full words.
- **API and events:** none.
- **UI:** the block for a reader; states: expanded.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30800.
- **Acceptance:**
  - [ ] Way to expand shown.
  - [ ] Full words in place.
  - [ ] No other page.
  - [ ] Collapse works.
  - [ ] Print uses the full words.
- **Test plan:** unit (expand path), manual script (expand and collapse a shortened block on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who wants the full words on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the full words.

### DSG-30802 A shortened block in a printed page

- **Parent / sub-features:** child of DSG-30800, children DSG-30802.1 (the print), DSG-30802.2 (the reader), DSG-30802.3 (limits)
- **What it does:** Prints the full words from a shortened block, and never prints the short form on its own.
- **Rules and edge cases:**
  - 1. A printed page carries the full words of a shortened block, on the rule in DSG-30800.
  - 2. The app never prints the short form without the full words, on the rule in DSG-30804.
  - 3. A user who prints sees the full words on the sheet, on the rule in DSG-9500.
  - 4. The app never adds the expand control to a printed sheet, on the rule in DSG-30802.
  - 5. A reader who prints a shared page gets the same full words, on the rule in DSG-30800.
  - 6. The app never counts a print as an expand, on the rule in DSG-30804.
  - 7. A user who prints a block with no short form sees its own words, on the rule in DSG-30802.
- **Data:** the block's own full words.
- **API and events:** none.
- **UI:** the page; states: printing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30800.
- **Acceptance:**
  - [ ] Full words printed.
  - [ ] No short form alone.
  - [ ] No expand control on paper.
  - [ ] Same on a shared page.
  - [ ] Blocks without a short form unchanged.
- **Test plan:** unit (print path), manual script (print a page with a shortened block).
- **Sources:** our design.
- **Baseline:** no rule covers a shortened block in a printed page at commit 37105ab.
- **Arabic and RTL:** The printed words keep their own direction.

### DSG-30803 A short form the user writes in the wrong place

- **Parent / sub-features:** child of DSG-30800, children DSG-30803.1 (the mistake), DSG-30803.2 (the reader), DSG-30803.3 (limits)
- **What it does:** Shows the user which of the two forms a reader will see, and never guesses which one they meant.
- **Rules and edge cases:**
  - 1. A user who writes a short form sees which screen each form appears on, on the rule in DSG-30800.
  - 2. The app never swaps the two forms on its own, on the rule in DSG-30804.
  - 3. A user who put the long words in the short form sees a plain note about length, on the rule in DSG-30803.
  - 4. The app never cuts a long short form to fit, on the rule in DSG-30803.
  - 5. A reader sees whatever the user put in each form, on the rule in DSG-30800.
  - 6. The app never counts a long short form as a broken block, on the rule in DSG-30804.
  - 7. A user who swaps them by hand sees the reader's view change with it, on the rule in DSG-30803.
- **Data:** the block's own full and short words.
- **API and events:** none.
- **UI:** the block editor; states: forms set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30800.
- **Acceptance:**
  - [ ] Screens named.
  - [ ] Nothing swapped.
  - [ ] Length note shown.
  - [ ] Nothing cut.
  - [ ] Swap by hand works.
- **Test plan:** unit (forms path), manual script (put long words in the short form and read the note).
- **Sources:** our design.
- **Baseline:** no rule covers a short form the user writes in the wrong place at commit 37105ab.
- **Arabic and RTL:** The note reads in the user's own direction.

### DSG-30804 What a short form never changes

- **Parent / sub-features:** child of DSG-30800, children DSG-30804.1 (the limits), DSG-30804.2 (the reader), DSG-30804.3 (limits)
- **What it does:** Keeps a short form a second way to say the same thing, and never a change to the full words or the page around them.
- **Rules and edge cases:**
  - 1. A short form never changes a block's own full words, on the rule in DSG-30804.
  - 2. A short form never changes what a search finds in the page, on the rule in DSG-27900.
  - 3. A short form never changes a block's own position on the page, on the rule in DSG-30804.
  - 4. A short form never changes a link that points at the block, on the rule in DSG-30400.
  - 5. A short form never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A short form never changes another block's own words, on the rule in DSG-30804.
  - 7. A short form never changes what the app stores about a reader, on the rule in DSG-30804.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30800.
- **Acceptance:**
  - [ ] Full words kept.
  - [ ] Search kept.
  - [ ] Position kept.
  - [ ] Links kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (set and clear a short form and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a short form never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
