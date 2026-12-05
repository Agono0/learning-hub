# 06.217 Page designer: a page whose numbering restarts

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A numbered page printed is DSG-19802, a block's own count of words is DSG-16100, and a block's settings live in `packages/db/src/repos/canvas.ts`.

### DSG-21700 A page whose numbering restarts

- **Parent / sub-features:** child of DSG-19802, children DSG-21700.1 (the numbering), DSG-21700.2 (the reader), DSG-21700.3 (limits)
- **What it does:** Lets a page start its numbering again at a point the user picks, and never leaves two blocks with the same number in one run.
- **Rules and edge cases:**
  - 1. A restart begins at one and the app never continues the numbers from the run above it.
  - 2. The restart belongs to the page's own content and every reader sees the same numbers.
  - 3. The app never renumbers a run the user did not restart.
  - 4. A block inserted above a restart changes the numbers above it and the app never changes the ones below.
  - 5. The app never stores a number as text inside the block and keeps it as the run's own setting.
  - 6. A restart under a heading belongs to that heading's own run, on the rule in DSG-21701.
  - 7. The app never shows the restart as a change in the page's own history, on the rule in DSG-4300.
- **Data:** the page's own numbering settings.
- **API and events:** none.
- **UI:** the page; states: one run, two runs.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's numbering.
- **Dependencies:** DSG-19802.
- **Acceptance:**
  - [ ] Restart at one.
  - [ ] Same for every reader.
  - [ ] Other runs unchanged.
  - [ ] Numbers below kept.
  - [ ] Nothing in history.
- **Test plan:** unit (numbering restart), manual script (restart numbering halfway down a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's numbering at commit 37105ab and no rule covers a restart.
- **Arabic and RTL:** Numbers stay in Latin digits and sit on the side the page's direction begins at.

### DSG-21701 Numbering that restarts under a heading

- **Parent / sub-features:** child of DSG-21700, children DSG-21701.1 (the heading), DSG-21701.2 (the reader), DSG-21701.3 (limits)
- **What it does:** Keeps each heading's own run counted from one, and never lets a heading's run count into the next one.
- **Rules and edge cases:**
  - 1. A heading that starts a new run numbers its blocks from one, on the rule in DSG-14500.
  - 2. The app never counts a block from one heading's run into the next.
  - 3. A heading the user moves takes its run with it and the app never leaves the numbers behind.
  - 4. The app never renumbers a run whose heading was removed and keeps its blocks' own order.
  - 5. A run under a heading the user collapses keeps its numbers, on the rule in DSG-21102.
  - 6. The app never shows a heading's own run number in the page's outline.
  - 7. A heading with one block under it shows that block as one.
- **Data:** the page's own numbering.
- **API and events:** none.
- **UI:** the page; states: runs under headings.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's numbering and blocks.
- **Dependencies:** DSG-21700.
- **Acceptance:**
  - [ ] Run starts at one.
  - [ ] Runs kept apart.
  - [ ] Move takes the run.
  - [ ] Order kept.
  - [ ] Outline unchanged.
- **Test plan:** unit (runs under headings), manual script (add two headings each with a list).
- **Sources:** our design.
- **Baseline:** no rule covers numbering under a heading at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21702 A page that numbers again after a block moves

- **Parent / sub-features:** child of DSG-21700, children DSG-21702.1 (the move), DSG-21702.2 (the reader), DSG-21702.3 (limits)
- **What it does:** Renumbers a run when a block moves inside it, and never carries a number across a restart.
- **Rules and edge cases:**
  - 1. A block moved inside a run takes its place in the numbers and the app never keeps its old number.
  - 2. A block moved from one run to another takes a number in the run it lands in and the app never keeps the old one, on the rule in DSG-14900.
  - 3. The app never moves a restart with a block the user drags past it.
  - 4. A block moved out of a run leaves the numbers below it one lower.
  - 5. The app never renumbers a run the user did not touch.
  - 6. A move the user undoes puts every number back as it was, on the rule in DSG-11204.
  - 7. The app never shows a reader two blocks with the same number while a move is being saved, on the rule in DSG-14903.
- **Data:** the page's own numbering.
- **API and events:** none.
- **UI:** the page; states: after a move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's numbering and blocks.
- **Dependencies:** DSG-21700.
- **Acceptance:**
  - [ ] Numbers follow the move.
  - [ ] No old number kept.
  - [ ] Restart not moved.
  - [ ] Other runs unchanged.
  - [ ] Undo restores numbers.
- **Test plan:** unit (renumber after a move), manual script (drag a numbered block past a restart).
- **Sources:** our design.
- **Baseline:** no rule covers renumbering after a move at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21703 Restarting numbering in a printout

- **Parent / sub-features:** child of DSG-21700, children DSG-21703.1 (the printout), DSG-21703.2 (the reader), DSG-21703.3 (limits)
- **What it does:** Keeps a restart where the page has it when the page is printed, and never restarts the numbering again at a page break.
- **Rules and edge cases:**
  - 1. A printed page shows the same numbers as the page on screen, on the rule in DSG-19802.
  - 2. The app never restarts a run at a printed page's own break.
  - 3. The app never prints a block's own number as part of its text.
  - 4. A run that spans two printed pages keeps counting across them.
  - 5. The app never prints a restart the reader did not make, on the rule in DSG-21700.
  - 6. A page printed on another paper size keeps the same numbers, on the rule in DSG-17700.
  - 7. The app never prints a heading's run number beside the heading.
- **Data:** the page's own numbering.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's numbering; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-21700.
- **Acceptance:**
  - [ ] Numbers match the screen.
  - [ ] No restart at a break.
  - [ ] Counts across pages.
  - [ ] Paper size free.
  - [ ] No heading number.
- **Test plan:** unit (print numbering), manual script (print a page whose run crosses a page break).
- **Sources:** our design.
- **Baseline:** no rule covers numbering in a printout at commit 37105ab.
- **Arabic and RTL:** Numbers keep their place for the page's direction.

### DSG-21704 A reader who sees two blocks numbered one

- **Parent / sub-features:** child of DSG-21700, children DSG-21704.1 (the reader), DSG-21704.2 (the page), DSG-21704.3 (limits)
- **What it does:** Keeps two runs from looking like one run with a mistake, and never hides a restart from a reader.
- **Rules and edge cases:**
  - 1. A reader sees a visible break where a run restarts and the app never shows the new number as a continuation.
  - 2. The app never adds a note explaining the restart.
  - 3. A reader who copies the page copies the numbers as they read them.
  - 4. The app never renumbers a run to avoid two blocks with the same number.
  - 5. A search inside the page finds a block by its own words and the app never finds it by its number, on the rule in DSG-21101.
  - 6. The app never shows a reader a count of runs on the page.
  - 7. A guest sees the same restart, on the rule in DSG-21503.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: two runs.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's numbering.
- **Dependencies:** DSG-21700.
- **Acceptance:**
  - [ ] Break visible.
  - [ ] No note added.
  - [ ] Copy matches.
  - [ ] Nothing renumbered.
  - [ ] Guest sees it.
- **Test plan:** unit (two runs shown), manual script (read a page with two numbered runs).
- **Sources:** our design.
- **Baseline:** no rule covers a reader seeing two runs numbered from one at commit 37105ab.
- **Arabic and RTL:** Direction independent.
