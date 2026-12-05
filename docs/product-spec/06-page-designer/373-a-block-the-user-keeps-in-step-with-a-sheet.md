# 06.373 Page designer: a block the user keeps in step with a sheet

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose numbers the user adds up is DSG-34600, a table a reader adds rows to is DSG-37100, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37300 A block the user keeps in step with a sheet

- **Parent / sub-features:** child of DSG-34600, children DSG-37300.1 (the sheet), DSG-37300.2 (the user), DSG-37300.3 (limits)
- **What it does:** Shows a block filled from a sheet the user keeps, and never shows values that no longer match it.
- **Rules and edge cases:**
  - 1. A block fills from a sheet the user keeps, on the rule in DSG-34600.
  - 2. The app never shows values that no longer match the sheet, on the rule in DSG-37304.
  - 3. A user who sets it sees the sheet named in plain words, on the rule in DSG-37300.
  - 4. The app never changes the sheet's own values for the block, on the rule in DSG-37300.
  - 5. A reader who looks sees the values as of the last read, on the rule in DSG-37302.
  - 6. The app never counts the block as a copy of the sheet, on the rule in DSG-37304.
  - 7. A user who reads it again sees the newer values, on the rule in DSG-37301.
- **Data:** the block's own values.
- **API and events:** none.
- **UI:** the block editor; states: filled from a sheet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34600.
- **Acceptance:**
  - [ ] Fills from the sheet.
  - [ ] Nothing stale shown.
  - [ ] Sheet named.
  - [ ] Values kept.
  - [ ] Re-read works.
- **Test plan:** unit (sheet path), manual script (fill a block and change the sheet).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block filled from a sheet.
- **Arabic and RTL:** Values read in their own number format and direction.

### DSG-37301 A sheet that has changed since the last read

- **Parent / sub-features:** child of DSG-37300, children DSG-37301.1 (the change), DSG-37301.2 (the user), DSG-37301.3 (limits)
- **What it does:** Says plainly when the sheet has changed since the block last read it, and never updates the block behind the user.
- **Rules and edge cases:**
  - 1. A changed sheet says so plainly on the block, on the rule in DSG-34600.
  - 2. The app never updates the block behind the user's back, on the rule in DSG-37304.
  - 3. A user who looks sees which cells changed, on the rule in DSG-37301.
  - 4. The app never changes the sheet's own values for the read, on the rule in DSG-37301.
  - 5. A reader who looks sees the values as before, on the rule in DSG-37300.
  - 6. The app never counts the change as a broken block, on the rule in DSG-37304.
  - 7. A user who takes the change sees the new values, on the rule in DSG-37301.
- **Data:** the block's own values.
- **API and events:** none.
- **UI:** the block editor; states: sheet changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37300.
- **Acceptance:**
  - [ ] Change named.
  - [ ] Nothing updated silently.
  - [ ] Cells listed.
  - [ ] Old values kept.
  - [ ] Taking it works.
- **Test plan:** unit (change path), manual script (edit the sheet and open the page).
- **Sources:** our design.
- **Baseline:** no rule covers a sheet that changed since the last read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37302 A sheet the user can no longer open

- **Parent / sub-features:** child of DSG-37300, children DSG-37302.1 (the loss), DSG-37302.2 (the user), DSG-37302.3 (limits)
- **What it does:** Keeps the block's own last values when the sheet can no longer be opened, and never empties the block.
- **Rules and edge cases:**
  - 1. A sheet that cannot be opened leaves the block's last values, on the rule in DSG-34600.
  - 2. The app never empties a block because a sheet went away, on the rule in DSG-37304.
  - 3. A user who looks sees the sheet named as unreachable, on the rule in DSG-37302.
  - 4. The app never changes the block's own values for the loss, on the rule in DSG-37302.
  - 5. A reader who looks sees the values with their own date, on the rule in DSG-37300.
  - 6. The app never counts the loss as a fault in the user, on the rule in DSG-37304.
  - 7. A user who points the block at another sheet sees the new values, on the rule in DSG-37302.
- **Data:** the block's own values.
- **API and events:** none.
- **UI:** the block editor; states: sheet unreachable.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37300.
- **Acceptance:**
  - [ ] Last values kept.
  - [ ] Nothing emptied.
  - [ ] Sheet named.
  - [ ] Date shown.
  - [ ] New sheet works.
- **Test plan:** unit (loss path), manual script (remove access to a sheet and open the page).
- **Sources:** our design.
- **Baseline:** no rule covers a sheet the user can no longer open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37303 A reader who sees the block's values as a table

- **Parent / sub-features:** child of DSG-37300, children DSG-37303.1 (the table), DSG-37303.2 (the reader), DSG-37303.3 (limits)
- **What it does:** Shows a block's values in a table a reader can sort, and never writes the sort back into the sheet.
- **Rules and edge cases:**
  - 1. A reader sorts the block's own table, on the rule in DSG-34600.
  - 2. The app never writes a reader's own sort back into the sheet, on the rule in DSG-37304.
  - 3. A reader who sorts sees the order named, on the rule in DSG-37303.
  - 4. The app never changes the sheet's own rows for the sort, on the rule in DSG-37303.
  - 5. A reader who reads on sees the values they sorted, on the rule in DSG-37300.
  - 6. The app never counts the sort as a change to the block, on the rule in DSG-37304.
  - 7. A reader who reloads sees the block's own order again, on the rule in DSG-37303.
- **Data:** the block's own values.
- **API and events:** none.
- **UI:** the page; states: sorted by a reader.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37300.
- **Acceptance:**
  - [ ] Sort works.
  - [ ] Sheet untouched.
  - [ ] Order named.
  - [ ] Rows kept.
  - [ ] Reload restores.
- **Test plan:** unit (sort path), manual script (sort the table and check the sheet).
- **Sources:** our design.
- **Baseline:** no rule covers a reader sorting a filled block at commit 37105ab.
- **Arabic and RTL:** The sort follows the reader's own reading direction.

### DSG-37304 What a filled block never changes

- **Parent / sub-features:** child of DSG-37300, children DSG-37304.1 (the limits), DSG-37304.2 (the user), DSG-37304.3 (limits)
- **What it does:** Keeps a filled block a view of a sheet, and never a change to the sheet, the page or the user's own other blocks.
- **Rules and edge cases:**
  - 1. A filled block never changes the sheet's own values, on the rule in DSG-37304.
  - 2. A filled block never changes the page's own words, on the rule in DSG-37304.
  - 3. A filled block never changes another block's own values, on the rule in DSG-37304.
  - 4. A filled block never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A filled block never changes who can open the sheet, on the rule in DSG-37304.
  - 6. A filled block never changes what a reader's own search finds, on the rule in DSG-37304.
  - 7. A filled block never changes the page's own name, on the rule in DSG-37304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any filled block.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37300.
- **Acceptance:**
  - [ ] Sheet kept.
  - [ ] Page words kept.
  - [ ] Other blocks kept.
  - [ ] Access kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (fill a block and compare the sheet).
- **Sources:** our design.
- **Baseline:** no rule covers what a filled block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
