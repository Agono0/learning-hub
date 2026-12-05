# 06.80 Page designer: the menu on a block

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the designer shell and the block settings code. Everything below is our design unless a Sources line says otherwise. Block settings are DSG-1100s and shortcuts are DSG-2500s; this covers the menu a block offers.

### DSG-8000 Opening a block's menu

- **Parent / sub-features:** child of DSG-1100, children DSG-8000.1 (open), DSG-8000.2 (items), DSG-8000.3 (limits)
- **What it does:** Gives one place for a block's actions, so a block is not a scatter of small buttons.
- **Rules and edge cases:**
  - 1. The menu opens from a long press on a touch screen, a right click with a pointer, and a key on a focused block.
  - 2. It holds four actions: settings, duplicate, move and remove, and nothing else.
  - 3. It opens beside the block, and it never covers the block it acts on.
  - 4. The menu never holds an action that is not available for that block, and an unavailable action is not shown greyed.
  - 5. A test asserts the three ways to open it.
  - 6. A test asserts the four actions and no others.
  - 7. A test asserts no greyed item is rendered.
- **Data:** block kind.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-1100.
- **Acceptance:**
  - [ ] Three ways to open.
  - [ ] Four actions.
  - [ ] Opens beside the block.
  - [ ] No greyed items.
- **Test plan:** unit (menu items), integration (each open path).
- **Sources:** our design.
- **Baseline:** `[ ]` no block menu.
- **Arabic and RTL:** The menu mirrors and is translated.

### DSG-8001 Moving a block from the menu

- **Parent / sub-features:** child of DSG-8000, children DSG-8001.1 (move), DSG-8001.2 (target), DSG-8001.3 (limits)
- **What it does:** Gives the keyboard and a touch screen a way to move a block without a drag.
- **Rules and edge cases:**
  - 1. Move from the menu asks for a destination cell with the arrows, and confirms with one action.
  - 2. The destination is clamped to the grid, and a cell already taken is refused with one line naming it.
  - 3. The move is one undo step (DSG-4300).
  - 4. The menu never moves a block to a cell the user did not choose.
  - 5. A test asserts a taken cell is refused.
  - 6. A test asserts clamping.
  - 7. A test asserts one undo step.
- **Data:** block position.
- **API and events:** none.
- **UI:** the menu and grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8000.
- **Acceptance:**
  - [ ] Arrow choice.
  - [ ] Taken cell refused.
  - [ ] Clamped.
  - [ ] One undo step.
- **Test plan:** unit (move), integration (occupied cell).
- **Sources:** our design.
- **Baseline:** `[ ]` no move from a menu.
- **Arabic and RTL:** Arrow direction follows the layout.

### DSG-8002 Duplicating a block

- **Parent / sub-features:** child of DSG-8000, children DSG-8002.1 (copy), DSG-8002.2 (place), DSG-8002.3 (limits)
- **What it does:** Copies one block with its settings, since building the same block twice is busywork.
- **Rules and edge cases:**
  - 1. Duplicate copies the block with its settings and puts the copy in the next free cell below it.
  - 2. Where no cell is free below, the copy goes to the first free cell on the page, and one line says where it went.
  - 3. The copy is a separate block from that moment, and editing one never changes the other.
  - 4. Duplicating is one undo step, and undo removes the copy and nothing else.
  - 5. A test asserts settings are copied.
  - 6. A test asserts the fallback place and its line.
  - 7. A test asserts undo removes only the copy.
- **Data:** block, block settings.
- **API and events:** none.
- **UI:** the menu and grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8000.
- **Acceptance:**
  - [ ] Settings copied.
  - [ ] Placed below or fallback.
  - [ ] Independent.
  - [ ] One undo step.
- **Test plan:** unit (copy), integration (full page).
- **Sources:** our design.
- **Baseline:** `[ ]` no duplicate action.
- **Arabic and RTL:** The line is translated.

### DSG-8003 Removing a block from the menu

- **Parent / sub-features:** child of DSG-8000, children DSG-8003.1 (remove), DSG-8003.2 (undo), DSG-8003.3 (limits)
- **What it does:** Removes a block with a way back, since a mis-tap on a phone is easy.
- **Rules and edge cases:**
  - 1. Remove takes the block off the page at once and shows one line with undo for ten seconds.
  - 2. Undo puts the block back in the same cell with the same settings.
  - 3. After the ten seconds the block is gone, and the page's history still records the removal (DSG-4300).
  - 4. Remove never asks for a confirmation dialog, since the undo is the answer.
  - 5. A test asserts undo restores the cell and settings.
  - 6. A test asserts the line is gone after ten seconds.
  - 7. A test asserts no dialog appears.
- **Data:** block, block settings.
- **API and events:** none.
- **UI:** the menu and grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8000.
- **Acceptance:**
  - [ ] Removed at once.
  - [ ] Undo for ten seconds.
  - [ ] Restores cell and settings.
  - [ ] No dialog.
- **Test plan:** unit (undo), integration (timeout).
- **Sources:** our design.
- **Baseline:** `[ ]` no remove from a menu.
- **Arabic and RTL:** The line is translated.

### DSG-8004 What the menu does not do

- **Parent / sub-features:** child of DSG-8000, children DSG-8004.1 (no hidden actions), DSG-8004.2 (wording), DSG-8004.3 (limits)
- **What it does:** Keeps the menu from hiding actions behind a second layer or a gesture nobody knows.
- **Rules and edge cases:**
  - 1. The menu has no submenu, no more actions item and no gesture only action.
  - 2. Every action in it is reachable with the keyboard and stated in the shortcut list.
  - 3. No action is hidden until a developer setting is turned on.
  - 4. The help lists the four actions and how to open the menu, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no submenu exists.
  - 7. A test asserts every action is in the shortcut list.
- **Data:** help text.
- **API and events:** none.
- **UI:** the menu.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8000.
- **Acceptance:**
  - [ ] No submenu.
  - [ ] All reachable by keyboard.
  - [ ] Nothing behind a setting.
  - [ ] Actions stated.
- **Test plan:** unit (menu), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
