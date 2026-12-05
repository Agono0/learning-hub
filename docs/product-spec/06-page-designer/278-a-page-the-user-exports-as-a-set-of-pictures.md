# 06.278 Page designer: a page the user exports as a set of pictures

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page exported as plain text is DSG-17800, print and PDF output is DSG-4500, and picture files live in `packages/db/src/repos/images.ts`.

### DSG-27800 A page the user exports as a set of pictures

- **Parent / sub-features:** child of DSG-4500, children DSG-27800.1 (the pictures), DSG-27800.2 (the user), DSG-27800.3 (limits)
- **What it does:** Writes one picture per screen of a page, and never cuts a block in half across two pictures.
- **Rules and edge cases:**
  - 1. An export writes one picture for each stretch of the page, on the rule in DSG-4500.
  - 2. The app never cuts a block across two pictures, on the rule in DSG-27804.
  - 3. A user who exports sees how many pictures the page will make, on the rule in DSG-27800.
  - 4. The app never drops a block from an export, on the rule in DSG-27804.
  - 5. A user who exports a page with a table sees the whole table in one picture, on the rule in DSG-27800.
  - 6. The app never scales a picture below what the page's own text needs to be read, on the rule in `packages/db/src/repos/images.ts`.
  - 7. A user who exports a page with two directions sees each line in its own direction, on the rule in DSG-27802.
- **Data:** the page's own blocks and the pictures written.
- **API and events:** none.
- **UI:** the export screen; states: pictures written.
- **Repo placement:** `packages/db/src/repos/images.ts` for the pictures written.
- **Dependencies:** DSG-4500.
- **Acceptance:**
  - [ ] One picture per stretch.
  - [ ] No block cut.
  - [ ] Count shown first.
  - [ ] Nothing dropped.
  - [ ] Whole table in one.
- **Test plan:** unit (export path), manual script (export a long page and read every picture).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds the pictures written by an export at commit 37105ab and no rule covers a page exported as pictures.
- **Arabic and RTL:** Each picture keeps the page's own direction, and a right to left page is not mirrored in the export.

### DSG-27801 A picture the export makes too wide

- **Parent / sub-features:** child of DSG-27800, children DSG-27801.1 (the width), DSG-27801.2 (the user), DSG-27801.3 (limits)
- **What it does:** Keeps a wide block inside the picture it belongs to, and never shrinks the page to fit it.
- **Rules and edge cases:**
  - 1. A block wider than the page is fitted into its own picture, on the rule in DSG-27800.
  - 2. The app never shrinks the whole page to fit one wide block, on the rule in DSG-27804.
  - 3. A user who exports a wide table sees it in one picture with a plain note, on the rule in DSG-27801.
  - 4. The app never cuts a wide block's own columns off, on the rule in DSG-27801.
  - 5. A user who exports a page with a wide picture sees the picture kept whole, on the rule in DSG-27800.
  - 6. The app never writes a picture wider than the phone's own gallery can open, on the rule in `packages/db/src/repos/images.ts`.
  - 7. A user who exports the same page again sees the same fitting, on the rule in DSG-27801.
- **Data:** the page's own blocks and the pictures written.
- **API and events:** none.
- **UI:** the export screen; states: wide block.
- **Repo placement:** `packages/db/src/repos/images.ts` for the pictures written.
- **Dependencies:** DSG-27800.
- **Acceptance:**
  - [ ] Wide block fitted.
  - [ ] Page not shrunk.
  - [ ] Plain note.
  - [ ] No columns cut.
  - [ ] Same fitting twice.
- **Test plan:** unit (width path), manual script (export a page with a table wider than the page).
- **Sources:** our design.
- **Baseline:** no rule covers a picture the export makes too wide at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27802 A page in two directions exported as pictures

- **Parent / sub-features:** child of DSG-27800, children DSG-27802.1 (the mixed page), DSG-27802.2 (the user), DSG-27802.3 (limits)
- **What it does:** Keeps each line's own direction in an exported picture, and never forces one direction on the page.
- **Rules and edge cases:**
  - 1. A page that mixes two directions exports each block in its own, on the rule in DSG-27800.
  - 2. The app never forces one direction on an exported picture, on the rule in DSG-27804.
  - 3. A user who exports such a page sees each block read as it does in the app, on the rule in DSG-27802.
  - 4. The app never moves a right to left block's own numbers to the other end, on the rule in DSG-27802.
  - 5. A user who exports a page with a Latin word inside a right to left line sees the word in its own order, on the rule in DSG-27800.
  - 6. The app never mirrors a picture inside a right to left page, on the rule in `packages/db/src/repos/images.ts`.
  - 7. A user who exports the same page in the other app language sees the same block order, on the rule in DSG-27802.
- **Data:** the page's own blocks and the pictures written.
- **API and events:** none.
- **UI:** the export screen; states: mixed directions.
- **Repo placement:** `packages/db/src/repos/images.ts` for the pictures written.
- **Dependencies:** DSG-27800.
- **Acceptance:**
  - [ ] Each block in its own direction.
  - [ ] Nothing forced.
  - [ ] Numbers in place.
  - [ ] Latin words in order.
  - [ ] Same order in both languages.
- **Test plan:** unit (mixed path), manual script (export a page with an Arabic paragraph and an English one).
- **Sources:** our design.
- **Baseline:** no rule covers a page in two directions exported as pictures at commit 37105ab.
- **Arabic and RTL:** This entry is the mixed direction case: each block keeps its own direction and no picture is mirrored.

### DSG-27803 An export with a block the user hid

- **Parent / sub-features:** child of DSG-27800, children DSG-27803.1 (the hidden), DSG-27803.2 (the user), DSG-27803.3 (limits)
- **What it does:** Leaves a hidden block out of an export and never leaves a gap where it was.
- **Rules and edge cases:**
  - 1. A hidden block is left out of an export, on the rule in DSG-27800.
  - 2. The app never leaves an empty gap where a hidden block was, on the rule in DSG-27804.
  - 3. A user who exports a page with a hidden block sees the page close up, on the rule in DSG-27803.
  - 4. The app never shows a hidden block's own space in a picture, on the rule in DSG-27803.
  - 5. A user who unhides a block and exports again sees it in the pictures, on the rule in DSG-27800.
  - 6. The app never counts a hidden block as dropped, on the rule in DSG-27803.
  - 7. A user who exports a page whose every block is hidden sees a plain line rather than an empty file, on the rule in DSG-27803.
- **Data:** the page's own blocks and the pictures written.
- **API and events:** none.
- **UI:** the export screen; states: hidden block.
- **Repo placement:** `packages/db/src/repos/images.ts` for the pictures written.
- **Dependencies:** DSG-27800.
- **Acceptance:**
  - [ ] Hidden block left out.
  - [ ] No gap.
  - [ ] Close up.
  - [ ] Nothing counted as dropped.
  - [ ] Plain line for an empty export.
- **Test plan:** unit (hidden path), manual script (hide a block and export the page).
- **Sources:** our design.
- **Baseline:** no rule covers an export with a block the user hid at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27804 What an export as pictures never changes

- **Parent / sub-features:** child of DSG-27800, children DSG-27804.1 (the limits), DSG-27804.2 (the user), DSG-27804.3 (limits)
- **What it does:** Keeps an export a set of files the user holds, and never a change to the page, its blocks, or who can see it.
- **Rules and edge cases:**
  - 1. An export never changes the page's own blocks or their order, on the rule in DSG-27800.
  - 2. An export never changes who can see the page, on the rule in DSG-4500.
  - 3. An export never changes the page's own history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 4. An export never changes a block's own picture or its crop, on the rule in `packages/db/src/repos/images.ts`.
  - 5. An export never changes the phone's own gallery beyond the files written, on the rule in DSG-27804.
  - 6. An export never changes another person's own view of the page, on the rule in DSG-27802.
  - 7. An export never changes the page's own comments, on the rule in DSG-27804.
- **Data:** none.
- **API and events:** none.
- **UI:** the export screen; states: any export.
- **Repo placement:** `packages/db/src/repos/images.ts` for the pictures written.
- **Dependencies:** DSG-27800.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Reach kept.
  - [ ] History kept.
  - [ ] Crops kept.
  - [ ] Comments kept.
- **Test plan:** unit (no stored change), manual script (export a page and compare it and the gallery).
- **Sources:** our design.
- **Baseline:** no rule covers what an export as pictures never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
