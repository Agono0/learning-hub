# 06.170 Page designer: a page after an app update

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that fails to render is DSG-7300 and page history is DSG-2200. Pages are read through `packages/db/src/repos/canvas.ts`.

### DSG-17000 A page after an app update

- **Parent / sub-features:** child of DSG-7300, children DSG-17000.1 (the page), DSG-17000.2 (the blocks), DSG-17000.3 (limits)
- **What it does:** Opens an existing page whole in a newer version of the app, without losing a block it no longer knows.
- **Rules and edge cases:**
  - 1. A page made before an update opens whole after it and the app never drops a block it does not recognise.
  - 2. The app keeps a block it cannot draw as a plain placeholder with its own text and the app never deletes it, on the rule in DSG-7300.
  - 3. The app keeps every block's own settings and its id through the update.
  - 4. The app never rewrites a page's blocks to a new shape on its own.
  - 5. The app never shows a line about an update on the page.
  - 6. The app keeps the page's own name, address and people, on the rule in DSG-3100.
  - 7. The app never counts an update as an edit in the page's history, on the rule in DSG-2200.
- **Data:** blocks read by their own kind and settings.
- **API and events:** none.
- **UI:** the page; states: all blocks drawn, one as a placeholder.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web page body (path unknown at 37105ab).
- **Dependencies:** DSG-7300, DSG-2200, DSG-3100.
- **Acceptance:**
  - [ ] Page opens whole.
  - [ ] Unknown block kept as a placeholder.
  - [ ] Settings and ids kept.
  - [ ] No rewrite.
  - [ ] Not an edit in history.
- **Test plan:** unit (an unknown block kind), manual script (open an old page after an update).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block rows at commit 37105ab and no rule covers a page opened by a newer app.
- **Arabic and RTL:** A placeholder keeps the page's direction and the app never mirrors its text.

### DSG-17001 A block the newer app can draw but not edit

- **Parent / sub-features:** child of DSG-17000, children DSG-17001.1 (the block), DSG-17001.2 (the user), DSG-17001.3 (limits)
- **What it does:** Shows a block the app can draw but has no editor for, without letting the user break it.
- **Rules and edge cases:**
  - 1. A block the app can draw but not edit shows its content and the app never hides it.
  - 2. The app shows the block's settings as read only and the app never lets the user change one.
  - 3. The app never lets the user delete the block and the app never offers it in the block menu.
  - 4. The app never saves the page with the block missing.
  - 5. The app keeps the block's place in the page's order and its reading position, on the rule in DSG-6200.
  - 6. The app never shows a line about a block that cannot be edited.
  - 7. The app keeps the block whole for a later version that can edit it.
- **Data:** blocks read with their settings.
- **API and events:** none.
- **UI:** the page body; states: editable block, read only block.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17000, DSG-6200, DSG-8000.
- **Acceptance:**
  - [ ] Content shown.
  - [ ] Settings read only.
  - [ ] No delete offered.
  - [ ] Page saves with the block.
  - [ ] Place kept.
- **Test plan:** unit (read only block), manual script (open a page with such a block and try to edit it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a read only block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17002 A page edited by an older version of the app

- **Parent / sub-features:** child of DSG-17000, children DSG-17002.1 (the older app), DSG-17002.2 (the page), DSG-17002.3 (limits)
- **What it does:** Keeps a page's newer blocks when someone opens and saves it in an older version.
- **Rules and edge cases:**
  - 1. A page saved by an older version keeps the blocks that version cannot draw and the app never drops them on save.
  - 2. The app never writes a page from an older version without its newer blocks.
  - 3. The app shows the older version's user one line that some blocks were not shown and the app never lists them all.
  - 4. The app never lets the older version reorder the newer blocks.
  - 5. The app keeps the page's own history whole, on the rule in DSG-2200.
  - 6. The app never counts the older version's save as a change to the newer blocks.
  - 7. The app keeps the newer blocks' settings and ids untouched.
- **Data:** blocks written by their own ids.
- **API and events:** the save writes only the blocks it knows.
- **UI:** the page; states: older version, newer version.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17000, DSG-2200.
- **Acceptance:**
  - [ ] Unknown blocks kept.
  - [ ] One line shown.
  - [ ] No reordering.
  - [ ] History whole.
  - [ ] Settings kept.
- **Test plan:** unit (save from an older version), manual script (edit a page in an old build).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a save from an older version at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### DSG-17003 A page with a block kind that was removed

- **Parent / sub-features:** child of DSG-17000, children DSG-17003.1 (the kind), DSG-17003.2 (the words), DSG-17003.3 (limits)
- **What it does:** Keeps a page readable when the app no longer offers the kind of block it holds.
- **Rules and edge cases:**
  - 1. A block of a kind the app no longer offers shows its text as plain text and the app never shows an empty box.
  - 2. The app never converts the block to another kind on its own.
  - 3. The app keeps the block's text whole and the app never cuts it to a shorter form.
  - 4. The app never offers the removed kind in the block picker, on the rule in DSG-8800.
  - 5. The app never deletes the block when the page is saved.
  - 6. The app never shows a line about a removed kind.
  - 7. The app keeps the block in the page's outline with its own first words, on the rule in DSG-14500.
- **Data:** blocks read by kind and text.
- **API and events:** none.
- **UI:** the page body; states: known kind, removed kind.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17000, DSG-8800, DSG-14500.
- **Acceptance:**
  - [ ] Text shown plainly.
  - [ ] No conversion.
  - [ ] Text whole.
  - [ ] Not offered in the picker.
  - [ ] Not deleted on save.
- **Test plan:** unit (removed kind), manual script (open a page holding a removed block kind).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removed block kind at commit 37105ab.
- **Arabic and RTL:** Plain text keeps its own direction and the app never flips it.

### DSG-17004 What an update never does

- **Parent / sub-features:** child of DSG-17000, children DSG-17004.1 (no data loss), DSG-17004.2 (no report), DSG-17004.3 (limits)
- **What it does:** Keeps an app update from changing a page, losing a block or reporting the user.
- **Rules and edge cases:**
  - 1. An update never changes a page's blocks, their order or their settings, on the rule in DSG-17000.
  - 2. The app never rewrites a page in the background after an update.
  - 3. The app never reports which blocks a user's pages hold.
  - 4. The app never counts pages that hold an unknown block.
  - 5. The app never tells a page's owner that a block was kept as a placeholder.
  - 6. The app never shows a line asking the user to rebuild a page after an update.
  - 7. The help states in one sentence that an update leaves pages as they were.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17000, DSG-2200.
- **Acceptance:**
  - [ ] Blocks unchanged.
  - [ ] No background rewrite.
  - [ ] Nothing reported.
  - [ ] Nothing counted.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (update the app and open an old page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an update may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
