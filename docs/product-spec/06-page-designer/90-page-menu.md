# 06.90 Page designer: the actions on a whole page

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the designer shell and the page route. Everything below is our design unless a Sources line says otherwise. The page list is DSG-200 and deleting a page is DSG-5700s; this covers the page level menu.

### DSG-9000 Opening the page menu

- **Parent / sub-features:** child of DSG-200, children DSG-9000.1 (open), DSG-9000.2 (items), DSG-9000.3 (limits)
- **What it does:** Gives the page's own actions one place, since they are not about a block.
- **Rules and edge cases:**
  - 1. The page menu opens from the page header and from the page list row.
  - 2. It holds five actions: rename, duplicate, share, export and delete, and nothing else.
  - 3. It opens beside the control that opened it and never covers the page's first block.
  - 4. The menu never holds an action that is not available for the page, and an unavailable action is not shown.
  - 5. A test asserts both ways to open it.
  - 6. A test asserts the five actions and no others.
  - 7. A test asserts no greyed item is rendered.
- **Data:** page state.
- **API and events:** none.
- **UI:** the page header and list.
- **Repo placement:** designer shell, page list.
- **Dependencies:** DSG-200
- **Acceptance:**
  - [ ] Two ways to open.
  - [ ] Five actions.
  - [ ] Opens beside the control.
  - [ ] No greyed items.
- **Test plan:** unit (menu), integration (both paths).
- **Sources:** our design.
- **Baseline:** `[ ]` no page menu.
- **Arabic and RTL:** The menu mirrors and is translated.

### DSG-9001 Deleting a page from the menu

- **Parent / sub-features:** child of DSG-9000, children DSG-9001.1 (confirm), DSG-9001.2 (undo), DSG-9001.3 (limits)
- **What it does:** Asks once before a page goes, since a page holds more than a block does.
- **Rules and edge cases:**
  - 1. Delete asks once, naming the page, and states that the page will be gone.
  - 2. After the delete the app offers undo for ten seconds, and undo brings the page back with its blocks (DSG-5703).
  - 3. The app never deletes a page without that one question.
  - 4. The delete never touches another page.
  - 5. A test asserts the question names the page.
  - 6. A test asserts undo restores the blocks.
  - 7. A test asserts no delete without the question.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page header and list.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-9000, DSG-5703
- **Acceptance:**
  - [ ] One question.
  - [ ] Page named.
  - [ ] Undo for ten seconds.
  - [ ] No other page touched.
- **Test plan:** unit (confirm), integration (delete).
- **Sources:** our design.
- **Baseline:** `[ ]` delete exists, menu does not.
- **Arabic and RTL:** The question is translated.

### DSG-9002 Exporting a page

- **Parent / sub-features:** child of DSG-9000, children DSG-9002.1 (export), DSG-9002.2 (contents), DSG-9002.3 (limits)
- **What it does:** Writes the page out as a file the user keeps, since a page may need to leave the app.
- **Rules and edge cases:**
  - 1. Export writes the page's blocks and settings to a file the user chooses, and states the path when it is done.
  - 2. The file holds the page's name, its blocks, their positions and their settings, and no other page.
  - 3. The app never uploads the file and keeps no copy of it.
  - 4. A failed export writes nothing and offers to try again.
  - 5. A test asserts the file contents.
  - 6. A test asserts no upload.
  - 7. A test asserts nothing is written on failure.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page menu.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-9000
- **Acceptance:**
  - [ ] File written where chosen.
  - [ ] Path stated.
  - [ ] No upload.
  - [ ] Nothing on failure.
- **Test plan:** unit (contents), integration (export).
- **Sources:** our design.
- **Baseline:** `[ ]` no export action.
- **Arabic and RTL:** The path message uses locale digits.

### DSG-9003 Sharing a page from the menu

- **Parent / sub-features:** child of DSG-9000, children DSG-9003.1 (share), DSG-9003.2 (what it makes), DSG-9003.3 (limits)
- **What it does:** Uses the share that already exists rather than a second one in the menu.
- **Rules and edge cases:**
  - 1. Share opens the page's share settings, which is the same path the header offers.
  - 2. The menu never shares a page on one action without the settings, since sharing is a choice about who sees it.
  - 3. Sharing a page never changes its blocks and never copies it.
  - 4. The app never shares a page on its own.
  - 5. A test asserts the menu reaches the same share path.
  - 6. A test asserts no one action share.
  - 7. A test asserts the page is unchanged.
- **Data:** share state.
- **API and events:** none.
- **UI:** the page menu and share settings.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-9000
- **Acceptance:**
  - [ ] Same share path.
  - [ ] No one action share.
  - [ ] Page unchanged.
  - [ ] Never automatic.
- **Test plan:** unit (path), integration (share).
- **Sources:** our design.
- **Baseline:** `[ ]` share exists, menu does not.
- **Arabic and RTL:** The settings are translated.

### DSG-9004 What the page menu does not do

- **Parent / sub-features:** child of DSG-9000, children DSG-9004.1 (no more), DSG-9004.2 (wording), DSG-9004.3 (limits)
- **What it does:** Keeps the menu at five actions, since a menu that grows hides what matters.
- **Rules and edge cases:**
  - 1. The menu holds no submenu, no more actions item and no developer action.
  - 2. No action in it is reachable only by a gesture.
  - 3. No copy calls a page a document, a board or a canvas.
  - 4. The help lists the five actions, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no submenu exists.
  - 7. A test asserts no gesture only action exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9000
- **Acceptance:**
  - [ ] No submenu.
  - [ ] No gesture only action.
  - [ ] No document wording.
  - [ ] Actions listed.
- **Test plan:** copy review, unit (menu).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
