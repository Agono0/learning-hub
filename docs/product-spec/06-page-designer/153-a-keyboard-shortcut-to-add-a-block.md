# 06.153 Page designer: a keyboard shortcut to add a block

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block kind picker is DSG-10800 and the shortcut help sheet is DSG-6700. Shortcut settings live in `apps/web/src/lib/shortcut-overrides.ts`.

### DSG-15300 A shortcut that adds a block

- **Parent / sub-features:** child of DSG-10800, children DSG-15300.1 (the shortcut), DSG-15300.2 (the block), DSG-15300.3 (limits)
- **What it does:** Adds a block under the one the user is on without reaching for the menu.
- **Rules and edge cases:**
  - 1. A shortcut adds a block under the block the user is on and the app never adds it at the end of the page.
  - 2. The new block is a plain text block and the app never reuses the last kind without the user asking.
  - 3. The app puts the cursor in the new block and the user types at once.
  - 4. The app never adds a block while the user is typing inside another block, on the rule in DSG-15301.
  - 5. A shortcut pressed on a page the user cannot edit does nothing.
  - 6. The app never adds two blocks for one press.
  - 7. The app never shows a line after a block is added.
- **Data:** none.
- **API and events:** POST `/api/blocks`; emits `block.created`.
- **UI:** the page body; states: block added, cursor in the new block.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), web lib `apps/web/src/lib/shortcut-overrides.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-10800, DSG-6700.
- **Acceptance:**
  - [ ] Added under the current block.
  - [ ] Plain text block.
  - [ ] Cursor in the new block.
  - [ ] One block per press.
  - [ ] Nothing on a page the user cannot edit.
- **Test plan:** unit (shortcut handler), UI (press the shortcut), manual script (add three blocks with the keyboard).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/shortcut-overrides.ts` holds shortcut settings at commit 37105ab and no shortcut adds a block.
- **Arabic and RTL:** Direction independent.

### DSG-15301 A shortcut pressed inside a block's text

- **Parent / sub-features:** child of DSG-15300, children DSG-15301.1 (the text), DSG-15301.2 (the words), DSG-15301.3 (limits)
- **What it does:** Keeps a typing user's keystrokes inside their block, so a shortcut never cuts a sentence in two.
- **Rules and edge cases:**
  - 1. A shortcut pressed inside a block's text adds no block and the app never splits the text.
  - 2. The app never takes a key that belongs to the user's own input method while a letter is being composed.
  - 3. A shortcut pressed with the cursor at the start of a block adds a block above it and the app never moves the text.
  - 4. The app never treats a shortcut pressed in a code block as a request for a new block, on the rule in DSG-14400.
  - 5. The app never shows a line about a shortcut not applying.
  - 6. A shortcut pressed in a table cell adds no block and the app never leaves the cell.
  - 7. The app never changes a block's text when a shortcut does not apply.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: cursor in text, cursor at the start.
- **Repo placement:** core block module (new), web lib `apps/web/src/lib/shortcut-overrides.ts`.
- **Dependencies:** DSG-15300, DSG-14400.
- **Acceptance:**
  - [ ] No block added in text.
  - [ ] Composing letters safe.
  - [ ] Start of a block adds above.
  - [ ] Code block unaffected.
  - [ ] Table cell unaffected.
- **Test plan:** unit (key context), UI (press inside text), manual script (press with a cursor mid sentence).
- **Sources:** our design.
- **Baseline:** `[ ]` no shortcut adds a block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15302 A shortcut the user changes

- **Parent / sub-features:** child of DSG-15300, children DSG-15302.1 (the change), DSG-15302.2 (a clash), DSG-15302.3 (limits)
- **What it does:** Lets the user put the add a block shortcut on keys they already use, without it fighting another shortcut.
- **Rules and edge cases:**
  - 1. A shortcut the user changes takes the new keys at once and the app never needs a restart.
  - 2. The app refuses a key combination another shortcut already uses and says in one line which one it is.
  - 3. The app never takes a combination the operating system holds, such as the browser's own tab keys.
  - 4. A changed shortcut is kept across a restart and the app never falls back to the old keys.
  - 5. The app never changes a shortcut on its own and never moves one because of a clash.
  - 6. The app shows the changed shortcut in the help sheet, on the rule in DSG-6700.
  - 7. The app never shows a line after a shortcut is set.
- **Data:** shortcut settings in the app's own store; no new column.
- **API and events:** none.
- **UI:** the shortcut settings; states: set, clash, system key.
- **Repo placement:** core block module (new), web lib `apps/web/src/lib/shortcut-overrides.ts`.
- **Dependencies:** DSG-15300, DSG-6700.
- **Acceptance:**
  - [ ] New keys work at once.
  - [ ] Clash refused with one line.
  - [ ] System keys refused.
  - [ ] Kept across a restart.
  - [ ] Help sheet updated.
- **Test plan:** unit (clash check), UI (set a clashing shortcut), manual script (change the shortcut, restart).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/shortcut-overrides.ts` holds shortcut settings at commit 37105ab and no add a block shortcut exists.
- **Arabic and RTL:** Direction independent.

### DSG-15303 A shortcut on a page with no blocks

- **Parent / sub-features:** child of DSG-15300, children DSG-15303.1 (the empty page), DSG-15303.2 (the first block), DSG-15303.3 (limits)
- **What it does:** Puts the first block on an empty page with the same keys, without the app needing a place to put it under.
- **Rules and edge cases:**
  - 1. A shortcut on a page with no blocks adds the first block and the app never leaves the page empty.
  - 2. The app puts the cursor in that block and the user types at once.
  - 3. The app never shows an empty state instead of the block the user asked for.
  - 4. The app never adds two blocks for the first press.
  - 5. A page the user cannot edit stays empty and the app never adds a block to it.
  - 6. The app never shows a line about a page with no blocks.
  - 7. A shortcut pressed again adds a second block under the first.
- **Data:** none.
- **API and events:** POST `/api/blocks`.
- **UI:** the page body; states: empty page, first block.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-15300, DSG-15301.
- **Acceptance:**
  - [ ] First block added.
  - [ ] Cursor in it.
  - [ ] One block per press.
  - [ ] Read only page stays empty.
  - [ ] Second press adds another.
- **Test plan:** unit (empty page path), UI (press on an empty page), manual script (new page, two presses).
- **Sources:** our design.
- **Baseline:** `[ ]` no shortcut adds a block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15304 What the shortcut never does

- **Parent / sub-features:** child of DSG-15300, children DSG-15304.1 (no other action), DSG-15304.2 (no report), DSG-15304.3 (limits)
- **What it does:** Keeps the shortcut to one job and never a key that does something else when the user did not ask.
- **Rules and edge cases:**
  - 1. The shortcut adds a block and does nothing else, and the app never saves, prints or shares on the same keys.
  - 2. The app never adds a block from a shortcut on a page the user is not looking at.
  - 3. The app never counts shortcut presses and never reports them.
  - 4. The app never sends a block's text anywhere on a shortcut.
  - 5. The app never adds a block of a kind the user did not pick.
  - 6. The app never keeps a shortcut press waiting and adds the block later.
  - 7. The help states in one sentence what the shortcut does and which keys it uses.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15300.
- **Acceptance:**
  - [ ] One job only.
  - [ ] Nothing counted.
  - [ ] Nothing sent.
  - [ ] Kind as picked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call runs on a shortcut, manual script (press the shortcut on a page in a background tab).
- **Sources:** our design.
- **Baseline:** `[ ]` no shortcut adds a block at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
