# 06.140 Page designer: a block that holds a list of links

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A link inside a block's text is DSG-10600 and the block model is DSG-4000. Blocks are stored through `packages/db/src/repos/canvas.ts` and the block kind picker is DSG-10800.

### DSG-14000 A block that holds a list of links

- **Parent / sub-features:** child of DSG-4000, children DSG-14000.1 (the list), DSG-14000.2 (a row), DSG-14000.3 (limits)
- **What it does:** Adds a block that keeps a short list of web addresses, each with a name the user types, so a page can point at places outside it.
- **Rules and edge cases:**
  - 1. A new link list block starts with one empty row and the app never starts it with ten.
  - 2. Each row keeps a name and an address and the app never reorders the rows.
  - 3. The app never fetches an address to show a title for it and never asks a service what a page is called.
  - 4. The block sits in the page like any other block and moves with the arrow keys, on the rule in DSG-12200.
  - 5. A row with an address and no name shows the address as its own name and the app never leaves a blank line.
  - 6. The app never opens an address on its own and only opens one the user presses.
  - 7. The app never shows a line about a list with one row.
- **Data:** blocks.kind `links`, blocks.body json holding rows of name and address, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the body; emits `block.updated`.
- **UI:** the block kind picker carries a link list entry; states: empty row, filled, editing a row, offline.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-10800, DSG-12200.
- **Acceptance:**
  - [ ] Starts with one row.
  - [ ] Name and address kept per row.
  - [ ] No fetch for a title.
  - [ ] Address shown when the name is empty.
  - [ ] Nothing opened on its own.
- **Test plan:** unit (link rows round trip), UI (placing the block), manual script (add three links, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no link list kind and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** A Latin address keeps its own left to right direction inside an Arabic page, and the row's name follows the page's direction.

### DSG-14001 A link a user presses

- **Parent / sub-features:** child of DSG-14000, children DSG-14001.1 (the open), DSG-14001.2 (the return), DSG-14001.3 (limits)
- **What it does:** Opens a listed address in the browser and brings the user back to the page when they are done.
- **Rules and edge cases:**
  - 1. A link a user presses opens in the device's own browser and the app never draws the page inside the app.
  - 2. The app never opens a link on a single press while the user is editing a row and opens it only when the row is not being edited.
  - 3. The app never opens an address the user has not pressed and never opens one on a page load.
  - 4. The app keeps the page where the user left it and the user comes back to the same place.
  - 5. A link whose address is not a web address is shown as text and the app never opens it.
  - 6. The app never shows a line about a link opening.
  - 7. A link pressed on a locked page still opens, on the rule in DSG-13801.
- **Data:** none.
- **API and events:** none.
- **UI:** the link list block; states: row idle, row editing, address not usable.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-14000, DSG-13801.
- **Acceptance:**
  - [ ] Opens in the browser.
  - [ ] No open while editing.
  - [ ] No open on page load.
  - [ ] Page place kept on return.
  - [ ] Locked page still opens links.
- **Test plan:** unit (address check), UI (press while editing), manual script (press a link, come back).
- **Sources:** our design.
- **Baseline:** `[ ]` no link list block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14002 A link whose address is wrong

- **Parent / sub-features:** child of DSG-14000, children DSG-14002.1 (the address), DSG-14002.2 (the words), DSG-14002.3 (limits)
- **What it does:** Keeps a mistyped address from becoming an error box or a hidden row, and says plainly what the app needs.
- **Rules and edge cases:**
  - 1. An address without a scheme is kept as the user typed it and the app never rewrites it to a guessed address.
  - 2. The app shows one short line under the row saying the address is not complete and the app never shows a code or an error number.
  - 3. The app never blocks the page from saving because of one bad address.
  - 4. The app never opens a bad address and never asks a service whether it exists.
  - 5. A user who fixes the address sees the line go and the app never keeps the row marked.
  - 6. The app never checks an address in the background and never reports one.
  - 7. The app never shows a line for a row the user has not finished typing.
- **Data:** blocks.body json, address kept as text.
- **API and events:** none.
- **UI:** the link list block; states: address incomplete, address fine, row untouched.
- **Repo placement:** core block module (new), web component (path unknown), strings.
- **Dependencies:** DSG-14000, DSG-14001.
- **Acceptance:**
  - [ ] Address kept as typed.
  - [ ] One short line, no code.
  - [ ] Page still saves.
  - [ ] No check in the background.
  - [ ] Line goes when fixed.
- **Test plan:** unit (address check), copy review, manual script (type a bad address, fix it).
- **Sources:** our design.
- **Baseline:** `[ ]` no link list block exists at commit 37105ab.
- **Arabic and RTL:** The line is translated and sits under the row on the page's own side.

### DSG-14003 A list of links printed or copied

- **Parent / sub-features:** child of DSG-14000, children DSG-14003.1 (the print), DSG-14003.2 (the copy), DSG-14003.3 (limits)
- **What it does:** Keeps a list of links readable on paper and in another app, with the addresses still there.
- **Rules and edge cases:**
  - 1. A printed list shows each name and its address and the app never prints the name alone.
  - 2. A list copied into another app keeps the rows as text lines and the app never turns them into a picture.
  - 3. The app never adds a link the user did not type and never adds a shortener.
  - 4. A row whose name is empty prints the address and the app never prints an empty name.
  - 5. The app never breaks an address across two lines when it fits on one, on the rule in DSG-9500.
  - 6. The app never counts the links in a list anywhere the user sees.
  - 7. The app never shows a line about a printed list.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: rows with names, rows without.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14000, DSG-9500.
- **Acceptance:**
  - [ ] Names and addresses printed.
  - [ ] Copy stays text.
  - [ ] No added link.
  - [ ] Empty name prints the address.
  - [ ] Address not split.
- **Test plan:** unit (print lines), manual script (print a page with a link list, paste it into a text editor).
- **Sources:** our design.
- **Baseline:** `[ ]` no link list block exists at commit 37105ab.
- **Arabic and RTL:** A printed Latin address keeps its own direction beside an Arabic name.

### DSG-14004 What a list of links never does

- **Parent / sub-features:** child of DSG-14000, children DSG-14004.1 (no preview), DSG-14004.2 (no report), DSG-14004.3 (limits)
- **What it does:** Keeps the block a list of addresses and nothing more, so it never becomes a preview card or a tracker.
- **Rules and edge cases:**
  - 1. The app never shows a preview of a linked page, a picture or a summary of it.
  - 2. The app never checks whether an address still works and never marks a link as dead.
  - 3. The app never sends a listed address to a service, including the model features.
  - 4. The app never counts presses on a link and never reports them.
  - 5. The app never sorts or groups a list of links and never adds a folder.
  - 6. The app never changes a link's address when the linked page moves.
  - 7. The help states in one sentence that a link list holds addresses the user typed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14000.
- **Acceptance:**
  - [ ] No preview.
  - [ ] No dead link mark.
  - [ ] Nothing sent.
  - [ ] No press count.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a link address, manual script (add a dead link).
- **Sources:** our design.
- **Baseline:** `[ ]` no link list block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
