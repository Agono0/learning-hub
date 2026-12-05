# 06.292 Page designer: a block whose own list the user indents a level

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user indents is DSG-21400, a block that holds a list of steps is DSG-15100, and reading order lives in `packages/core/src/a11y.ts`.

### DSG-29200 A block whose own list the user indents a level

- **Parent / sub-features:** child of DSG-15100, children DSG-29200.1 (the indent), DSG-29200.2 (the reader), DSG-29200.3 (limits)
- **What it does:** Puts one list line under the line above it, and never renumbers the lines that follow.
- **Rules and edge cases:**
  - 1. An indented line sits under the line above it as a level of its own, on the rule in DSG-15100.
  - 2. The app never renumbers the lines after an indented one, on the rule in DSG-29204.
  - 3. A reader sees a numbered list keep its own numbers through an indent, on the rule in DSG-29200.
  - 4. The app never turns a numbered list into bullet marks through an indent, on the rule in DSG-29204.
  - 5. A user who indents a line sees the level in the editor at once, on the rule in DSG-29200.
  - 6. The app never indents a line past what the page's own width allows, on the rule in DSG-29201.
  - 7. A reader who hears the list read aloud hears the levels named, on the rule in `packages/core/src/a11y.ts`.
- **Data:** the list's own lines and their levels.
- **API and events:** none.
- **UI:** the block editor; states: line indented.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-15100.
- **Acceptance:**
  - [ ] Line sits under the one above.
  - [ ] Later numbers kept.
  - [ ] Bullet marks kept as they were.
  - [ ] Level shown at once.
  - [ ] Levels named aloud.
- **Test plan:** unit (indent path), manual script (indent a line in a numbered list and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers indenting a list line.
- **Arabic and RTL:** An indented line moves in the direction the list's own text runs.

### DSG-29201 A list indented past the page's own width

- **Parent / sub-features:** child of DSG-29200, children DSG-29201.1 (the deep indent), DSG-29201.2 (the reader), DSG-29201.3 (limits)
- **What it does:** Stops a line at the deepest level the page can show, and never leaves a line squeezed against the page's edge.
- **Rules and edge cases:**
  - 1. A line stops at the deepest level the page's own width allows, on the rule in DSG-29200.
  - 2. The app never squeezes a line against the page's own edge, on the rule in DSG-29204.
  - 3. A user who tries to indent further sees the line stay where it is, on the rule in DSG-29201.
  - 4. The app never cuts the words of a deeply indented line, on the rule in DSG-29201.
  - 5. A reader on a phone sees fewer levels before the words wrap, on the rule in DSG-29202.
  - 6. The app never tells the user the page is too narrow for their list, on the rule in DSG-29204.
  - 7. A user who widens the page sees the deeper level come back, on the rule in DSG-29200.
- **Data:** the list's own lines and their levels.
- **API and events:** none.
- **UI:** the block editor; states: deepest level.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29200.
- **Acceptance:**
  - [ ] Stops at the deepest level.
  - [ ] No squeeze at the edge.
  - [ ] Words whole.
  - [ ] Fewer levels on a phone.
  - [ ] Deeper level back on a wide page.
- **Test plan:** unit (deep path), manual script (indent a line eight levels deep on a narrow page).
- **Sources:** our design.
- **Baseline:** no rule covers a list indented past the page's own width at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.

### DSG-29202 A list a screen reader reads

- **Parent / sub-features:** child of DSG-29200, children DSG-29202.1 (the reading), DSG-29202.2 (the reader), DSG-29202.3 (limits)
- **What it does:** Reads a list's own levels to a reader who cannot see them, and never reads a level as a separate list.
- **Rules and edge cases:**
  - 1. A list reads as one list with its own levels, on the rule in `packages/core/src/a11y.ts`.
  - 2. The app never reads a level as a separate list, on the rule in DSG-29204.
  - 3. A reader hears how many lines sit in each level, on the rule in DSG-29202.
  - 4. The app never reads an indented line before the line above it, on the rule in DSG-29202.
  - 5. A user who adds a level sees the reading order stay as written, on the rule in DSG-29200.
  - 6. The app never reads a level number the user did not write, on the rule in DSG-29204.
  - 7. A reader who jumps between levels hears the line's own words first, on the rule in DSG-29202.
- **Data:** the list's own lines and their levels.
- **API and events:** none.
- **UI:** the block; states: read aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for the list's own reading.
- **Dependencies:** DSG-29200.
- **Acceptance:**
  - [ ] One list with levels.
  - [ ] No separate lists.
  - [ ] Counts per level.
  - [ ] Order as written.
  - [ ] No invented numbers.
- **Test plan:** unit (reading path), manual script (read a three level list with a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers a list read aloud with its levels at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.

### DSG-29203 An indent the user takes back

- **Parent / sub-features:** child of DSG-29200, children DSG-29203.1 (the outdent), DSG-29203.2 (the reader), DSG-29203.3 (limits)
- **What it does:** Moves a line back a level, and never moves the lines that sat under it without the user asking.
- **Rules and edge cases:**
  - 1. Taking an indent back moves only the line the user picked, on the rule in DSG-29200.
  - 2. The app never moves the lines under an outdented one without the user's word, on the rule in DSG-29204.
  - 3. A user who outdents a line sees the lines under it stay where they were, on the rule in DSG-29203.
  - 4. The app never loses a line's own words through an outdent, on the rule in DSG-29203.
  - 5. A reader sees the list with the line back at its earlier level, on the rule in DSG-29200.
  - 6. The app never counts an outdent as a deletion, on the rule in DSG-29204.
  - 7. A user who indents the line again sees the same level it had, on the rule in DSG-29200.
- **Data:** the list's own lines and their levels.
- **API and events:** none.
- **UI:** the block editor; states: outdented.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29200.
- **Acceptance:**
  - [ ] Only the picked line moves.
  - [ ] Lines under it stay.
  - [ ] Words kept.
  - [ ] Level shown.
  - [ ] Not a deletion.
- **Test plan:** unit (outdent path), manual script (outdent a line with two lines under it).
- **Sources:** our design.
- **Baseline:** no rule covers an indent the user takes back at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.

### DSG-29204 What an indent never changes

- **Parent / sub-features:** child of DSG-29200, children DSG-29204.1 (the limits), DSG-29204.2 (the reader), DSG-29204.3 (limits)
- **What it does:** Keeps an indent a matter of which level a line sits at, and never a change to its own words or the block around it.
- **Rules and edge cases:**
  - 1. An indent never changes a line's own words, on the rule in DSG-3400.
  - 2. An indent never changes the number of lines in the list, on the rule in DSG-29204.
  - 3. An indent never changes the block's own kind from a list to something else, on the rule in DSG-8800.
  - 4. An indent never changes what a search finds in the block, on the rule in DSG-27900.
  - 5. An indent never changes the block's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. An indent never changes another block's own data, on the rule in DSG-29204.
  - 7. An indent never changes what a printed copy shows beyond the level, on the rule in DSG-24300.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any indent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29200.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Line count kept.
  - [ ] Block kind kept.
  - [ ] Search unchanged.
  - [ ] Print matches the level.
- **Test plan:** unit (no stored change beyond the level), manual script (indent and outdent and compare the block).
- **Sources:** our design.
- **Baseline:** no rule covers what an indent never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the list's own text.
