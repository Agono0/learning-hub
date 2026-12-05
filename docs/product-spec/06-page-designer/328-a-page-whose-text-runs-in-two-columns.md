# 06.328 Page designer: a page whose own text runs in two columns

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that keeps its own text readable is DSG-9300, a page the user opens on a phone held sideways is DSG-27000, and the page's own style lives in `packages/core/src/design-tokens/index.ts`.

### DSG-32800 A page whose own text runs in two columns

- **Parent / sub-features:** child of DSG-9300, children DSG-32800.1 (the columns), DSG-32800.2 (the reader), DSG-32800.3 (limits)
- **What it does:** Sets a page's own text in two columns on a wide screen, and never splits a page into columns on a narrow one.
- **Rules and edge cases:**
  - 1. A user sets a page's own text in two columns, on the rule in DSG-9300.
  - 2. The app never shows two columns on a narrow screen, on the rule in DSG-32804.
  - 3. A user who picks two columns sees the page as a reader will see it, on the rule in DSG-32800.
  - 4. The app never changes a block's own words for a column, on the rule in DSG-32800.
  - 5. A reader on a wide screen reads one column after the other, on the rule in DSG-32802.
  - 6. The app never counts two columns as two pages, on the rule in DSG-32804.
  - 7. A user who goes back to one column sees the page whole again, on the rule in DSG-32801.
- **Data:** the page's own column setting.
- **API and events:** none.
- **UI:** the page; states: two columns.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Two columns on wide.
  - [ ] One on narrow.
  - [ ] Reader view shown.
  - [ ] Words kept.
  - [ ] Back to one works.
- **Test plan:** unit (column path), manual script (set two columns and open the page on two widths).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the page's own style at commit 37105ab and no rule covers two columns of text.
- **Arabic and RTL:** The columns follow the page's own direction.

### DSG-32801 A picture that spans both columns

- **Parent / sub-features:** child of DSG-32800, children DSG-32801.1 (the picture), DSG-32801.2 (the reader), DSG-32801.3 (limits)
- **What it does:** Lets a picture span both columns of the page, and never squashes it into one.
- **Rules and edge cases:**
  - 1. A user makes a picture span both columns, on the rule in DSG-9300.
  - 2. The app never squashes a picture into one column, on the rule in DSG-32804.
  - 3. A user who spans it sees the text carry on below it, on the rule in DSG-32801.
  - 4. The app never cuts a picture's own edges to fit a column, on the rule in DSG-32801.
  - 5. A reader sees the picture across the page with its own caption, on the rule in DSG-32800.
  - 6. The app never counts a spanned picture as a new block, on the rule in DSG-32804.
  - 7. A user who puts it back in one column sees the text close up, on the rule in DSG-32801.
- **Data:** the page's own column setting.
- **API and events:** none.
- **UI:** the page; states: spanned picture.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32800.
- **Acceptance:**
  - [ ] Spans both.
  - [ ] Not squashed.
  - [ ] Text below.
  - [ ] Edges kept.
  - [ ] Back to one works.
- **Test plan:** unit (span path), manual script (span a picture across two columns).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that spans both columns at commit 37105ab.
- **Arabic and RTL:** The caption reads in the page's own direction.

### DSG-32802 A reader who reads two columns on a phone

- **Parent / sub-features:** child of DSG-32800, children DSG-32802.1 (the phone), DSG-32802.2 (the reader), DSG-32802.3 (limits)
- **What it does:** Gives a reader on a phone one column in the page's own order, and never makes them scroll sideways.
- **Rules and edge cases:**
  - 1. A reader on a phone gets one column, on the rule in DSG-9300.
  - 2. The app never makes a reader scroll sideways to read, on the rule in DSG-32804.
  - 3. A reader who reads on a phone sees the blocks in the page's own order, on the rule in DSG-32802.
  - 4. The app never reorders a page's own blocks for a narrow screen, on the rule in DSG-32802.
  - 5. A user who looks at the page on a phone sees the same one column, on the rule in DSG-32800.
  - 6. The app never counts the phone view as a different page, on the rule in DSG-32804.
  - 7. A reader who turns the phone sideways sees two columns, on the rule in DSG-32802.
- **Data:** the page's own column setting.
- **API and events:** none.
- **UI:** the page; states: one column on a phone.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32800.
- **Acceptance:**
  - [ ] One column on a phone.
  - [ ] No sideways scroll.
  - [ ] Order kept.
  - [ ] Nothing reordered.
  - [ ] Sideways shows two.
- **Test plan:** unit (phone path), manual script (read a two column page on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who reads two columns on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-32803 A table in a two column page

- **Parent / sub-features:** child of DSG-32800, children DSG-32803.1 (the table), DSG-32803.2 (the reader), DSG-32803.3 (limits)
- **What it does:** Gives a table the full width of a two column page, and never squeezes its own columns to fit one.
- **Rules and edge cases:**
  - 1. A table takes the full width of a two column page, on the rule in DSG-9300.
  - 2. The app never squeezes a table's own columns into one, on the rule in DSG-32804.
  - 3. A user who sees it sees one plain line that the table spans the page, on the rule in DSG-32803.
  - 4. The app never cuts a table's own cells to fit, on the rule in DSG-32803.
  - 5. A reader sees the table across the page and can scroll it, on the rule in DSG-32800.
  - 6. The app never counts a spanned table as a broken layout, on the rule in DSG-32804.
  - 7. A user who goes back to one column sees the table as before, on the rule in DSG-32803.
- **Data:** the page's own column setting.
- **API and events:** none.
- **UI:** the page; states: spanned table.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32800.
- **Acceptance:**
  - [ ] Table spans.
  - [ ] Columns kept.
  - [ ] Line shown.
  - [ ] Cells kept.
  - [ ] One column as before.
- **Test plan:** unit (table path), manual script (put a wide table in a two column page).
- **Sources:** our design.
- **Baseline:** no rule covers a table in a two column page at commit 37105ab.
- **Arabic and RTL:** Each cell keeps its own direction.

### DSG-32804 What two columns never change

- **Parent / sub-features:** child of DSG-32800, children DSG-32804.1 (the limits), DSG-32804.2 (the reader), DSG-32804.3 (limits)
- **What it does:** Keeps columns a way to set the page, and never a change to the page's own order, its words or its readers.
- **Rules and edge cases:**
  - 1. Columns never change the page's own block order, on the rule in DSG-32804.
  - 2. Columns never change a block's own words, on the rule in DSG-9300.
  - 3. Columns never change who can read the page, on the rule in DSG-29900.
  - 4. Columns never change what a search finds in the page, on the rule in DSG-27900.
  - 5. Columns never change the page's own text size, on the rule in `packages/core/src/a11y.ts`.
  - 6. Columns never change a reader's own view of another page, on the rule in DSG-32804.
  - 7. Columns never change what the app stores about a reader, on the rule in DSG-32804.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any columns.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32800.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Words kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Text size kept.
- **Test plan:** unit (no stored change), manual script (switch columns and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what two columns never change at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.
