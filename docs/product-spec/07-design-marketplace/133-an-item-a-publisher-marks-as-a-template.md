# 07.133 Design marketplace: an item a publisher marks as a template

**Status:** reachable - `packages/core/src/online/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts` and installed through MKT-9300. A page's own template gallery is DSG-9800 and a copied page is DSG-13100.

### MKT-13300 A publisher marks an item as a template

- **Parent / sub-features:** child of MKT-9000, children MKT-13300.1 (the mark), MKT-13300.2 (the listing), MKT-13300.3 (limits)
- **What it does:** Lets a publisher say an item is meant to be a starting point, so a user knows they will be editing it.
- **Rules and edge cases:**
  - 1. A publisher marks an item as a template with one control and the app never asks for a reason.
  - 2. A marked item shows one word on its page saying it is a template and the app never shows a badge anywhere else.
  - 3. The app never stops an item being installed because it is marked, on the rule in MKT-9300.
  - 4. The mark belongs to the item and the app never marks every item from one publisher.
  - 5. The app never changes an installed copy when the mark changes.
  - 6. The app never charges for the mark and never limits how many items a publisher marks.
  - 7. The app never shows a line after the mark is set.
- **Data:** items.is_template (boolean, default false), migration 040.
- **API and events:** PATCH `/api/marketplace/items/:id` with `is_template`; emits `marketplace.item.updated`.
- **UI:** the publisher's item screen; states: marked, unmarked, saving.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9000, MKT-9300.
- **Acceptance:**
  - [ ] One control sets the mark.
  - [ ] One word on the item page.
  - [ ] Install still allowed.
  - [ ] Only that item marked.
  - [ ] No line shown.
- **Test plan:** unit (mark round trip), handler test (PATCH the mark), manual script (mark an item, install it).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no template mark at commit 37105ab.
- **Arabic and RTL:** The word is translated and the mark's place on the page follows the direction.

### MKT-13301 A template installed into a page

- **Parent / sub-features:** child of MKT-13300, children MKT-13301.1 (the page), MKT-13301.2 (the user's edits), MKT-13301.3 (limits)
- **What it does:** Puts a template's blocks into the user's page ready to edit, with the user's own page keeping its title and its width.
- **Rules and edge cases:**
  - 1. A template installed into a page adds its blocks after the page's last block and the app never replaces what the page holds.
  - 2. The app keeps the page's own title and width and never takes the template's, on the rule in DSG-13500.
  - 3. The user edits the blocks as their own and the app never links them back to the template.
  - 4. The app never shows a line saying the page came from a template after the install.
  - 5. A template whose blocks are many is added whole and the app never cuts it to fit a limit.
  - 6. The app never adds the template's blocks to a locked page, on the rule in DSG-13800.
  - 7. The app never undoes an install on its own and the user takes it back with undo, on the rule in DSG-13700.
- **Data:** page blocks written with new ids; page items record the template id once.
- **API and events:** POST `/api/pages/:id/items` with `as_template: true`; emits `page.item.added`.
- **UI:** the page body after an install; states: blocks added, page locked, undo available.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown).
- **Dependencies:** MKT-13300, DSG-13500, DSG-13700, DSG-13800.
- **Acceptance:**
  - [ ] Blocks added after the last one.
  - [ ] Page title and width kept.
  - [ ] Blocks editable as the user's own.
  - [ ] Locked page refuses the install.
  - [ ] Undo takes it back.
- **Test plan:** unit (template blocks into a page), UI (install into a page with blocks), manual script (install, undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no template mark and no install as a template exist at commit 37105ab.
- **Arabic and RTL:** Blocks keep the direction of the page they land in and never bring the template's own direction with them.

### MKT-13302 A template a user changes and keeps

- **Parent / sub-features:** child of MKT-13300, children MKT-13302.1 (the edits), MKT-13302.2 (the template), MKT-13302.3 (limits)
- **What it does:** Keeps the user's changes to a template from reaching the template, the publisher or anyone else who installs it.
- **Rules and edge cases:**
  - 1. A user's edits to a template's blocks stay in that user's page and the app never sends them back to the template.
  - 2. The app never tells the publisher that a user changed the template.
  - 3. The app never shows the user's changes to another user who installs the same template.
  - 4. The app never keeps a copy of the template beside the page's blocks.
  - 5. A user who removes the template's blocks leaves the template as it was for everyone else.
  - 6. The app never asks the user to rate or review a template.
  - 7. The app never shows a line about the template after the user edits it.
- **Data:** none beyond the page's own blocks.
- **API and events:** none.
- **UI:** the page body; states: edited blocks, template untouched.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-13301, MKT-13300.
- **Acceptance:**
  - [ ] Edits stay in the page.
  - [ ] Publisher not told.
  - [ ] Other users unaffected.
  - [ ] Template unchanged after removal.
  - [ ] Nothing asked of the user.
- **Test plan:** unit (edit after install), manual script (install a template twice in two accounts, edit one).
- **Sources:** our design.
- **Baseline:** `[ ]` no template install exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13303 A template whose publisher changes it later

- **Parent / sub-features:** child of MKT-13300, children MKT-13303.1 (the change), MKT-13303.2 (the page), MKT-13303.3 (limits)
- **What it does:** Keeps a page the user already built from a template from changing when the publisher edits the template.
- **Rules and edge cases:**
  - 1. A publisher's change to a template never reaches a page built from it and the app never re-applies the template.
  - 2. The app never tells the user that the template changed.
  - 3. The app never offers the user an update of the blocks they built.
  - 4. A user who installs the template again gets the publisher's current version and the app never mixes the two.
  - 5. The app never keeps a version number the user can see.
  - 6. A withdrawn template leaves the user's pages as they are, on the rule in MKT-13003.
  - 7. The app never shows a line about a template's version.
- **Data:** page items keep the template id and the install time; no version column shown to the user.
- **API and events:** none.
- **UI:** the page body; states: unchanged after a template edit.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-13301, MKT-13003.
- **Acceptance:**
  - [ ] Page unchanged.
  - [ ] User not told.
  - [ ] No update offered.
  - [ ] Second install is separate.
  - [ ] No version shown.
- **Test plan:** unit (template edited after install), manual script (edit the template, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no template install or version exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13304 What a template mark never means

- **Parent / sub-features:** child of MKT-13300, children MKT-13304.1 (no copy), MKT-13304.2 (no rules), MKT-13304.3 (limits)
- **What it does:** Keeps the mark from reading as a licence, a claim of ownership or a set of rules the user must follow.
- **Rules and edge cases:**
  - 1. A template mark never grants the user a right to the design and the app never presents it as one.
  - 2. The app never shows a licence, a terms line or a copyright notice with a template.
  - 3. The app never limits how many pages a user builds from one template.
  - 4. The app never asks the user to credit the publisher.
  - 5. The app never hides a template from search, on the rule in MKT-9400.
  - 6. The app never counts pages built from a template.
  - 7. The help states in one sentence that a template mark only says the item is a starting point.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13300, MKT-9400.
- **Acceptance:**
  - [ ] No licence shown.
  - [ ] No limit on use.
  - [ ] No credit asked.
  - [ ] Still in search.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (build three pages from one template).
- **Sources:** our design.
- **Baseline:** `[ ]` no template mark exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
