# 06.154 Page designer: deleting several blocks at once

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block model is DSG-4000 and undo is DSG-13700. A block the user locks is DSG-15000 and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-15400 Several blocks selected

- **Parent / sub-features:** child of DSG-4000, children DSG-15400.1 (the selection), DSG-15400.2 (the page), DSG-15400.3 (limits)
- **What it does:** Lets the user pick more than one block so one action can apply to all of them.
- **Rules and edge cases:**
  - 1. A second block added to a selection keeps the first selected and the app never clears it.
  - 2. The app shows each selected block with the page's own selected style and the app never marks a block the user did not pick.
  - 3. The app never selects a block on a page the user cannot edit.
  - 4. The app keeps the selection while the user scrolls and never drops it on a scroll.
  - 5. A press on empty space clears the selection and the app never keeps a block selected after it.
  - 6. The app never selects every block on a page on its own.
  - 7. The app never shows a line about the selection.
- **Data:** none; the selection lives in the app while the page is open.
- **API and events:** none.
- **UI:** the page body; states: one selected, several selected, cleared.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-4000.
- **Acceptance:**
  - [ ] Selection grows.
  - [ ] Only picked blocks marked.
  - [ ] Kept while scrolling.
  - [ ] Cleared on empty space.
  - [ ] Never select all.
- **Test plan:** UI (select three blocks), manual script (select, scroll, clear).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores block rows at commit 37105ab and no rule covers a selection of several blocks.
- **Arabic and RTL:** Direction independent.

### DSG-15401 Deleting a selection of blocks

- **Parent / sub-features:** child of DSG-15400, children DSG-15401.1 (the delete), DSG-15401.2 (the page), DSG-15401.3 (limits)
- **What it does:** Removes every block the user selected in one step, with the page closing the gap.
- **Rules and edge cases:**
  - 1. Deleting a selection removes every selected block and the app never leaves one behind.
  - 2. The page closes the gap and the app never leaves an empty space where the blocks stood.
  - 3. The app never deletes a block the user did not select, even one between two selected blocks.
  - 4. A locked block in the selection is not deleted and the app says in one line that it stayed, on the rule in DSG-15000.
  - 5. The app never asks the user to confirm a delete of a selection and the user takes it back with undo, on the rule in DSG-13700.
  - 6. The app never deletes the page when every block is selected.
  - 7. The app never shows a line after a delete beyond the locked block line.
- **Data:** blocks rows removed for the selected ids; migration 040.
- **API and events:** DELETE `/api/blocks` with the ids; emits `block.deleted` per block.
- **UI:** the page body; states: deleted, locked block left.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15400, DSG-15000, DSG-13700.
- **Acceptance:**
  - [ ] Every selected block gone.
  - [ ] No gap left.
  - [ ] Unselected blocks kept.
  - [ ] Locked block kept with one line.
  - [ ] Page kept when all selected.
- **Test plan:** unit (delete by ids), UI (delete three blocks), manual script (select all, delete).
- **Sources:** our design.
- **Baseline:** `[ ]` no selection or bulk delete exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15402 An undo of a bulk delete

- **Parent / sub-features:** child of DSG-15400, children DSG-15402.1 (the undo), DSG-15402.2 (the order), DSG-15402.3 (limits)
- **What it does:** Puts a deleted selection back in the places it stood, in one step.
- **Rules and edge cases:**
  - 1. An undo of a bulk delete puts every block back in the place it stood and the app never puts them at the end.
  - 2. The app keeps each block's own id and the app never writes the blocks again with new ids.
  - 3. The app keeps the order the blocks had and the app never sorts them.
  - 4. The app puts back a block's text, kind and appearance and the app never restores a default.
  - 5. The app never puts back a block the user deleted in an earlier step.
  - 6. The app never shows a line after an undo of a bulk delete.
  - 7. An undo after the app was closed does nothing, on the rule in DSG-13702.
- **Data:** none beyond the edit stack.
- **API and events:** POST `/api/blocks` with the restored rows.
- **UI:** the page body; states: blocks back, blocks back in order.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15401, DSG-13700.
- **Acceptance:**
  - [ ] All blocks back.
  - [ ] Places kept.
  - [ ] Ids kept.
  - [ ] Order kept.
  - [ ] Appearance kept.
- **Test plan:** unit (restore rows), UI (undo a bulk delete), manual script (delete three, undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk delete exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15403 A bulk delete on a page with a hidden block

- **Parent / sub-features:** child of DSG-15400, children DSG-15403.1 (the hidden block), DSG-15403.2 (the selection), DSG-15403.3 (limits)
- **What it does:** Keeps a hidden block out of a selection the user cannot see, so a bulk delete never takes it by surprise.
- **Rules and edge cases:**
  - 1. A hidden block is never part of a selection the user made on the page and the app never deletes it with the others, on the rule in DSG-14100.
  - 2. The app never counts a hidden block in the selection's size.
  - 3. The app never shows a hidden block when a selection passes over its place.
  - 4. A hidden block stays hidden after a bulk delete of the blocks around it and the app never shows it.
  - 5. The app never deletes a hidden block when the user selects everything visible.
  - 6. The app never shows a line about a hidden block and a delete.
  - 7. The user deletes a hidden block from the page's own list of hidden blocks, on the rule in DSG-14101.
- **Data:** blocks.hidden read for the selection.
- **API and events:** DELETE `/api/blocks` skips hidden ids.
- **UI:** the page body; states: visible blocks selected, hidden block kept.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15401, DSG-14100, DSG-14101.
- **Acceptance:**
  - [ ] Hidden block kept.
  - [ ] Not counted in the selection.
  - [ ] Not shown during a selection.
  - [ ] Stays hidden after a delete.
  - [ ] Deleted only from its list.
- **Test plan:** unit (selection skips hidden), manual script (hide a block, select all visible, delete).
- **Sources:** our design.
- **Baseline:** `[ ]` no selection or hidden flag exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15404 What a bulk delete never does

- **Parent / sub-features:** child of DSG-15400, children DSG-15404.1 (no other page), DSG-15404.2 (no report), DSG-15404.3 (limits)
- **What it does:** Keeps a bulk delete inside one page and away from anything the user did not select.
- **Rules and edge cases:**
  - 1. A bulk delete never touches another page and the app never deletes a copy of a block elsewhere, on the rule in DSG-13100.
  - 2. The app never deletes a page when its blocks are deleted.
  - 3. The app never deletes an item installed from the marketplace with the block that holds it.
  - 4. The app never reports a delete and never counts deleted blocks.
  - 5. The app never asks a service to confirm a delete.
  - 6. The app never keeps the deleted blocks anywhere the user can bring back after the page is closed.
  - 7. The help states in one sentence that a bulk delete removes the blocks the user selected.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15401, DSG-13100.
- **Acceptance:**
  - [ ] Other pages untouched.
  - [ ] Page kept.
  - [ ] Installed items kept.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (delete a block that holds an installed item).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk delete exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
