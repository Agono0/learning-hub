# 06.156 Page designer: a page renamed while someone else reads it

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's name and heading are DSG-10500 and two people in one page are DSG-10200. Pages are listed from `packages/db/src/repos/canvas.ts`.

### DSG-15600 A page renamed while someone else reads it

- **Parent / sub-features:** child of DSG-10500, children DSG-15600.1 (the name), DSG-15600.2 (the reader), DSG-15600.3 (limits)
- **What it does:** Keeps a reader's page whole when its owner renames it at that moment.
- **Rules and edge cases:**
  - 1. A page renamed while a guest reads it shows the new name on the guest's next load and the app never shows the old one after that.
  - 2. The app never reloads the guest's page on its own for a rename.
  - 3. The app keeps the guest's place on the page through the rename and never sends them to the top.
  - 4. The app never shows the old name beside the new one.
  - 5. The app keeps the page's address when its name changes and the app never changes the address, on the rule in DSG-10000.
  - 6. The app never tells the guest that the page was renamed.
  - 7. The app never counts a rename as an edit for the page's history of blocks, on the rule in DSG-2200.
- **Data:** pages.name and pages.updated_at.
- **API and events:** PATCH `/api/pages/:id` with `name`; emits `page.renamed`.
- **UI:** the page's title line; states: old name, new name.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web page header (path unknown at 37105ab).
- **Dependencies:** DSG-10500, DSG-10000, DSG-10200.
- **Acceptance:**
  - [ ] New name on next load.
  - [ ] No reload on its own.
  - [ ] Reader's place kept.
  - [ ] Address unchanged.
  - [ ] No notice sent.
- **Test plan:** unit (rename), handler test (rename while a guest reads), manual script (rename in one tab, read in the other).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page row at commit 37105ab and no rule covers a rename during a read.
- **Arabic and RTL:** The new name follows the page's direction and the app never reorders the page list for a name in another direction.

### DSG-15601 A guest's saved link after a rename

- **Parent / sub-features:** child of DSG-15600, children DSG-15601.1 (the link), DSG-15601.2 (the words), DSG-15601.3 (limits)
- **What it does:** Keeps a guest's saved link working when the page it points to has been renamed.
- **Rules and edge cases:**
  - 1. A link saved before a rename still opens the page and the app never shows a page not found, on the rule in DSG-11000.
  - 2. The app shows the page under its new name and the app never shows the old name in the title.
  - 3. The app never asks the guest whether they meant another page.
  - 4. A link to a page that was renamed twice still opens it.
  - 5. The app never changes the link the guest saved.
  - 6. The app never shows a line about the rename on the page.
  - 7. The app keeps the old name only as a former name for search, on the rule in DSG-11900.
- **Data:** pages.name and a former name kept per page.
- **API and events:** the page read resolves a former name.
- **UI:** the page; states: opened by an old link, opened by the current address.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web page read (path unknown).
- **Dependencies:** DSG-15600, DSG-11000, DSG-11900.
- **Acceptance:**
  - [ ] Old link opens the page.
  - [ ] New name shown.
  - [ ] No question asked.
  - [ ] Second rename still opens.
  - [ ] No line shown.
- **Test plan:** unit (former name lookup), manual script (save a link, rename, open the link).
- **Sources:** our design.
- **Baseline:** `[ ]` no former name exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15602 A rename while the page is being saved

- **Parent / sub-features:** child of DSG-15600, children DSG-15602.1 (the save), DSG-15602.2 (the name), DSG-15602.3 (limits)
- **What it does:** Keeps a rename from being lost when a block is saving at the same moment.
- **Rules and edge cases:**
  - 1. A rename that lands while a block is saving is kept and the app never writes the old name back.
  - 2. The app never saves a page with the old name and the new blocks.
  - 3. The app keeps the block change and the rename and the app never picks one, on the rule in DSG-8500.
  - 4. The app never asks the user to rename again after a save.
  - 5. A save that fails leaves the new name on screen and the app says in one line that the page is not saved.
  - 6. The app never writes the page twice with different names.
  - 7. The app never shows a line about a save and a rename together beyond the one line.
- **Data:** pages.name written with pages.updated_at.
- **API and events:** the save writes blocks and the name in one request.
- **UI:** the page's title line; states: renamed and saved, save failed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15600, DSG-8500.
- **Acceptance:**
  - [ ] Rename kept.
  - [ ] Block change kept.
  - [ ] No second rename asked.
  - [ ] One line when a save fails.
  - [ ] No double write.
- **Test plan:** unit (concurrent save), manual script (rename while a block saves).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename during a save at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15603 Two renames at the same moment

- **Parent / sub-features:** child of DSG-15600, children DSG-15603.1 (the two names), DSG-15603.2 (the list), DSG-15603.3 (limits)
- **What it does:** Keeps one name when two editors rename a page at the same time.
- **Rules and edge cases:**
  - 1. Two renames at the same moment leave one name and the app never keeps both.
  - 2. The app keeps the later write and the app never shows a conflict screen to either editor.
  - 3. The app shows the name that won to both editors on their next load.
  - 4. The app never merges two names into one longer name.
  - 5. The app never tells an editor that another person renamed the page.
  - 6. A rename from a device that was offline is sent when the device is back online and takes its place by its time.
  - 7. The app never shows the page under two names in the page list.
- **Data:** pages.name with pages.updated_at for the later write.
- **API and events:** PATCH `/api/pages/:id`; the later write wins.
- **UI:** the page's title line and the page list; states: one name, both editors reload.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15600, DSG-10200.
- **Acceptance:**
  - [ ] One name kept.
  - [ ] Later write wins.
  - [ ] No conflict screen.
  - [ ] No merge of names.
  - [ ] One row in the list.
- **Test plan:** unit (two renames), manual script (rename in two tabs at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two renames at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15604 What a rename never does

- **Parent / sub-features:** child of DSG-15600, children DSG-15604.1 (no address change), DSG-15604.2 (no report), DSG-15604.3 (limits)
- **What it does:** Keeps a rename from changing a page's address, its sharing or its blocks.
- **Rules and edge cases:**
  - 1. A rename never changes the page's address and the app never makes a new page.
  - 2. The app never changes who can see the page and never resets a guest link.
  - 3. The app never touches the page's blocks, their order or their ids.
  - 4. The app never reports a rename and never counts renames.
  - 5. The app never renames a page to a name another page already uses, on the rule in DSG-7200.
  - 6. The app never renames a page because its heading changed, on the rule in DSG-10500.
  - 7. The help states in one sentence that renaming a page keeps its address.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15600, DSG-7200, DSG-10500.
- **Acceptance:**
  - [ ] Address unchanged.
  - [ ] Sharing unchanged.
  - [ ] Blocks untouched.
  - [ ] Nothing counted.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (rename a shared page, open the old link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a rename may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
