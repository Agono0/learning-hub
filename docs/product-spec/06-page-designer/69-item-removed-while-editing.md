# 06.69 Page designer: a block's item removed while the page is open

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the board code, the block data path and the plugin loader. Everything below is our design unless a Sources line says otherwise. Refused block data is DSG-5300 and block dependents are MKT-4203; this covers the item going away mid edit.

### DSG-6900 The page when a block's item is removed

- **Parent / sub-features:** child of DSG-5300, children DSG-6900.1 (state), DSG-6900.2 (content), DSG-6900.3 (limits)
- **What it does:** Keeps the page intact when the app that provides a block is removed, since a removal should not take the page with it.
- **Rules and edge cases:**
  - 1. A block whose item is removed shows a placeholder that names the block and states that the item was removed.
  - 2. The block keeps its position, its size and its name, so the layout is unchanged.
  - 3. The block's settings are kept, so reinstalling the item brings the block back as it was.
  - 4. The placeholder is never a blank area and never shows the item's last data, since stale data on a page reads as current.
  - 5. The page can still be saved, shared and exported with a placeholder, and the export states that the block's item was not available.
  - 6. A test asserts the block keeps its position and settings.
  - 7. A test asserts no last data is shown.
- **Data:** block state.
- **API and events:** none.
- **UI:** a placeholder in place of the block.
- **Repo placement:** board, block rendering.
- **Dependencies:** DSG-5300.
- **Acceptance:**
  - [ ] Named placeholder.
  - [ ] Position and settings kept.
  - [ ] No stale data.
  - [ ] Page still saves, shares and exports.
- **Test plan:** unit (placeholder), integration (remove an item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a removed item mid edit.
- **Arabic and RTL:** The placeholder text is translated.

### DSG-6901 Reinstalling the item

- **Parent / sub-features:** child of DSG-6900, children DSG-6901.1 (return), DSG-6901.2 (version), DSG-6901.3 (limits)
- **What it does:** Brings the block back when the item returns, without a designer having to rebuild it.
- **Rules and edge cases:**
  - 1. Reinstalling the item brings every block that uses it back with its saved settings, on the next load of the page.
  - 2. Where the reinstalled item is a newer version that dropped a setting, that setting is dropped and the block states which one (DSG-3800 rule 5 uses the same unbound line).
  - 3. The block is never restored with another item's settings and never matches by name alone.
  - 4. A designer sees one line on the page saying the block is back, and it appears once.
  - 5. A test asserts the block returns with its settings and that a dropped setting is named.
  - 6. A test asserts the match is by item id, not by name.
  - 7. A test asserts the line appears once.
- **Data:** block settings, item id.
- **API and events:** none.
- **UI:** the page and one line.
- **Repo placement:** board, block rendering.
- **Dependencies:** DSG-6900.
- **Acceptance:**
  - [ ] Block returns with settings.
  - [ ] Dropped setting named.
  - [ ] Matched by id.
  - [ ] One line.
- **Test plan:** integration (remove then reinstall), unit (matching).
- **Sources:** our design.
- **Baseline:** `[ ]` no return rule.
- **Arabic and RTL:** The line is translated.

### DSG-6902 A page shared while a block's item is missing

- **Parent / sub-features:** child of DSG-6900, children DSG-6902.1 (reader), DSG-6902.2 (notice), DSG-6902.3 (limits)
- **What it does:** Keeps a reader from seeing a gap that looks like a bug and from being told about another person's installs.
- **Rules and edge cases:**
  - 1. A reader sees a plain line where the block was, stating that this part needs something the reader has not installed, with no item name and no install action.
  - 2. The reader is never told which item the designer had, since that would disclose the designer's installs.
  - 3. The reader cannot install from a shared page, and no link to the marketplace is offered there.
  - 4. The designer sees a fuller line that names the item, and the pre-share check counts such blocks (DSG-4500).
  - 5. A guest sees the same plain line as any other reader.
  - 6. A test asserts the reader line names no item.
  - 7. A test asserts no install action appears on a shared page.
- **Data:** block state, reader installs.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** board, sharing.
- **Dependencies:** DSG-6900.
- **Acceptance:**
  - [ ] Plain reader line.
  - [ ] No item named.
  - [ ] No install action.
  - [ ] Counted in the pre-share check.
- **Test plan:** unit (reader line), integration (share a page with a missing item).
- **Sources:** our design.
- **Baseline:** `[ ]` no reader rule.
- **Arabic and RTL:** The line is translated.

### DSG-6903 The item removed while the designer is editing the block

- **Parent / sub-features:** child of DSG-6900, children DSG-6903.1 (settings open), DSG-6903.2 (save), DSG-6903.3 (limits)
- **What it does:** Handles the awkward case where the settings panel is open when the item goes, since a save then would write settings nothing can use.
- **Rules and edge cases:**
  - 1. Where the item is removed while its settings panel is open, the panel closes and the placeholder replaces the block, with one line saying why.
  - 2. A save attempted after that keeps the settings already stored and does not write the panel's unsaved changes.
  - 3. The unsaved changes are not offered as a copy, since they would not apply to anything.
  - 4. The designer can undo the last change to the page as usual, and undo never reinstalls the item.
  - 5. A test asserts the panel closes and that unsaved panel changes are not saved.
  - 6. A test asserts undo does not reinstall.
  - 7. A test asserts the line appears once.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the settings panel.
- **Repo placement:** board, block settings.
- **Dependencies:** DSG-6900.
- **Acceptance:**
  - [ ] Panel closes.
  - [ ] Unsaved panel changes not written.
  - [ ] No copy offered.
  - [ ] Undo never reinstalls.
- **Test plan:** unit (panel close), integration (remove an item with the panel open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an open panel.
- **Arabic and RTL:** The line is translated.

### DSG-6904 What removal handling does not promise

- **Parent / sub-features:** child of DSG-6900, children DSG-6904.1 (no reinstall), DSG-6904.2 (wording), DSG-6904.3 (limits)
- **What it does:** States that the app does not reinstall an item to fix a page, since that is the reader's or the designer's decision.
- **Rules and edge cases:**
  - 1. The app never reinstalls an item on its own to restore a block, and never downloads anything because a page needs it.
  - 2. The app never replaces the block with a different block that does something similar.
  - 3. No copy says a page is broken or damaged because a block's item is missing.
  - 4. No copy blames the designer for removing the item.
  - 5. The help states that a block needs its item installed to show, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no automatic install and no substitute block.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6900.
- **Acceptance:**
  - [ ] No automatic install.
  - [ ] No substitute block.
  - [ ] Not called broken.
  - [ ] Need stated.
- **Test plan:** copy review, unit (no install path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
