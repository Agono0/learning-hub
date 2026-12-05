# 06.272 Page designer: a page whose own text the user writes with a stylus

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a small drawing is DSG-22100, text editing inside blocks is DSG-3400, and the page's own text lives in `packages/db/src/repos/canvas.ts`.

### DSG-27200 A page whose own text the user writes with a stylus

- **Parent / sub-features:** child of DSG-3400, children DSG-27200.1 (the writing), DSG-27200.2 (the user), DSG-27200.3 (limits)
- **What it does:** Turns what the user writes with a stylus into text in the block they chose, and never keeps a stroke the user did not mean as a letter.
- **Rules and edge cases:**
  - 1. A word written with a stylus becomes text in the block, on the rule in DSG-3400.
  - 2. The app never keeps a stray stroke as a letter, on the rule in DSG-27204.
  - 3. A user who writes a word sees the text it became before it is kept, on the rule in DSG-27200.
  - 4. The app never writes into a block the user did not choose, on the rule in DSG-27204.
  - 5. A user who writes in a block with text already in it sees the writing land at the cursor, on the rule in DSG-27200.
  - 6. The app never changes the block's own font through the writing, on the rule in DSG-27204.
  - 7. A user who writes a word the app reads wrongly can correct it before it is kept, on the rule in DSG-27201.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: stylus writing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-3400.
- **Acceptance:**
  - [ ] Word becomes text.
  - [ ] No stray strokes.
  - [ ] Preview before keeping.
  - [ ] Right block.
  - [ ] Correction works.
- **Test plan:** unit (stylus path), manual script (write three words with a stylus and read the block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers writing it with a stylus.
- **Arabic and RTL:** A word written in either direction becomes text in that direction, and the block's own direction decides where it lands.

### DSG-27201 A word the app reads wrongly

- **Parent / sub-features:** child of DSG-27200, children DSG-27201.1 (the misreading), DSG-27201.2 (the user), DSG-27201.3 (limits)
- **What it does:** Shows the user the word the app read before it is kept, and never keeps a misread word they did not accept.
- **Rules and edge cases:**
  - 1. A misread word is shown for the user to correct, on the rule in DSG-27200.
  - 2. The app never keeps a misread word the user rejected, on the rule in DSG-27204.
  - 3. A user who corrects a word sees the corrected text in the block, on the rule in DSG-27201.
  - 4. The app never offers more than a few readings for one word, on the rule in DSG-27201.
  - 5. A user who writes a name the app does not know can type it instead, on the rule in DSG-27200.
  - 6. The app never counts a corrected word as two edits, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who writes the same word twice sees the same reading offered, on the rule in DSG-27201.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: misread word.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27200.
- **Acceptance:**
  - [ ] Word shown before keeping.
  - [ ] Rejected reading dropped.
  - [ ] Correction lands.
  - [ ] Few readings offered.
  - [ ] Typing instead works.
- **Test plan:** unit (misread path), manual script (write a name the app does not know).
- **Sources:** our design.
- **Baseline:** no rule covers a word the app reads wrongly at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27202 A stroke the user means as a drawing

- **Parent / sub-features:** child of DSG-27200, children DSG-27202.1 (the drawing), DSG-27202.2 (the user), DSG-27202.3 (limits)
- **What it does:** Keeps a stroke as a drawing when the user says so, and never turns it into a letter.
- **Rules and edge cases:**
  - 1. A stroke the user marks as a drawing stays a drawing, on the rule in DSG-22100.
  - 2. The app never turns a marked stroke into a letter, on the rule in DSG-27204.
  - 3. A user who draws in a text block sees the drawing sit beside the words, on the rule in DSG-27202.
  - 4. The app never changes the drawing's own place when the text around it changes, on the rule in DSG-27202.
  - 5. A user who draws in a page a guest will see is told the drawing is not text for a reader who cannot see it, on the rule in DSG-27200.
  - 6. The app never keeps a drawing the user cleared, on the rule in DSG-27204.
  - 7. A user who writes over a drawing keeps both, on the rule in DSG-27202.
- **Data:** the block's own drawing and its text.
- **API and events:** none.
- **UI:** the block editor; states: drawing kept.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own drawing.
- **Dependencies:** DSG-27200.
- **Acceptance:**
  - [ ] Drawing stays a drawing.
  - [ ] Nothing turned into a letter.
  - [ ] Place kept.
  - [ ] Guest warning shown.
  - [ ] Writing over keeps both.
- **Test plan:** unit (drawing path), manual script (mark a stroke as a drawing and write beside it).
- **Sources:** our design.
- **Baseline:** no rule covers a stroke the user means as a drawing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27203 A stylus the phone does not have

- **Parent / sub-features:** child of DSG-27200, children DSG-27203.1 (the absence), DSG-27203.2 (the user), DSG-27203.3 (limits)
- **What it does:** Tells a user plainly when their phone has no stylus support, and never hides the writing tools behind a guess.
- **Rules and edge cases:**
  - 1. A phone without a stylus shows the writing tool as unavailable, on the rule in DSG-27200.
  - 2. The app never shows a writing canvas that cannot take a stroke, on the rule in DSG-27204.
  - 3. A user who taps the tool anyway sees what their phone needs, on the rule in DSG-27203.
  - 4. The app never counts an unavailable tool as a broken block, on the rule in DSG-27203.
  - 5. A user who writes with a finger sees the tool offered when the phone takes it, on the rule in DSG-27200.
  - 6. The app never asks for a stylus it cannot use, on the rule in DSG-27203.
  - 7. A user who moves to a phone with a stylus sees the tool available, on the rule in DSG-27200.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: no stylus.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27200.
- **Acceptance:**
  - [ ] Tool shown unavailable.
  - [ ] No dead canvas.
  - [ ] Plain line.
  - [ ] Finger writing offered.
  - [ ] Available on a phone with one.
- **Test plan:** unit (no stylus path), manual script (open the writing tool on a phone without a stylus).
- **Sources:** our design.
- **Baseline:** no rule covers a stylus the phone does not have at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27204 What writing with a stylus never changes

- **Parent / sub-features:** child of DSG-27200, children DSG-27204.1 (the limits), DSG-27204.2 (the user), DSG-27204.3 (limits)
- **What it does:** Keeps a stylus a way to put words in a block, and never a change to the page's layout, the block's own settings, or another block.
- **Rules and edge cases:**
  - 1. Writing never changes the block's own kind or its settings, on the rule in DSG-3400.
  - 2. Writing never changes the page's own layout or the block's place, on the rule in `packages/db/src/repos/canvas.ts`.
  - 3. Writing never changes another block's own text, on the rule in DSG-27200.
  - 4. Writing never changes the page's own direction, on the rule in DSG-27204.
  - 5. Writing never changes what a guest sees beyond the words written, on the rule in DSG-27202.
  - 6. Writing never changes the page's own history beyond one entry, on the rule in DSG-27204.
  - 7. Writing never changes the phone's own stylus settings, on the rule in DSG-27203.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any writing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27200.
- **Acceptance:**
  - [ ] Kind and settings kept.
  - [ ] Layout kept.
  - [ ] Other blocks kept.
  - [ ] Direction kept.
  - [ ] One history entry.
- **Test plan:** unit (no stored change beyond the text), manual script (write with a stylus and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what writing with a stylus never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
