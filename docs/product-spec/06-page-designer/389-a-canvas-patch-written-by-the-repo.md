# 06.389 Page designer: a canvas patch written by the repo

**Status:** reachable - `packages/db/src/limits.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a block can link to is DSG-6600, a page deleted while it is open is covered by 06.75, and the writes are `createCanvas`, `updateCanvas` and `deleteCanvas` in `packages/db/src/repos/canvas.ts`.

### DSG-38900 A title patched to blank

- **Parent / sub-features:** child of DSG-6600, children DSG-38900.1 (the create default), DSG-38900.2 (the patch), DSG-38900.3 (limits)
- **What it does:** Records that `createCanvas` falls back to the title Untitled canvas when the title is blank, while `updateCanvas` stores the trimmed title as it is, and sets the rule that a board never ends up with an empty title.
- **Rules and edge cases:**
  - 1. A patch whose trimmed title is empty keeps the board's old title, on the rule in DSG-6600.
  - 2. The app never stores an empty title on a board, on the rule in DSG-38904.
  - 3. A user who clears the title field sees the old title return on leaving it, on the rule in DSG-38900.
  - 4. The app never replaces a blank patch with Untitled canvas on an existing board, on the rule in DSG-38900.
  - 5. A new board with a blank title is still named Untitled canvas, on the rule in DSG-38902.
  - 6. The app never trims inside the title, only at both ends, on the rule in DSG-38904.
  - 7. A test patches with spaces only and reads the old title back, on the rule in DSG-38901.
- **Data:** the board's own title.
- **API and events:** none.
- **UI:** the board title field; states: cleared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for `updateCanvas`.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Old title kept.
  - [ ] Never empty.
  - [ ] Field restores.
  - [ ] New boards still default.
  - [ ] Test reads it back.
- **Test plan:** unit (patch with spaces only), manual script (clear a board title and leave the field).
- **Sources:** `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` sets `values.title = patch.title.trim()` with no fallback at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38901 Items replaced as a whole list

- **Parent / sub-features:** child of DSG-38900, children DSG-38901.1 (the replace), DSG-38901.2 (the editor), DSG-38901.3 (limits)
- **What it does:** Records that a patch with `items` overwrites the stored list in one write with no merge, and sets the rule for two editors who save close together.
- **Rules and edge cases:**
  - 1. A patch with items replaces the stored list as one write, on the rule in DSG-6600.
  - 2. The app never merges two lists behind the user's back, on the rule in DSG-38904.
  - 3. An editor whose save is overwritten is told the board changed, on the rule in DSG-38901.
  - 4. The app never drops an item that the other editor added without telling either, on the rule in DSG-38901.
  - 5. A patch with only a title leaves the items as they were, on the rule in DSG-38902.
  - 6. The app never writes an empty list because a field was left out, on the rule in DSG-38904.
  - 7. A test sends a title-only patch and finds the items unchanged, on the rule in DSG-38900.
- **Data:** the board's own items.
- **API and events:** none.
- **UI:** the board; states: save conflict.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for `updateCanvas`.
- **Dependencies:** DSG-38900.
- **Acceptance:**
  - [ ] One write.
  - [ ] No hidden merge.
  - [ ] Conflict told.
  - [ ] No silent drop.
  - [ ] Title-only keeps items.
- **Test plan:** unit (title-only patch keeps items), manual script (save one board from two windows).
- **Sources:** `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` sets `values.items = patch.items` when the field is present at commit 37105ab, with no version check.
- **Arabic and RTL:** Direction independent.

### DSG-38902 An edge that names an item no longer on the board

- **Parent / sub-features:** child of DSG-38900, children DSG-38902.1 (the dangling edge), DSG-38902.2 (the reader), DSG-38902.3 (limits)
- **What it does:** Records that `edges` is stored as given and is not checked against `items`, so an edge may name an item that was removed, and sets how the board treats it.
- **Rules and edge cases:**
  - 1. An edge whose from or to names no item is not drawn, on the rule in DSG-6600.
  - 2. The app never draws a line to an empty point, on the rule in DSG-38904.
  - 3. A user who removed an item finds its edges gone with it, on the rule in DSG-38902.
  - 4. The app never deletes an edge only because an item is hidden, on the rule in DSG-38902.
  - 5. A board loaded with a dangling edge opens without an error, on the rule in DSG-38903.
  - 6. The app never rewrites the stored edges on a mere read, on the rule in DSG-38904.
  - 7. A test loads a board with one dangling edge and finds it skipped, on the rule in DSG-38901.
- **Data:** the board's own edges.
- **API and events:** none.
- **UI:** the board; states: dangling edge.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored shapes.
- **Dependencies:** DSG-38900.
- **Acceptance:**
  - [ ] Not drawn.
  - [ ] No stray line.
  - [ ] Cleaned on remove.
  - [ ] Opens without error.
  - [ ] Read does not write.
- **Test plan:** unit (dangling edge skipped), manual script (remove an item that has an edge).
- **Sources:** `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` types `edges` as `CanvasEdge[] | unknown[]` with no check against items at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38903 A patch to a board deleted a moment ago

- **Parent / sub-features:** child of DSG-38900, children DSG-38903.1 (the missing board), DSG-38903.2 (the editor), DSG-38903.3 (limits)
- **What it does:** Records that `updateCanvas` returns null when the id is gone, and sets the rule that the user is told and nothing is recreated. It cross-refers to 06.75 for a page deleted while open.
- **Rules and edge cases:**
  - 1. A patch to a board that is gone returns nothing, on the rule in DSG-6600.
  - 2. The app never recreates a deleted board from a late save, on the rule in DSG-38904.
  - 3. An editor whose save finds no board is told it was deleted, on the rule in DSG-38903.
  - 4. The app never discards the editor's unsaved items without a copy offer, on the rule in DSG-38903.
  - 5. A caller that gets null does not read the row it expected, on the rule in DSG-38902.
  - 6. The app never retries the save in a loop, on the rule in DSG-38904.
  - 7. A test patches an id that was deleted and finds no row created, on the rule in DSG-38901.
- **Data:** the board's own id.
- **API and events:** none.
- **UI:** the board; states: deleted under the editor.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for `updateCanvas`.
- **Dependencies:** DSG-38900.
- **Acceptance:**
  - [ ] Null returned.
  - [ ] Not recreated.
  - [ ] Editor told.
  - [ ] Copy offered.
  - [ ] No retry loop.
- **Test plan:** unit (patch a deleted id), manual script (delete a board in one window and save in another).
- **Sources:** `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[x]` `packages/db/src/repos/canvas.ts` returns null when `getCanvas` finds no row at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38904 Limits of a canvas write

- **Parent / sub-features:** child of DSG-38900, children DSG-38904.1 (the limits), DSG-38904.2 (the caller), DSG-38904.3 (checks)
- **What it does:** Holds the limits for a canvas write, including that a list read goes through `rowLimit` and never exceeds 10,000 rows.
- **Rules and edge cases:**
  - 1. Board writes follow the limits here, on the rule in DSG-6600.
  - 2. The app never reads more than 10,000 boards in one list, on the rule in DSG-38904.
  - 3. A caller that passes a negative or non-numeric limit gets the default of 50, on the rule in DSG-38904.
  - 4. The app never treats a limit of minus one as no limit, on the rule in DSG-38900.
  - 5. A caller that asks for a limit of zero gets an empty list, on the rule in DSG-38901.
  - 6. The app never counts a clamped limit as a fault, on the rule in DSG-38903.
  - 7. A test lists with limit minus one and finds at most 50 rows, on the rule in DSG-38902.
- **Data:** the list limit.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/canvas.ts` and `packages/db/src/limits.ts`.
- **Dependencies:** DSG-38900.
- **Acceptance:**
  - [ ] Ten thousand at most.
  - [ ] Bad input defaults.
  - [ ] Minus one bounded.
  - [ ] Zero is empty.
  - [ ] Test covers it.
- **Test plan:** unit (list with minus one, NaN and zero), manual script (call the list with a bad flag).
- **Sources:** `packages/db/src/repos/canvas.ts`, `packages/db/src/limits.ts`.
- **Baseline:** `[x]` `packages/db/src/limits.ts` clamps through `rowLimit` with `MAX_ROW_LIMIT` 10,000 at commit 37105ab.
- **Arabic and RTL:** Direction independent.
