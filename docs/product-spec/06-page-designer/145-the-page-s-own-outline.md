# 06.145 Page designer: the page's own outline

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own heading is DSG-10700 and navigation inside a page is DSG-1600. Blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-14500 An outline of a page's headings

- **Parent / sub-features:** child of DSG-1600, children DSG-14500.1 (the list), DSG-14500.2 (a line), DSG-14500.3 (limits)
- **What it does:** Lists the page's own headings in one panel so a reader can see the shape of a long page and jump to a part.
- **Rules and edge cases:**
  - 1. An outline lists the headings a page holds in their page order and the app never sorts them by their text.
  - 2. Each line shows the heading's own text and its depth and the app never adds a line for a block without a heading.
  - 3. A page with one heading shows one line and the app never hides the panel for a short page.
  - 4. The app never invents a heading from a block's first words and never lists a plain block.
  - 5. The outline changes as the user edits a heading and the app never waits for a save.
  - 6. The app never shows the outline in a printout or an export, on the rule in DSG-9500.
  - 7. The app never shows a line about the outline being empty.
- **Data:** none; the outline is read from the page's blocks.
- **API and events:** none.
- **UI:** the page body with a side panel; states: headings listed, no headings, panel closed.
- **Repo placement:** core page module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-1600, DSG-10700, DSG-9500.
- **Acceptance:**
  - [ ] Headings in page order.
  - [ ] Depth shown.
  - [ ] One line per heading.
  - [ ] No invented heading.
  - [ ] Not printed.
- **Test plan:** unit (outline from blocks), UI (edit a heading and watch the panel), manual script (print a page with an outline).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores blocks at commit 37105ab and no outline of a page's headings exists.
- **Arabic and RTL:** The panel sits on the right in a right to left page and a Latin heading keeps its own direction in the list.

### DSG-14501 A line of the outline pressed

- **Parent / sub-features:** child of DSG-14500, children DSG-14501.1 (the jump), DSG-14501.2 (the mark), DSG-14501.3 (limits)
- **What it does:** Moves the reader to the heading they pressed without losing their place in the page's own history.
- **Rules and edge cases:**
  - 1. A line pressed moves the page to that heading and the app never reloads the page.
  - 2. The app marks the line for the heading the reader is at and the app never marks two lines.
  - 3. The app never moves the reader to a heading that no longer exists and never lands them at the top.
  - 4. A jump from the outline leaves the back control able to return the reader to where they were, on the rule in DSG-13300.
  - 5. The app never opens a block for editing from the outline.
  - 6. The app never shows a line after a jump.
  - 7. A line pressed with the keyboard moves the reader the same way and the app never needs a mouse.
- **Data:** none.
- **API and events:** none.
- **UI:** the outline panel; states: line marked, line pressed, heading gone.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14500, DSG-13300.
- **Acceptance:**
  - [ ] Reader moves to the heading.
  - [ ] One line marked.
  - [ ] No reload.
  - [ ] Back returns to the place.
  - [ ] Keyboard works.
- **Test plan:** UI (press a line, press back), manual script (delete a heading, then press its old line).
- **Sources:** our design.
- **Baseline:** `[ ]` no outline exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14502 An outline on a small screen

- **Parent / sub-features:** child of DSG-14500, children DSG-14502.1 (the panel), DSG-14502.2 (the page), DSG-14502.3 (limits)
- **What it does:** Keeps the outline out of the way on a narrow screen while still one press from the reader.
- **Rules and edge cases:**
  - 1. An outline on a narrow screen opens over the page when the reader asks and the app never keeps it open beside the page.
  - 2. The app closes the panel when a line is pressed and the app never leaves it covering the heading.
  - 3. The app never shows the panel on a page with no headings.
  - 4. The app never narrows the page's own column to make room for the panel.
  - 5. A reader who rotates the device keeps the panel closed unless they opened it, on the rule in DSG-14700.
  - 6. The app never shows a line about the panel closing.
  - 7. The panel's control sits in the page's own bar and the app never adds a second bar.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body on a narrow screen; states: panel closed, open over the page.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14500, DSG-14700.
- **Acceptance:**
  - [ ] Panel opens over the page.
  - [ ] Closes on a press.
  - [ ] Hidden with no headings.
  - [ ] Column not narrowed.
  - [ ] One bar only.
- **Test plan:** UI (narrow window), visual check of the panel over a page, manual script (open the panel, press a line).
- **Sources:** our design.
- **Baseline:** `[ ]` no outline exists at commit 37105ab.
- **Arabic and RTL:** The panel opens from the same side as the page's own bar in each direction.

### DSG-14503 An outline of a page with many headings

- **Parent / sub-features:** child of DSG-14500, children DSG-14503.1 (the list), DSG-14503.2 (a deep heading), DSG-14503.3 (limits)
- **What it does:** Keeps a long outline readable, so a page with forty headings still shows the shape of it.
- **Rules and edge cases:**
  - 1. An outline of a page with many headings shows every heading and the app never cuts the list short.
  - 2. The app shows a heading's depth by its own indentation and the app never needs a colour to show it.
  - 3. A heading deeper than the app's own four levels, proposal, shows at the deepest level and the app never hides it.
  - 4. The app never collapses a group of headings on its own and the reader collapses one with a control.
  - 5. A collapsed group keeps its lines when the reader opens it and the app never forgets the state while the page is open.
  - 6. The app never shows a count of headings in the panel.
  - 7. The app never shows a line about a long outline.
- **Data:** none.
- **API and events:** none.
- **UI:** the outline panel; states: long list, collapsed group, deepest level.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14500, DSG-14501.
- **Acceptance:**
  - [ ] Every heading listed.
  - [ ] Depth by indentation.
  - [ ] Deep headings shown.
  - [ ] Collapse by a control only.
  - [ ] State kept while open.
- **Test plan:** unit (depth clamp), UI (collapse and expand), visual check with forty headings.
- **Sources:** our design.
- **Baseline:** `[ ]` no outline exists at commit 37105ab.
- **Arabic and RTL:** Indentation follows the panel's direction and the app never indents from the left in a right to left page.

### DSG-14504 What an outline never does

- **Parent / sub-features:** child of DSG-14500, children DSG-14504.1 (no edit), DSG-14504.2 (no report), DSG-14504.3 (limits)
- **What it does:** Keeps the outline a reading aid and never a second place to change a page or a record of what the reader read.
- **Rules and edge cases:**
  - 1. The app never renames a heading from the outline and never reorders a page from it.
  - 2. The app never deletes a block from the outline.
  - 3. The app never reports which headings a reader opened and never counts jumps.
  - 4. The app never sends a page's headings to a service, including the model features.
  - 5. The app never tells another person which part of a page the user read.
  - 6. The app never keeps a reader's place after the page is closed.
  - 7. The help states in one sentence that the outline lists a page's headings.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] No edit from the outline.
  - [ ] No delete from it.
  - [ ] Nothing reported.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes headings, manual script (try to rename from the panel).
- **Sources:** our design.
- **Baseline:** `[ ]` no outline exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
