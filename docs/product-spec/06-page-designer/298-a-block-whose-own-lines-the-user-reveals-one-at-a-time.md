# 06.298 Page designer: a block whose own lines the user reveals one at a time

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user collapses is DSG-21100, text hidden behind a spoiler is DSG-24800, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29800 A block whose own lines the user reveals one at a time

- **Parent / sub-features:** child of DSG-24800, children DSG-29800.1 (the reveal), DSG-29800.2 (the reader), DSG-29800.3 (limits)
- **What it does:** Shows a reader one line of a block at a time as they ask for the next, and never hides the rest of the page behind it.
- **Rules and edge cases:**
  - 1. A reveal block shows its first line and a way to ask for the next, on the rule in DSG-24800.
  - 2. The app never hides the rest of the page behind a reveal, on the rule in DSG-29804.
  - 3. A reader who asks for the next line sees the one before it stay, on the rule in DSG-29800.
  - 4. The app never reveals a line the reader did not ask for, on the rule in DSG-29804.
  - 5. A user who writes a reveal block sees the lines in the order they wrote them, on the rule in DSG-29800.
  - 6. The app never counts a revealed line as a block of its own, on the rule in DSG-29804.
  - 7. A reader who reaches the last line sees a plain mark that there is no more, on the rule in DSG-29802.
- **Data:** the block's own lines and their order.
- **API and events:** none.
- **UI:** the block for a reader; states: revealing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-24800.
- **Acceptance:**
  - [ ] First line shown.
  - [ ] Page not hidden.
  - [ ] Earlier lines stay.
  - [ ] Nothing revealed unasked.
  - [ ] End marked.
- **Test plan:** unit (reveal path), manual script (open a reveal block and ask for each line).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers revealing lines one at a time.
- **Arabic and RTL:** Lines reveal in the direction the block's own text runs.

### DSG-29801 A reveal block read aloud

- **Parent / sub-features:** child of DSG-29800, children DSG-29801.1 (the reading), DSG-29801.2 (the reader), DSG-29801.3 (limits)
- **What it does:** Reads only the lines a reader has revealed, and never reads the ones still hidden.
- **Rules and edge cases:**
  - 1. A reader hears the revealed lines and nothing after them, on the rule in `packages/core/src/a11y.ts`.
  - 2. The app never reads a line the reader has not revealed, on the rule in DSG-29804.
  - 3. A reader who reveals the next line hears it read once, on the rule in DSG-29801.
  - 4. The app never reads the way to ask for the next line as part of the text, on the rule in DSG-29801.
  - 5. A reader who stops hears nothing more, on the rule in DSG-29800.
  - 6. The app never counts hidden lines as read, on the rule in DSG-29804.
  - 7. A reader who reveals every line hears the end mark named, on the rule in DSG-29802.
- **Data:** the block's own lines.
- **API and events:** none.
- **UI:** the block; states: read aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for the block's own reading.
- **Dependencies:** DSG-29800.
- **Acceptance:**
  - [ ] Only revealed lines read.
  - [ ] Nothing ahead read.
  - [ ] Next line read once.
  - [ ] Control not read as text.
  - [ ] Hidden lines not counted.
- **Test plan:** unit (reading path), manual script (read a reveal block with a screen reader and reveal two lines).
- **Sources:** our design.
- **Baseline:** no rule covers a reveal block read aloud at commit 37105ab.
- **Arabic and RTL:** Lines read in the reader's own language.

### DSG-29802 A reveal block whose own lines the user reorders

- **Parent / sub-features:** child of DSG-29800, children DSG-29802.1 (the reorder), DSG-29802.2 (the reader), DSG-29802.3 (limits)
- **What it does:** Keeps a reader's own place when the user reorders the lines, and never shows them a line they already read as new.
- **Rules and edge cases:**
  - 1. A reader's own revealed count stays when lines are reordered, on the rule in DSG-29800.
  - 2. The app never shows a line a reader already read as new, on the rule in DSG-29804.
  - 3. A user who reorders sees the new order in the editor at once, on the rule in DSG-29802.
  - 4. The app never sends a reader back to the first line through a reorder, on the rule in DSG-29802.
  - 5. A reader who reloads sees the lines in the new order, on the rule in DSG-29800.
  - 6. The app never counts a reorder as a new block, on the rule in DSG-29804.
  - 7. A user who adds a line sees it sit after the last revealed one, on the rule in DSG-29802.
- **Data:** the block's own lines and their order.
- **API and events:** none.
- **UI:** the block editor; states: reordered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29800.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Nothing shown as new twice.
  - [ ] New order at once.
  - [ ] Not back to the first line.
  - [ ] Added line placed.
- **Test plan:** unit (reorder path), manual script (reveal two lines, then reorder them in the editor).
- **Sources:** our design.
- **Baseline:** no rule covers a reveal block whose own lines the user reorders at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-29803 A reveal block the user turns back into plain text

- **Parent / sub-features:** child of DSG-29800, children DSG-29803.1 (the turn back), DSG-29803.2 (the reader), DSG-29803.3 (limits)
- **What it does:** Shows every line at once when the user stops revealing, and never loses a line on the way.
- **Rules and edge cases:**
  - 1. Turning a reveal block back shows all its lines at once, on the rule in DSG-29800.
  - 2. The app never loses a line through the turn back, on the rule in DSG-29804.
  - 3. A user who turns it back sees the lines as plain text, on the rule in DSG-29803.
  - 4. The app never keeps the ask for the next line on a plain block, on the rule in DSG-29803.
  - 5. A reader who had revealed two lines sees all of them now, on the rule in DSG-29800.
  - 6. The app never counts the turn back as a new block, on the rule in DSG-29804.
  - 7. A user who turns it on again sees the lines reveal from the first, on the rule in DSG-29800.
- **Data:** the block's own lines and its kind.
- **API and events:** none.
- **UI:** the block editor; states: turned back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29800.
- **Acceptance:**
  - [ ] All lines shown.
  - [ ] Nothing lost.
  - [ ] Plain text in the editor.
  - [ ] No ask left.
  - [ ] Reveals again from the first.
- **Test plan:** unit (turn back path), manual script (turn a reveal block back and read it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reveal block the user turns back into plain text at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-29804 What a reveal never changes

- **Parent / sub-features:** child of DSG-29800, children DSG-29804.1 (the limits), DSG-29804.2 (the reader), DSG-29804.3 (limits)
- **What it does:** Keeps a reveal a way of reading a block, and never a change to its lines or to what a search can find.
- **Rules and edge cases:**
  - 1. A reveal never changes a line's own words, on the rule in DSG-3400.
  - 2. A reveal never changes the order the user wrote the lines in, on the rule in DSG-29804.
  - 3. A reveal never changes what a search finds in the block, on the rule in DSG-27900.
  - 4. A reveal never changes the block's own position on the page, on the rule in DSG-29804.
  - 5. A reveal never changes what a printed copy of the page shows, on the rule in DSG-24300.
  - 6. A reveal never changes another block's own data, on the rule in DSG-29804.
  - 7. A reveal never changes what the app stores about the reader, on the rule in DSG-29804.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any reveal.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-29800.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Search unchanged.
  - [ ] Position kept.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change), manual script (reveal every line and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a reveal never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.
