# 06.206 Page designer: a block that holds a chart

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block kinds are DSG-8800 and the page's own blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-20600 A block that holds a chart

- **Parent / sub-features:** child of DSG-8800, children DSG-20600.1 (the chart), DSG-20600.2 (the reader), DSG-20600.3 (limits)
- **What it does:** Draws a chart from numbers the user typed into the block, and never reads numbers from anywhere the user did not put them.
- **Rules and edge cases:**
  - 1. The chart draws the numbers the user typed and the app never fills a gap with a zero.
  - 2. The app never reads numbers from another block, a page or the user's own records.
  - 3. A chart with one number draws as a single mark and the app never invents a second point to make a line.
  - 4. The app never rounds a number the user typed to make the chart tidier.
  - 5. A number the user typed in another script is read as that number and the app never misreads it as Latin digits.
  - 6. The app never labels an axis with words the user did not type.
  - 7. The chart keeps the block's own width and the app never scrolls a chart sideways.
- **Data:** the numbers the user typed.
- **API and events:** none.
- **UI:** the chart block; states: numbers, no numbers.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-8800.
- **Acceptance:**
  - [ ] Only typed numbers.
  - [ ] No gap filled.
  - [ ] One point drawn.
  - [ ] Nothing rounded.
  - [ ] No invented labels.
- **Test plan:** unit (chart from typed numbers), manual script (type a chart's numbers and read it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's data at commit 37105ab and no rule covers a chart.
- **Arabic and RTL:** The chart's labels keep their own direction and its numbers follow the reader's setting.

### DSG-20601 A chart whose numbers change

- **Parent / sub-features:** child of DSG-20600, children DSG-20601.1 (the change), DSG-20601.2 (the reader), DSG-20601.3 (limits)
- **What it does:** Redraws a chart when the user changes one of its numbers, and never leaves the old shape beside the new one.
- **Rules and edge cases:**
  - 1. The chart redraws from the numbers as they are and the app never keeps the old shape behind the new one.
  - 2. The app never animates the change and never draws the shape twice.
  - 3. A number the user removes takes its own mark away and the app never leaves an empty slot.
  - 4. A change the user makes while a guest is reading shows on the guest's next load and the app never pushes it into their page, on the rule in DSG-20302.
  - 5. The app never changes the chart's own kind when the numbers change.
  - 6. The app never rescales the chart's own axis in a way that hides a change the user made.
  - 7. The change is one step the user can undo, and the app puts the old shape back with it.
- **Data:** the numbers the user typed.
- **API and events:** none.
- **UI:** the chart block; states: before, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-20600.
- **Acceptance:**
  - [ ] Redrawn once.
  - [ ] No animation.
  - [ ] Removed number gone.
  - [ ] Kind unchanged.
  - [ ] Undo restores.
- **Test plan:** unit (redraw after a change), manual script (change a chart's numbers and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a chart whose numbers change at commit 37105ab; the block's data is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20602 A chart a guest reads

- **Parent / sub-features:** child of DSG-20600, children DSG-20602.1 (the guest), DSG-20602.2 (the chart), DSG-20602.3 (limits)
- **What it does:** Draws a chart for a guest without letting them change its numbers, and never shows them a chart that is not drawn yet.
- **Rules and edge cases:**
  - 1. A guest sees the chart as it stands and the app never shows them the numbers as an editor.
  - 2. A guest cannot change a number and the app never shows them a field they cannot use, on the rule in DSG-4200.
  - 3. A chart the owner has not finished shows the guest the last saved shape and the app never shows an empty frame.
  - 4. The app never sends a guest a chart as a picture and never makes them load one.
  - 5. The app never shows a guest the chart's own numbers if the owner hid them.
  - 6. A guest who prints the page prints the chart as they saw it, on the rule in DSG-19503.
  - 7. The app never tells the owner that a guest looked at a chart.
- **Data:** the numbers the user typed.
- **API and events:** none.
- **UI:** the guest view; states: chart shown.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's own data; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20600, DSG-4200.
- **Acceptance:**
  - [ ] Chart drawn.
  - [ ] No editing field.
  - [ ] Last saved shape.
  - [ ] Nothing to load.
  - [ ] Nothing reported.
- **Test plan:** unit (guest render), manual script (open a guest link to a page with a chart).
- **Sources:** our design.
- **Baseline:** no rule covers a chart in a guest view at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** The chart's labels keep their own direction for a guest.

### DSG-20603 A chart printed

- **Parent / sub-features:** child of DSG-20600, children DSG-20603.1 (the print), DSG-20603.2 (the paper), DSG-20603.3 (limits)
- **What it does:** Prints a chart at the page's own width without losing its labels or its smallest marks.
- **Rules and edge cases:**
  - 1. The printed chart keeps the labels the screen shows and the app never drops one to save room.
  - 2. The app never prints a chart smaller than the block that holds it, on the rule in DSG-17700.
  - 3. A chart with a very small mark prints that mark and the app never rounds it away.
  - 4. The app never turns a chart into a table on paper.
  - 5. The app never prints a chart in colours the paper cannot show and keeps its marks apart by shape.
  - 6. The chart's own numbers are printed in the reader's own digits.
  - 7. The app prints the same chart twice the same way.
- **Data:** none beyond the block.
- **API and events:** none.
- **UI:** the print output; states: one sheet.
- **Repo placement:** `apps/web/app/globals.css` for the print rules; db repo `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-20600.
- **Acceptance:**
  - [ ] Labels kept.
  - [ ] Size kept.
  - [ ] Small marks kept.
  - [ ] No table.
  - [ ] Marks told apart.
- **Test plan:** manual script (print a page with a chart), unit (label fitting).
- **Sources:** our design.
- **Baseline:** `apps/web/app/globals.css` holds the print rules at commit 37105ab and no rule covers a chart.
- **Arabic and RTL:** The printed chart keeps its labels' own direction.

### DSG-20604 A chart with no data

- **Parent / sub-features:** child of DSG-20600, children DSG-20604.1 (the empty chart), DSG-20604.2 (the user), DSG-20604.3 (limits)
- **What it does:** Draws a block that says it holds a chart and has no numbers yet, without drawing an axis that means nothing.
- **Rules and edge cases:**
  - 1. A chart block with no numbers shows the user a plain frame and the app never draws an axis.
  - 2. The app never draws a zero line for a chart with no numbers.
  - 3. The app never shows a guest a chart block with no numbers.
  - 4. The app never fills the chart with sample numbers the user did not type.
  - 5. A chart whose numbers the user clears goes back to the plain frame and the app never keeps the last shape.
  - 6. The app never prints an empty chart block, on the rule in DSG-20603.
  - 7. The app never counts an empty chart in the page's own word count, on the rule in DSG-16100.
- **Data:** none.
- **API and events:** none.
- **UI:** the chart block; states: empty, drawn.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-20600.
- **Acceptance:**
  - [ ] Plain frame.
  - [ ] No axis.
  - [ ] Nothing for a guest.
  - [ ] No sample data.
  - [ ] Cleared back to the frame.
- **Test plan:** unit (empty chart render), manual script (add a chart block and read it before typing numbers).
- **Sources:** our design.
- **Baseline:** no rule covers an empty chart block at commit 37105ab; the block's data is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.
