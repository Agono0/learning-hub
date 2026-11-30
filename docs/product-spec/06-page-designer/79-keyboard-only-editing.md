# 06.79 Page designer: editing with a keyboard only

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from the designer shell and `apps/web/src/lib/shortcut-overrides.ts`. Everything below is our design unless a Sources line says otherwise. Shortcuts are DSG-2500s and focus order is DSG-2600s; this covers a user with no pointer.

### DSG-7900 Reaching every control by keyboard

- **Parent / sub-features:** child of DSG-2600, children DSG-7900.1 (order), DSG-7900.2 (visible focus), DSG-7900.3 (limits)
- **What it does:** Makes the page work without a pointer, since a page builder that needs a mouse excludes people.
- **Rules and edge cases:**
  - 1. Every control on the page is reachable with the keyboard, in the order it appears on screen.
  - 2. The focused control shows a focus ring in the app's focus colour, and the ring is never hidden by a block.
  - 3. Focus never gets stuck inside a block, and escape always returns focus to the page.
  - 4. The app never traps focus in a dialog that has no close control.
  - 5. A test asserts the tab order matches the visual order.
  - 6. A test asserts a visible focus ring on every control.
  - 7. A test asserts focus leaves every block.
- **Data:** none.
- **API and events:** none.
- **UI:** the page grid and settings.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-2600.
- **Acceptance:**
  - [ ] All controls reachable.
  - [ ] Focus ring visible.
  - [ ] No focus trap.
  - [ ] Escape returns to the page.
- **Test plan:** keyboard walkthrough, unit (order).
- **Sources:** our design.
- **Baseline:** `[ ]` keyboard path unstated.
- **Arabic and RTL:** Focus order follows the mirrored layout.

### DSG-7901 Moving and resizing a block by keyboard

- **Parent / sub-features:** child of DSG-7900, children DSG-7901.1 (move), DSG-7901.2 (resize), DSG-7901.3 (limits)
- **What it does:** Gives the keyboard the same reach as a drag, since drag only is a wall.
- **Rules and edge cases:**
  - 1. With a block focused, the arrow keys move it one cell, and the move is announced in one line that states the new column and row.
  - 2. Holding shift with the arrows resizes the block by one cell, and the new size is announced the same way.
  - 3. A move or resize that would leave the grid is clamped and announced as the edge (DSG-7700).
  - 4. Each key press is one undo step, and undo puts the block back one cell (DSG-4300).
  - 5. A test asserts one cell per press.
  - 6. A test asserts clamping at the edge.
  - 7. A test asserts one undo step per press.
- **Data:** block position, size.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7900.
- **Acceptance:**
  - [ ] Arrows move one cell.
  - [ ] Shift arrows resize.
  - [ ] Clamped at the edge.
  - [ ] One undo step per press.
- **Test plan:** keyboard test, unit (undo steps).
- **Sources:** our design.
- **Baseline:** `[ ]` keyboard move not built.
- **Arabic and RTL:** Arrow direction follows the layout direction.

### DSG-7902 The shortcuts a user can change

- **Parent / sub-features:** child of DSG-7900, children DSG-7902.1 (list), DSG-7902.2 (conflict), DSG-7902.3 (limits)
- **What it does:** Keeps the designer's own keys from fighting the user's changes.
- **Rules and edge cases:**
  - 1. The page's shortcuts are listed in the settings with their current keys, and each can be changed.
  - 2. A key already used by the device or the browser is refused with one line naming the key, and the old key stays.
  - 3. A shortcut changed by the user applies to the designer only and never to the rest of the app.
  - 4. The arrow key move cannot be unbound, since a block with no way to move is stuck.
  - 5. A test asserts a taken key is refused.
  - 6. A test asserts the change stays in the designer.
  - 7. A test asserts the arrow keys cannot be unbound.
- **Data:** shortcut overrides.
- **API and events:** none.
- **UI:** settings.
- **Repo placement:** shortcut overrides.
- **Dependencies:** DSG-7900.
- **Acceptance:**
  - [ ] Shortcuts listed.
  - [ ] Taken key refused.
  - [ ] Designer only.
  - [ ] Arrows always bound.
- **Test plan:** unit (conflict), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` overrides exist for the app, not the designer.
- **Arabic and RTL:** Key names render left to right.

### DSG-7903 Adding a block without a pointer

- **Parent / sub-features:** child of DSG-7900, children DSG-7903.1 (picker), DSG-7903.2 (place), DSG-7903.3 (limits)
- **What it does:** Makes adding a block a keyboard path rather than a drag from a tray.
- **Rules and edge cases:**
  - 1. The block picker opens from a shortcut and from a control reachable by tab, and its list is walked with the arrows.
  - 2. Choosing a block places it after the focused block, or at the grid origin when nothing is focused.
  - 3. The new block takes focus, so the next key press acts on it.
  - 4. The app never requires a drag from a tray to add a block.
  - 5. A test asserts the picker opens by keyboard.
  - 6. A test asserts the new block takes focus.
  - 7. A test asserts no drag only path exists.
- **Data:** block position.
- **API and events:** none.
- **UI:** the picker and grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7900.
- **Acceptance:**
  - [ ] Picker by keyboard.
  - [ ] Placed after focus.
  - [ ] New block focused.
  - [ ] No drag required.
- **Test plan:** keyboard test, unit (placement).
- **Sources:** our design.
- **Baseline:** `[ ]` keyboard add not built.
- **Arabic and RTL:** The picker mirrors.

### DSG-7904 What the keyboard path does not promise

- **Parent / sub-features:** child of DSG-7900, children DSG-7904.1 (no command palette), DSG-7904.2 (wording), DSG-7904.3 (limits)
- **What it does:** Keeps the designer from growing a command surface it does not have.
- **Rules and edge cases:**
  - 1. There is no command palette, no searchable command list and no key sequence language.
  - 2. No copy calls the designer keyboard first, keyboard driven or fully accessible, since that would claim more than the tests cover.
  - 3. The app never binds a single key with no modifier to a destructive action.
  - 4. The help lists the shortcuts and states that arrow keys move a focused block, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no palette exists.
  - 7. A test asserts no unmodified destructive key.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7900.
- **Acceptance:**
  - [ ] No palette.
  - [ ] No accessibility claim.
  - [ ] No bare destructive key.
  - [ ] Shortcuts listed.
- **Test plan:** copy review, unit (key map).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
