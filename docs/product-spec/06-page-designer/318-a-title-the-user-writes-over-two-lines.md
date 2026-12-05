# 06.318 Page designer: a title the user writes over two lines

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose title the user leaves empty is DSG-27400, a page that follows the phone's larger font is DSG-28000, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31800 A title the user writes over two lines

- **Parent / sub-features:** child of DSG-27400, children DSG-31800.1 (the break), DSG-31800.2 (the reader), DSG-31800.3 (limits)
- **What it does:** Keeps the line break the user put in a title, and never breaks it somewhere else.
- **Rules and edge cases:**
  - 1. A title the user broke over two lines shows the break where they put it, on the rule in DSG-27400.
  - 2. The app never breaks a title where the user did not, on the rule in DSG-31804.
  - 3. A user who breaks a title sees both lines in the editor, on the rule in DSG-31800.
  - 4. The app never adds a line to a title that fits on one, on the rule in DSG-31800.
  - 5. A reader on a phone sees the same break as on a wide screen, on the rule in DSG-31802.
  - 6. The app never counts a break as two titles, on the rule in DSG-31804.
  - 7. A user who removes the break sees one line again, on the rule in DSG-31801.
- **Data:** the title's own words and break.
- **API and events:** none.
- **UI:** the page's own title; states: two lines.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-27400.
- **Acceptance:**
  - [ ] Break kept.
  - [ ] Nothing broken elsewhere.
  - [ ] Both lines in the editor.
  - [ ] Same on a phone.
  - [ ] One line after removal.
- **Test plan:** unit (break path), manual script (write a two-line title and open the page on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own title at commit 37105ab and no rule covers a two-line title.
- **Arabic and RTL:** The break keeps its own place in the title's own direction.

### DSG-31801 A title too long for one line on a phone

- **Parent / sub-features:** child of DSG-31800, children DSG-31801.1 (the long title), DSG-31801.2 (the reader), DSG-31801.3 (limits)
- **What it does:** Shrinks a long title to fit a phone's width without a break the user did not write, and never cuts its words.
- **Rules and edge cases:**
  - 1. A long title fits a phone's width without a cut word, on the rule in DSG-31800.
  - 2. The app never cuts a title's own words on a phone, on the rule in DSG-31804.
  - 3. A user who writes a long title sees how it fits on a phone, on the rule in DSG-31801.
  - 4. The app never hides part of a title behind a tap, on the rule in DSG-31801.
  - 5. A reader on a phone sees the whole title, on the rule in DSG-31800.
  - 6. The app never counts a shrunk title as a short one, on the rule in DSG-31804.
  - 7. A user who shortens the title sees it fit at its own size, on the rule in DSG-31801.
- **Data:** the title's own words.
- **API and events:** none.
- **UI:** the page's own title; states: long title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-31800.
- **Acceptance:**
  - [ ] Fits the width.
  - [ ] No word cut.
  - [ ] Nothing behind a tap.
  - [ ] Whole title shown.
  - [ ] Own size after shortening.
- **Test plan:** unit (long path), manual script (write a long title and open the page on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a title too long for one line on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the title's own words.

### DSG-31802 A title that follows the phone's larger font

- **Parent / sub-features:** child of DSG-31800, children DSG-31802.1 (the font), DSG-31802.2 (the reader), DSG-31802.3 (limits)
- **What it does:** Lets a two-line title grow with the phone's larger font, and never breaks it into more lines than the user wrote.
- **Rules and edge cases:**
  - 1. A two-line title grows with the phone's own font setting, on the rule in DSG-28000.
  - 2. The app never adds a third line for a larger font, on the rule in DSG-31804.
  - 3. A reader who sets a larger font sees the same two lines, on the rule in DSG-31802.
  - 4. The app never shrinks a title back for a larger font, on the rule in DSG-31802.
  - 5. A user who writes a short title sees it grow the same way, on the rule in DSG-31800.
  - 6. The app never counts a larger font as a new title, on the rule in DSG-31804.
  - 7. A reader who sets the largest font sees the whole title, on the rule in DSG-31802.
- **Data:** the title's own words.
- **API and events:** none.
- **UI:** the page's own title; states: larger font.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-31800.
- **Acceptance:**
  - [ ] Grows with the setting.
  - [ ] Still two lines.
  - [ ] Nothing shrunk.
  - [ ] Whole title at the largest font.
  - [ ] Short titles grow too.
- **Test plan:** unit (font path), manual script (set the largest font and open a page with a two-line title).
- **Sources:** our design.
- **Baseline:** no rule covers a title that follows the larger font at commit 37105ab.
- **Arabic and RTL:** Direction follows the title's own words.

### DSG-31803 A title the user copies into another page

- **Parent / sub-features:** child of DSG-31800, children DSG-31803.1 (the copy), DSG-31803.2 (the reader), DSG-31803.3 (limits)
- **What it does:** Copies a two-line title with its own break, and never turns the break into a space.
- **Rules and edge cases:**
  - 1. A copied title keeps its own break, on the rule in DSG-31800.
  - 2. The app never turns a title's own break into a space, on the rule in DSG-31804.
  - 3. A user who copies a title sees both lines in the other page, on the rule in DSG-31803.
  - 4. The app never adds the page's own address to a copied title, on the rule in DSG-31803.
  - 5. A reader of the second page sees the same two lines, on the rule in DSG-31800.
  - 6. The app never counts a copied title as a new page, on the rule in DSG-31804.
  - 7. A user who copies a one-line title sees one line, on the rule in DSG-31803.
- **Data:** the title's own words and break.
- **API and events:** none.
- **UI:** the page's own title; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-31800.
- **Acceptance:**
  - [ ] Break kept.
  - [ ] No space swap.
  - [ ] Both lines on the other page.
  - [ ] Nothing added.
  - [ ] One-line titles stay.
- **Test plan:** unit (copy path), manual script (copy a two-line title into another page).
- **Sources:** our design.
- **Baseline:** no rule covers a title copied into another page at commit 37105ab.
- **Arabic and RTL:** Direction follows the title's own words.

### DSG-31804 What a title break never changes

- **Parent / sub-features:** child of DSG-31800, children DSG-31804.1 (the limits), DSG-31804.2 (the reader), DSG-31804.3 (limits)
- **What it does:** Keeps a break a mark in the user's own title, and never a change to its words, the page or a reader's own view.
- **Rules and edge cases:**
  - 1. A break never changes the title's own words, on the rule in DSG-31804.
  - 2. A break never changes the page's own blocks, on the rule in DSG-31804.
  - 3. A break never changes what a search finds about the page, on the rule in DSG-27900.
  - 4. A break never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 5. A break never changes the title's own size on a wide screen, on the rule in DSG-31804.
  - 6. A break never changes a reader's own printed copy, on the rule in DSG-9500.
  - 7. A break never changes what the app stores about a reader, on the rule in DSG-31804.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's own title; states: any break.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-31800.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Blocks kept.
  - [ ] Search kept.
  - [ ] Style kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (add and remove a break and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a title break never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
