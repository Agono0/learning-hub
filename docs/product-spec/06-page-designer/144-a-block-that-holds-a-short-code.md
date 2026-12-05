# 06.144 Page designer: a block that holds a short code

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block model is DSG-4000 and blocks are stored through `packages/db/src/repos/canvas.ts`. A link inside a block is DSG-10600 and a page's width is DSG-13500.

### DSG-14400 A block that holds a short piece of code

- **Parent / sub-features:** child of DSG-4000, children DSG-14400.1 (the text), DSG-14400.2 (the shape), DSG-14400.3 (limits)
- **What it does:** Adds a block that keeps a few lines of code as written, so spacing and symbols stay where the user put them.
- **Rules and edge cases:**
  - 1. A code block keeps every space the user typed and the app never trims the start or the end of a line.
  - 2. The app draws the block's text in a fixed width face and the app never applies the page's own text style to it.
  - 3. A line longer than the block is cut at the block's edge and the app never wraps it to the next line.
  - 4. The app never changes a character the user typed, including a quote or a bracket.
  - 5. The block sits in the page like any other block and moves with the arrow keys, on the rule in DSG-12200.
  - 6. The app never colours a code block by a language and never guesses one.
  - 7. The app never shows a line about a code block being empty.
- **Data:** blocks.kind `code`, blocks.body json holding the text as written, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the body; emits `block.updated`.
- **UI:** the block kind picker carries a code entry; states: empty, filled, long line cut.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-12200, DSG-10600.
- **Acceptance:**
  - [ ] Spaces kept.
  - [ ] Fixed width face.
  - [ ] Long line cut, not wrapped.
  - [ ] Characters unchanged.
  - [ ] No colouring.
- **Test plan:** unit (text round trip with spaces), UI (placing the block), visual check with a long line, manual script (paste code with indentation).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no code kind and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** A code block always draws left to right, and the app never mirrors its symbols or its punctuation.

### DSG-14401 Code a user copies out of a block

- **Parent / sub-features:** child of DSG-14400, children DSG-14401.1 (the copy), DSG-14401.2 (the paste), DSG-14401.3 (limits)
- **What it does:** Lets the user copy a code block as plain text so it runs where they paste it.
- **Rules and edge cases:**
  - 1. A code block copied out comes as plain text and the app never adds its own marks around the text.
  - 2. The app never changes a line's indentation on a copy.
  - 3. A copy of a cut line gives the whole line and the app never copies what is on screen only.
  - 4. The app never adds a note, a file name or a language name to a copy.
  - 5. The app never runs a copied block and never offers to run it.
  - 6. A copy taken while the page is offline works the same way.
  - 7. The app never shows a line after a copy.
- **Data:** none.
- **API and events:** none.
- **UI:** the code block; states: copied, nothing to copy.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-14400.
- **Acceptance:**
  - [ ] Plain text out.
  - [ ] Indentation kept.
  - [ ] Cut line copied whole.
  - [ ] Nothing added.
  - [ ] Nothing run.
- **Test plan:** unit (copy text), manual script (copy a block into a text editor and compare).
- **Sources:** our design.
- **Baseline:** `[ ]` no code block exists at commit 37105ab.
- **Arabic and RTL:** A copy of a code block keeps left to right order even when the page is right to left.

### DSG-14402 A code block in a page's printout

- **Parent / sub-features:** child of DSG-14400, children DSG-14402.1 (the print), DSG-14402.2 (the page), DSG-14402.3 (limits)
- **What it does:** Prints a code block so the lines stay lined up and nothing runs off the sheet.
- **Rules and edge cases:**
  - 1. A printed code block keeps its indentation and the app never squeezes the spacing to fit the sheet.
  - 2. A line longer than the printed column is cut at the sheet's edge and the app never wraps it.
  - 3. The app never prints a code block in a smaller size than the page's body text.
  - 4. The app never prints a shading behind the text that makes it harder to read, on the rule in DSG-9500.
  - 5. A code block split across two sheets keeps its lines in order and the app never repeats a line.
  - 6. The app never prints the control that copies a block.
  - 7. The app never shows a line about a printed code block.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: fits, cut line, two sheets.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14400, DSG-9500.
- **Acceptance:**
  - [ ] Indentation kept.
  - [ ] Long line cut.
  - [ ] Size not smaller than body text.
  - [ ] Lines in order across sheets.
  - [ ] No copy control printed.
- **Test plan:** unit (print lines), manual script (print a page with a long code block).
- **Sources:** our design.
- **Baseline:** `[ ]` no code block exists at commit 37105ab.
- **Arabic and RTL:** A printed code block stays left to right on a right to left page and its indentation stays on the left.

### DSG-14403 A code block the user pastes into

- **Parent / sub-features:** child of DSG-14400, children DSG-14403.1 (the paste), DSG-14403.2 (the marks), DSG-14403.3 (limits)
- **What it does:** Takes code pasted from another app and drops the marks that would otherwise show up as characters.
- **Rules and edge cases:**
  - 1. A paste into a code block keeps the text and drops another app's styling and the app never keeps colours or fonts from the paste.
  - 2. The app never keeps invisible marks from a paste and never shows them as boxes.
  - 3. The app keeps tabs as tabs and never turns them into spaces on a paste.
  - 4. A paste longer than the app's own limit of two thousand characters, proposal, is cut at the limit and the app says in one line that it stopped.
  - 5. The app never runs a paste and never asks a service what the text is.
  - 6. The app never adds a line number beside pasted lines.
  - 7. The app never shows a line after a paste that fits.
- **Data:** blocks.body json, text as written after the paste.
- **API and events:** PATCH `/api/blocks/:id`.
- **UI:** the code block; states: pasted, cut at the limit.
- **Repo placement:** core block module (new), web component (path unknown), strings.
- **Dependencies:** DSG-14400, DSG-14401.
- **Acceptance:**
  - [ ] Styling dropped.
  - [ ] No invisible marks.
  - [ ] Tabs kept.
  - [ ] One line at the limit.
  - [ ] No line numbers.
- **Test plan:** unit (paste text with styling and tabs), copy review, manual script (paste from a browser page).
- **Sources:** our design.
- **Baseline:** `[ ]` no code block exists at commit 37105ab.
- **Arabic and RTL:** A paste keeps left to right order and the app never reorders characters by the page's direction.

### DSG-14404 What a code block never does

- **Parent / sub-features:** child of DSG-14400, children DSG-14404.1 (no run), DSG-14404.2 (no report), DSG-14404.3 (limits)
- **What it does:** Keeps a code block a piece of text on a page, never something the app runs, checks or sends.
- **Rules and edge cases:**
  - 1. The app never runs a code block and never opens a shell or a program from one.
  - 2. The app never checks a block's code for mistakes and never shows a warning about it.
  - 3. The app never sends a code block to a service, including the model features.
  - 4. The app never counts code blocks and never shows their size to the user.
  - 5. The app never ties a code block to a file on the device and never reads a file into one.
  - 6. The app never tells another person about a code block.
  - 7. The help states in one sentence that a code block holds text the app does not run.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14400.
- **Acceptance:**
  - [ ] Nothing run.
  - [ ] No check or warning.
  - [ ] Nothing sent.
  - [ ] No file link.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a code block, manual script (paste a script and confirm nothing runs).
- **Sources:** our design.
- **Baseline:** `[ ]` no code block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
