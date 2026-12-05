# 06.381 Page designer: a chart the user draws from a table

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose numbers the user adds up is DSG-34600, a table the user filters down is DSG-35600, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38100 A chart the user draws from a table

- **Parent / sub-features:** child of DSG-34600, children DSG-38100.1 (the chart), DSG-38100.2 (the user), DSG-38100.3 (limits)
- **What it does:** Draws a chart from a table's own values, and never changes the table to make the chart look better.
- **Rules and edge cases:**
  - 1. A chart draws from a table's own values, on the rule in DSG-34600.
  - 2. The app never changes the table to make a chart look better, on the rule in DSG-38104.
  - 3. A user who draws one sees which columns it uses, on the rule in DSG-38100.
  - 4. The app never changes the table's own values for the chart, on the rule in DSG-38100.
  - 5. A reader who looks sees the chart beside the table, on the rule in DSG-38102.
  - 6. The app never counts the chart as a second table, on the rule in DSG-38104.
  - 7. A user who changes the table sees the chart redraw, on the rule in DSG-38101.
- **Data:** the table's own values.
- **API and events:** none.
- **UI:** the block editor; states: chart drawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34600.
- **Acceptance:**
  - [ ] Chart draws.
  - [ ] Table untouched.
  - [ ] Columns named.
  - [ ] Values kept.
  - [ ] Redraw works.
- **Test plan:** unit (chart path), manual script (draw a chart from a five row table).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a chart drawn from a table.
- **Arabic and RTL:** The chart's own axis labels read in the reader's direction.

### DSG-38101 A table with a row that has no value

- **Parent / sub-features:** child of DSG-38100, children DSG-38101.1 (the gap), DSG-38101.2 (the user), DSG-38101.3 (limits)
- **What it does:** Says plainly when a chart leaves out a row with no value, and never draws an empty row as a zero.
- **Rules and edge cases:**
  - 1. A row with no value is left out and named, on the rule in DSG-34600.
  - 2. The app never draws a missing value as a zero, on the rule in DSG-38104.
  - 3. A user who looks sees which rows were left out, on the rule in DSG-38101.
  - 4. The app never changes the table's own empty cell, on the rule in DSG-38101.
  - 5. A reader who looks sees the chart with a plain note, on the rule in DSG-38100.
  - 6. The app never counts the gap as a fault in the user, on the rule in DSG-38104.
  - 7. A user who fills the cell sees the row appear, on the rule in DSG-38101.
- **Data:** the table's own values.
- **API and events:** none.
- **UI:** the block editor; states: row left out.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38100.
- **Acceptance:**
  - [ ] Row left out.
  - [ ] Nothing drawn as zero.
  - [ ] Rows named.
  - [ ] Cells kept.
  - [ ] Filling works.
- **Test plan:** unit (gap path), manual script (clear a cell and redraw the chart).
- **Sources:** our design.
- **Baseline:** no rule covers a row with no value in a chart at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38102 A chart a reader reads with a screen reader

- **Parent / sub-features:** child of DSG-38100, children DSG-38102.1 (the reader), DSG-38102.2 (the reader), DSG-38102.3 (limits)
- **What it does:** Gives a chart a plain sentence a screen reader can read, and never leaves a reader with a shape and no words.
- **Rules and edge cases:**
  - 1. A chart carries a plain sentence for a screen reader, on the rule in DSG-35800.
  - 2. The app never leaves a reader with a shape and no words, on the rule in DSG-38104.
  - 3. A reader who hears it gets the highest and lowest named, on the rule in DSG-38102.
  - 4. The app never changes the table's own values for the sentence, on the rule in DSG-38102.
  - 5. A reader who moves on hears the table below, on the rule in DSG-38100.
  - 6. The app never counts the sentence as a caption, on the rule in DSG-38104.
  - 7. A user who writes their own sentence sees it read instead, on the rule in DSG-38102.
- **Data:** the table's own values.
- **API and events:** none.
- **UI:** the page; states: chart described.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-38100.
- **Acceptance:**
  - [ ] Sentence present.
  - [ ] Nothing shapeless.
  - [ ] High and low named.
  - [ ] Values kept.
  - [ ] Own sentence works.
- **Test plan:** unit (reader path), manual script (read a chart page with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` covers reader state at commit 37105ab and no rule covers a chart read aloud.
- **Arabic and RTL:** The sentence is read in the reader's own language.

### DSG-38103 A chart on a printed sheet

- **Parent / sub-features:** child of DSG-38100, children DSG-38103.1 (the print), DSG-38103.2 (the user), DSG-38103.3 (limits)
- **What it does:** Prints a chart at a size a reader can read, and never prints it half off the sheet.
- **Rules and edge cases:**
  - 1. A chart prints at a readable size, on the rule in DSG-32700.
  - 2. The app never prints a chart half off the sheet, on the rule in DSG-38104.
  - 3. A user who prints sees the chart's own size named, on the rule in DSG-38103.
  - 4. The app never changes the table's own values for the sheet, on the rule in DSG-38103.
  - 5. A reader who reads the sheet sees the chart whole, on the rule in DSG-38100.
  - 6. The app never counts the chart as a picture the user cropped, on the rule in DSG-38104.
  - 7. A user who keeps the chart off the sheet sees the table alone, on the rule in DSG-38103.
- **Data:** the table's own values.
- **API and events:** none.
- **UI:** the print preview; states: chart printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38100.
- **Acceptance:**
  - [ ] Readable size.
  - [ ] Nothing off the sheet.
  - [ ] Size named.
  - [ ] Values kept.
  - [ ] Leaving it off works.
- **Test plan:** unit (print path), manual script (print a page with a wide chart).
- **Sources:** our design.
- **Baseline:** no rule covers a chart on a printed sheet at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38104 What a chart never changes

- **Parent / sub-features:** child of DSG-38100, children DSG-38104.1 (the limits), DSG-38104.2 (the reader), DSG-38104.3 (limits)
- **What it does:** Keeps a chart a picture of a table, and never a change to the table, the page or a reader's own filter.
- **Rules and edge cases:**
  - 1. A chart never changes the table's own values, on the rule in DSG-38104.
  - 2. A chart never changes the table's own filter, on the rule in DSG-35600.
  - 3. A chart never changes the page's own words, on the rule in DSG-38104.
  - 4. A chart never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A chart never changes another block's own values, on the rule in DSG-38104.
  - 6. A chart never changes what a reader's own search finds, on the rule in DSG-38104.
  - 7. A chart never changes the page's own name, on the rule in DSG-38104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any chart.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38100.
- **Acceptance:**
  - [ ] Values kept.
  - [ ] Filter kept.
  - [ ] Words kept.
  - [ ] Other blocks kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (draw a chart and compare the table).
- **Sources:** our design.
- **Baseline:** no rule covers what a chart never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
