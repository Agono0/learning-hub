# 06.148 Page designer: a block the user splits in two

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block model is DSG-4000 and a copy of a block is DSG-13100. Undo is DSG-13700 and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-14800 A block split where the cursor stands

- **Parent / sub-features:** child of DSG-4000, children DSG-14800.1 (the split), DSG-14800.2 (the text), DSG-14800.3 (limits)
- **What it does:** Cuts one block into two at the place the user is typing, so a long block can become two short ones.
- **Rules and edge cases:**
  - 1. A split puts the text before the cursor in the first block and the text after it in the second.
  - 2. The second block takes the first block's kind and its appearance and the app never resets them.
  - 3. The app puts the cursor at the start of the second block and the user types on.
  - 4. The app never splits a block at a place inside a word's letters and never leaves a broken character.
  - 5. A split of an empty block makes one empty block and the app never makes two.
  - 6. The app keeps the first block's place in the page and puts the second right after it.
  - 7. The app never shows a line after a split.
- **Data:** blocks rows, the first updated and the second written with a new id; migration 040.
- **API and events:** POST `/api/blocks` with the second block; emits `block.created`.
- **UI:** the block editor; states: split at the cursor, split of an empty block.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-4000, DSG-13100.
- **Acceptance:**
  - [ ] Text before and after the cursor.
  - [ ] Kind and appearance kept.
  - [ ] Cursor in the second block.
  - [ ] No broken word.
  - [ ] Second block right after the first.
- **Test plan:** unit (split at a cursor position), UI (split in the editor), manual script (split a long block, keep typing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` writes block rows at commit 37105ab and carries no split rule.
- **Arabic and RTL:** The cursor's place is the same in both directions and a split never moves letters between blocks out of order.

### DSG-14801 A split undone

- **Parent / sub-features:** child of DSG-14800, children DSG-14801.1 (the undo), DSG-14801.2 (the text), DSG-14801.3 (limits)
- **What it does:** Puts a split block back into one block with its text whole again.
- **Rules and edge cases:**
  - 1. An undo after a split puts the text back in one block and the app never leaves the second block behind.
  - 2. The app joins the text in the order it stood and the app never loses a character at the join.
  - 3. The app keeps the first block's id and the app never keeps the second block's id.
  - 4. The app never joins two blocks the user did not split and never joins blocks of different kinds, on the rule in DSG-13700.
  - 5. A split of a block on a locked page never happens, on the rule in DSG-13801.
  - 6. The app never shows a line after an undo of a split.
  - 7. An undo of a split after the app was closed does nothing, on the rule in DSG-13702.
- **Data:** blocks rows, the second removed on an undo.
- **API and events:** DELETE on the second block; emits `block.deleted`.
- **UI:** the block editor; states: split, joined again.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-14800, DSG-13700, DSG-13801.
- **Acceptance:**
  - [ ] One block again.
  - [ ] Text whole.
  - [ ] First id kept.
  - [ ] No joining of other blocks.
  - [ ] Locked page unaffected.
- **Test plan:** unit (split then join), UI (undo after a split), manual script (split, undo, read the text).
- **Sources:** our design.
- **Baseline:** `[ ]` no split rule exists at commit 37105ab.
- **Arabic and RTL:** The joined text keeps its direction and the app never reorders letters at the join.

### DSG-14802 A split of a block that holds more than text

- **Parent / sub-features:** child of DSG-14800, children DSG-14802.1 (the kinds), DSG-14802.2 (the words), DSG-14802.3 (limits)
- **What it does:** Says plainly which blocks a split applies to, so a table or a date block never splits into two broken blocks.
- **Rules and edge cases:**
  - 1. A split applies to a block that holds text and the app never splits a table, a date, a counter or a code block.
  - 2. A user who asks to split one of those blocks sees nothing happen and the app never shows a line about it.
  - 3. The app never turns a table into two tables and never drops a row.
  - 4. The app never splits a checklist block and never cuts a list in two, on the rule in DSG-9700.
  - 5. The app never splits a block that holds a picture.
  - 6. The app never offers the split control on a block it cannot split.
  - 7. The app never splits a block on a page the user cannot edit.
- **Data:** none.
- **API and events:** POST `/api/blocks` refuses a split of a block that is not text.
- **UI:** the block editor; states: split offered, split not offered.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-14800, DSG-9700.
- **Acceptance:**
  - [ ] Text blocks split.
  - [ ] Other kinds do not.
  - [ ] No line shown.
  - [ ] No row or picture lost.
  - [ ] Control hidden where it does not apply.
- **Test plan:** unit (kind check), UI (block menu on a table), manual script (try to split a table).
- **Sources:** our design.
- **Baseline:** `[ ]` no split rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14803 A split of a block in a page's printout

- **Parent / sub-features:** child of DSG-14800, children DSG-14803.1 (the print), DSG-14803.2 (the gap), DSG-14803.3 (limits)
- **What it does:** Keeps a printed page looking like the page on screen after a block was split.
- **Rules and edge cases:**
  - 1. A printed page shows two blocks where the user split one and the app never joins them in print.
  - 2. The app never prints a gap or a rule between the two blocks that the screen does not show, on the rule in DSG-9500.
  - 3. The app never prints the second block on a sheet of its own unless it does not fit.
  - 4. The app never changes the text's order at the split in a printout.
  - 5. The app never prints a block's own menu or the split control.
  - 6. The app never shows a line about a split in a printout.
  - 7. A page whose blocks were split and then joined prints as one block again.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: split blocks, joined again.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14800, DSG-14801, DSG-9500.
- **Acceptance:**
  - [ ] Two blocks printed.
  - [ ] No extra gap.
  - [ ] Order kept.
  - [ ] No control printed.
  - [ ] Joined page prints as one.
- **Test plan:** unit (print lines), manual script (split a block, print, undo, print again).
- **Sources:** our design.
- **Baseline:** `[ ]` no split rule exists at commit 37105ab.
- **Arabic and RTL:** The two printed blocks keep the page's direction and the app never reorders their text.

### DSG-14804 What a split never does

- **Parent / sub-features:** child of DSG-14800, children DSG-14804.1 (no copy), DSG-14804.2 (no report), DSG-14804.3 (limits)
- **What it does:** Keeps a split from becoming a copy, a second page or a message about the user's writing.
- **Rules and edge cases:**
  - 1. A split never copies a block to another page and the app never treats a split as a copy, on the rule in DSG-13100.
  - 2. The app never sends a block's text anywhere on a split.
  - 3. The app never reports a split and never counts splits.
  - 4. The app never suggests a split to the user and never splits a long block on its own.
  - 5. The app never changes a block's appearance on a split.
  - 6. The app never tells another person that a block was split.
  - 7. The help states in one sentence that a split cuts one block into two at the cursor.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14800, DSG-13100.
- **Acceptance:**
  - [ ] No copy to another page.
  - [ ] No automatic split.
  - [ ] Nothing reported.
  - [ ] Appearance unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a block on a split, manual script (split a block and look at the other pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no split rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
