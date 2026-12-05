# 06.151 Page designer: a block that holds a list of steps

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block model is DSG-4000 and the checklist block is DSG-9700. Blocks are stored through `packages/db/src/repos/canvas.ts` and moving a block is DSG-12200.

### DSG-15100 A block that holds a list of steps

- **Parent / sub-features:** child of DSG-4000, children DSG-15100.1 (the steps), DSG-15100.2 (the numbers), DSG-15100.3 (limits)
- **What it does:** Adds a block that keeps an ordered list of short steps, with each step numbered by its place.
- **Rules and edge cases:**
  - 1. A new steps block starts with one empty step and the app never starts it with five.
  - 2. The app numbers the steps from one in their order and the app never keeps a number the user typed.
  - 3. A step added in the middle renumbers the steps after it and the app never leaves a gap in the numbers.
  - 4. A step removed renumbers the rest and the app never keeps the removed step's number.
  - 5. The app never nests one steps block inside another and never indents a step under another.
  - 6. The block sits in the page like any other block and moves with the arrow keys, on the rule in DSG-12200.
  - 7. The app never shows a line about a steps block with one step.
- **Data:** blocks.kind `steps`, blocks.body json holding an array of strings, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the body; emits `block.updated`.
- **UI:** the block kind picker carries a steps entry; states: one step, several steps, step removed.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-9700, DSG-12200.
- **Acceptance:**
  - [ ] Starts with one step.
  - [ ] Numbers from one.
  - [ ] Renumber after an insert.
  - [ ] Renumber after a removal.
  - [ ] No nesting.
- **Test plan:** unit (numbering), UI (placing the block), manual script (add a step in the middle).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no steps kind and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** The numbers use Arabic numerals under the numbers research file and the step's text follows the page's direction.

### DSG-15101 A step the user marks as done

- **Parent / sub-features:** child of DSG-15100, children DSG-15101.1 (the mark), DSG-15101.2 (the page), DSG-15101.3 (limits)
- **What it does:** Lets the user tick a step off as done without the app renumbering the list under them.
- **Rules and edge cases:**
  - 1. A step marked done keeps its number and the app never renumbers a list because a step is done.
  - 2. The app draws a done step with the page's own struck text and the app never hides the step.
  - 3. The app never removes a done step and never moves it to the end of the list.
  - 4. The app keeps the mark with the step and shows it again the next time the page is opened.
  - 5. The app never marks a step done on its own and never marks one because the user read past it.
  - 6. The app never counts done steps in anything the user sees outside the block.
  - 7. The app never shows a line after a step is marked.
- **Data:** blocks.body json, each step carrying its own done flag, migration 040.
- **API and events:** PATCH `/api/blocks/:id`.
- **UI:** the steps block; states: open step, done step.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15100, DSG-9700.
- **Acceptance:**
  - [ ] Number kept.
  - [ ] Done step shown struck.
  - [ ] Not removed or moved.
  - [ ] Mark kept on reopen.
  - [ ] No line shown.
- **Test plan:** unit (done flag round trip), UI (tick a step), manual script (mark two steps, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no steps block exists at commit 37105ab.
- **Arabic and RTL:** A done step's strike runs with the text in both directions and the number sits on the page's own side.

### DSG-15102 A step whose text runs long

- **Parent / sub-features:** child of DSG-15100, children DSG-15102.1 (the wrap), DSG-15102.2 (the number), DSG-15102.3 (limits)
- **What it does:** Keeps a long step readable with its number still beside it.
- **Rules and edge cases:**
  - 1. A step's text wraps inside the block and the app never cuts it at the block's edge.
  - 2. The wrapped text lines up after the number and the app never puts the second line under the number.
  - 3. The app never shrinks a step's text to make it fit on one line.
  - 4. The app never splits one long step into two steps.
  - 5. A step with no text keeps its number and its height and the app never collapses it.
  - 6. The app never shows a line about a long step.
  - 7. A block with many long steps keeps the page's width and the app never widens the block.
- **Data:** none.
- **API and events:** none.
- **UI:** the steps block; states: short step, wrapped step, empty step.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-15100, DSG-15101.
- **Acceptance:**
  - [ ] Text wraps.
  - [ ] Lines line up after the number.
  - [ ] Text size kept.
  - [ ] No split into two steps.
  - [ ] Empty step keeps its height.
- **Test plan:** unit (wrap maths), visual check with a long step, manual script (paste a long sentence into a step).
- **Sources:** our design.
- **Baseline:** `[ ]` no steps block exists at commit 37105ab.
- **Arabic and RTL:** The number sits on the right of the text in a right to left page and the wrapped lines line up under it there.

### DSG-15103 A steps block in a page's printout

- **Parent / sub-features:** child of DSG-15100, children DSG-15103.1 (the print), DSG-15103.2 (the marks), DSG-15103.3 (limits)
- **What it does:** Prints the steps with their numbers and their done marks as the page shows them.
- **Rules and edge cases:**
  - 1. A printed steps block keeps its numbers and the app never renumbers a printout.
  - 2. A done step prints with its strike and the app never prints it without the mark.
  - 3. The app never prints the control that marks a step.
  - 4. A block split across two sheets keeps the steps in order and the app never repeats a step.
  - 5. The app never prints a step's number twice, on the rule in DSG-9500.
  - 6. The app never prints an empty step as a blank line with a number.
  - 7. The app never shows a line about a printed steps block.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: steps printed, two sheets.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-15100, DSG-15101, DSG-9500.
- **Acceptance:**
  - [ ] Numbers kept.
  - [ ] Done marks printed.
  - [ ] No control printed.
  - [ ] Order kept across sheets.
  - [ ] Empty steps left out.
- **Test plan:** unit (print lines), manual script (print a page with a long steps block).
- **Sources:** our design.
- **Baseline:** `[ ]` no steps block exists at commit 37105ab.
- **Arabic and RTL:** A printed step's number follows the page's direction and uses the page's own numerals.

### DSG-15104 What a steps block never does

- **Parent / sub-features:** child of DSG-15100, children DSG-15104.1 (no task), DSG-15104.2 (no report), DSG-15104.3 (limits)
- **What it does:** Keeps a steps block text on a page and never a task list the app tracks.
- **Rules and edge cases:**
  - 1. The app never turns a step into a task and never shows a step in the task list.
  - 2. The app never reminds the user about a step and never sends a notification.
  - 3. The app never counts done steps across pages.
  - 4. The app never reports a step or its mark to a service, including the model features.
  - 5. The app never tells another person which steps the user marked.
  - 6. The app never reorders the steps on its own and never moves a done one.
  - 7. The help states in one sentence that a steps block holds an ordered list of short steps.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15100, DSG-9700.
- **Acceptance:**
  - [ ] No task created.
  - [ ] No reminder.
  - [ ] Nothing reported.
  - [ ] Order kept.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no task path reads a steps block, manual script (mark a step, look at the task list).
- **Sources:** our design.
- **Baseline:** `[ ]` no steps block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
