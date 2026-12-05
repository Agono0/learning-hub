# 06.333 Page designer: a page whose own margins the user sets

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that keeps its own text readable is DSG-9300, a page the user opens on a phone held sideways is DSG-27000, and the page's own style lives in `packages/core/src/design-tokens/index.ts`.

### DSG-33300 A page whose own margins the user sets

- **Parent / sub-features:** child of DSG-9300, children DSG-33300.1 (the margins), DSG-33300.2 (the reader), DSG-33300.3 (limits)
- **What it does:** Sets the space at the page's own edges, and never lets the page's words run to the very edge on a narrow screen.
- **Rules and edge cases:**
  - 1. A user sets the space at the page's own edges, on the rule in DSG-9300.
  - 2. The app never lets words run to the very edge on a phone, on the rule in DSG-33304.
  - 3. A user who sets them sees the page as a reader will see it, on the rule in DSG-33300.
  - 4. The app never changes a block's own words for a margin, on the rule in DSG-33300.
  - 5. A reader on a phone sees a margin the page keeps for them, on the rule in DSG-33302.
  - 6. The app never counts a wide margin as an empty block, on the rule in DSG-33304.
  - 7. A user who sets them back sees the page as before, on the rule in DSG-33301.
- **Data:** the page's own margins.
- **API and events:** none.
- **UI:** the page; states: margins set.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Margins settable.
  - [ ] Edge kept on a phone.
  - [ ] Reader view shown.
  - [ ] Words kept.
  - [ ] Back works.
- **Test plan:** unit (margin path), manual script (set the widest margin and open the page on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the page's own style at commit 37105ab and no rule covers the page's own margins.
- **Arabic and RTL:** The margins follow the page's own direction.

### DSG-33301 A picture the user wants to run past the margin

- **Parent / sub-features:** child of DSG-33300, children DSG-33301.1 (the picture), DSG-33301.2 (the reader), DSG-33301.3 (limits)
- **What it does:** Lets one picture run past the page's own margin to the edge, and never moves the words with it.
- **Rules and edge cases:**
  - 1. A user lets one picture run to the edge, on the rule in DSG-9300.
  - 2. The app never moves the page's own words to the edge with it, on the rule in DSG-33304.
  - 3. A user who sets it sees the picture and the words in plain words, on the rule in DSG-33301.
  - 4. The app never cuts the picture's own edges to fit, on the rule in DSG-33301.
  - 5. A reader sees the picture wide and the words inside the margin, on the rule in DSG-33300.
  - 6. The app never counts a wide picture as a wide page, on the rule in DSG-33304.
  - 7. A user who puts it back inside sees the page as before, on the rule in DSG-33301.
- **Data:** the page's own margins.
- **API and events:** none.
- **UI:** the block menu; states: past the margin.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33300.
- **Acceptance:**
  - [ ] Picture to the edge.
  - [ ] Words stay inside.
  - [ ] Both stated.
  - [ ] Edges kept.
  - [ ] Back inside works.
- **Test plan:** unit (picture path), manual script (let a picture run past the margin).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that runs past the page's margin at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-33302 A reader who reads the page with their own text size

- **Parent / sub-features:** child of DSG-33300, children DSG-33302.1 (the reader's size), DSG-33302.2 (the reader), DSG-33302.3 (limits)
- **What it does:** Keeps the page's own margin while a reader uses a larger text size, and never pushes the words into the margin.
- **Rules and edge cases:**
  - 1. A reader with larger text sees the same margin, on the rule in DSG-9300.
  - 2. The app never pushes words into the margin for larger text, on the rule in DSG-33304.
  - 3. A reader who enlarges the text sees the words wrap inside the margin, on the rule in `packages/core/src/a11y.ts`.
  - 4. The app never shrinks a reader's own text size to keep the margin, on the rule in DSG-33302.
  - 5. A user who reads the page at a larger size sees the same as the reader, on the rule in DSG-33300.
  - 6. The app never counts larger text as a broken layout, on the rule in DSG-33304.
  - 7. A reader who goes back to the usual size sees the page as before, on the rule in DSG-33302.
- **Data:** the page's own margins.
- **API and events:** none.
- **UI:** the page; states: larger text.
- **Repo placement:** `packages/core/src/a11y.ts` for a reader's own text size.
- **Dependencies:** DSG-33300.
- **Acceptance:**
  - [ ] Margin kept.
  - [ ] Nothing pushed out.
  - [ ] Words wrap.
  - [ ] Text size kept.
  - [ ] Back to usual.
- **Test plan:** unit (text size path), manual script (read the page at the largest text size).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who reads the page with their own text size at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### DSG-33303 A table that needs more width than the margin leaves

- **Parent / sub-features:** child of DSG-33300, children DSG-33303.1 (the table), DSG-33303.2 (the reader), DSG-33303.3 (limits)
- **What it does:** Lets a wide table use the whole page width with a plain line saying so, and never squeezes its own columns.
- **Rules and edge cases:**
  - 1. A wide table uses the whole page width, on the rule in DSG-9300.
  - 2. The app never squeezes a table's own columns into the margin, on the rule in DSG-33304.
  - 3. A user who sees it sees one plain line that the table spans the page, on the rule in DSG-33303.
  - 4. The app never cuts a cell's own words to fit the margin, on the rule in DSG-33303.
  - 5. A reader sees the table and can scroll it sideways, on the rule in DSG-33300.
  - 6. The app never counts a wide table as a broken page, on the rule in DSG-33304.
  - 7. A user who makes the table narrower sees it inside the margin again, on the rule in DSG-33303.
- **Data:** the page's own margins.
- **API and events:** none.
- **UI:** the page; states: wide table.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33300.
- **Acceptance:**
  - [ ] Whole width used.
  - [ ] Columns kept.
  - [ ] Line shown.
  - [ ] Cells kept.
  - [ ] Narrow table fits.
- **Test plan:** unit (table path), manual script (set a wide margin and add a wide table).
- **Sources:** our design.
- **Baseline:** no rule covers a table that needs more width than the margin leaves at commit 37105ab.
- **Arabic and RTL:** Each cell keeps its own direction.

### DSG-33304 What a margin never changes

- **Parent / sub-features:** child of DSG-33300, children DSG-33304.1 (the limits), DSG-33304.2 (the reader), DSG-33304.3 (limits)
- **What it does:** Keeps a margin a choice about space, and never a change to the page's own words, its readers or their own text size.
- **Rules and edge cases:**
  - 1. A margin never changes a block's own words, on the rule in DSG-9300.
  - 2. A margin never changes who can read the page, on the rule in DSG-33304.
  - 3. A margin never changes a reader's own text size, on the rule in `packages/core/src/a11y.ts`.
  - 4. A margin never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A margin never changes the page's own block order, on the rule in DSG-33304.
  - 6. A margin never changes another page the user owns, on the rule in DSG-33304.
  - 7. A margin never changes what the app stores about a reader, on the rule in DSG-33304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any margin.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33300.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Readers kept.
  - [ ] Text size kept.
  - [ ] Search kept.
  - [ ] Order kept.
- **Test plan:** unit (no stored change), manual script (change the margin twice and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a margin never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
