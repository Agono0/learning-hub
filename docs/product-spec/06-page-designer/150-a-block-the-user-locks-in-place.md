# 06.150 Page designer: a block the user locks in place

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page the user locks is DSG-13800 and a block the user hides is DSG-14100. Blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-15000 A block the user locks in place

- **Parent / sub-features:** child of DSG-4000, children DSG-15000.1 (the lock), DSG-15000.2 (the block), DSG-15000.3 (limits)
- **What it does:** Keeps one block from moving or changing while the rest of the page stays editable.
- **Rules and edge cases:**
  - 1. A block the user locks keeps its text, its kind and its place and the app never changes any of them.
  - 2. The app keeps the lock with the block and shows the block locked the next time the page is opened.
  - 3. A locked block still moves when the blocks around it move and the app never pins it to a screen position.
  - 4. The app never locks a block on its own and never locks one for being long.
  - 5. The user unlocks a block from the block's own menu and the app never asks for a password.
  - 6. The lock belongs to the block and the app never locks another block or the whole page, on the rule in DSG-13800.
  - 7. The app never shows a line after a block is locked.
- **Data:** blocks.locked (boolean, default false), migration 040, on the block row.
- **API and events:** PATCH `/api/blocks/:id` with `locked`; emits `block.updated`.
- **UI:** the block menu; states: locked, unlocked, saving.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-13800, DSG-14100.
- **Acceptance:**
  - [ ] Text and kind kept.
  - [ ] Place kept relative to others.
  - [ ] Lock kept on reopen.
  - [ ] Unlock needs no password.
  - [ ] No line shown.
- **Test plan:** unit (locked flag round trip), UI (block menu), manual script (lock a block, try to move it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores block rows at commit 37105ab and carries no lock on a block.
- **Arabic and RTL:** Direction independent.

### DSG-15001 A locked block the user tries to change

- **Parent / sub-features:** child of DSG-15000, children DSG-15001.1 (the edit), DSG-15001.2 (the keys), DSG-15001.3 (limits)
- **What it does:** Keeps a locked block from taking an edit through a cursor, a key or a drag.
- **Rules and edge cases:**
  - 1. A locked block takes no typing and the app never opens a cursor in it.
  - 2. The app never deletes a locked block, whatever key the user presses.
  - 3. The app never moves a locked block with the arrow keys, on the rule in DSG-12200.
  - 4. The app never drags a locked block to a new place, on the rule in DSG-14900.
  - 5. A user who presses a key on a locked block sees nothing happen and the app never shows a line saying why.
  - 6. The app still lets the user copy a locked block and the copy lands unlocked on the page it goes to, on the rule in DSG-13100.
  - 7. The app never shows the block's own menu as if the block were editable.
- **Data:** none beyond blocks.locked.
- **API and events:** PATCH on a locked block returns a plain refusal.
- **UI:** the page body; states: block locked, copy offered.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15000, DSG-12200, DSG-14900.
- **Acceptance:**
  - [ ] No cursor.
  - [ ] No deletion.
  - [ ] No move by keys.
  - [ ] No drag.
  - [ ] Copy still works.
- **Test plan:** unit (edit guard), UI (keys on a locked block), manual script (lock a block, drag it).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock on a block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15002 A locked block and the page's own undo

- **Parent / sub-features:** child of DSG-15000, children DSG-15002.1 (the undo), DSG-15002.2 (the lock), DSG-15002.3 (limits)
- **What it does:** Keeps an undo from changing a block the user locked after the change it would take back.
- **Rules and edge cases:**
  - 1. An undo of a change made to a block before the user locked it puts the block back and keeps the lock.
  - 2. The app never takes back a lock and never unlocks a block through undo.
  - 3. The app never undoes a change to a locked block that was made after the lock.
  - 4. A block locked in the same minute it was changed is put back by an undo and stays locked.
  - 5. The app never shows a line about a locked block and undo.
  - 6. An undo of a delete of a block that was locked puts the block back locked.
  - 7. The app never applies an undo to a locked block on another page, on the rule in DSG-13701.
- **Data:** none beyond the edit stack and blocks.locked.
- **API and events:** none.
- **UI:** the page body; states: undo after a lock, undo of a delete.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-15000, DSG-13700, DSG-13701.
- **Acceptance:**
  - [ ] Change taken back, lock kept.
  - [ ] Lock never undone.
  - [ ] Deleted locked block comes back locked.
  - [ ] No line shown.
  - [ ] Other pages untouched.
- **Test plan:** unit (undo across a lock), manual script (change a block, lock it, undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock on a block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15003 A page with several locked blocks

- **Parent / sub-features:** child of DSG-15000, children DSG-15003.1 (the page), DSG-15003.2 (a move), DSG-15003.3 (limits)
- **What it does:** Keeps a page usable when the blocks the user wants fixed are locked and the rest can move.
- **Rules and edge cases:**
  - 1. A page with several locked blocks keeps them in their places when an unlocked block moves around them, on the rule in DSG-14900.
  - 2. The app never lets an unlocked block land inside a locked block and puts it before or after.
  - 3. The app never changes the order of two locked blocks.
  - 4. The app shows a locked block with the same look as any other and the app never shades it or dims it.
  - 5. The app never hides the page's own lock control because some blocks are locked.
  - 6. The app never shows a count of locked blocks.
  - 7. The app never shows a line about a page with locked blocks.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: several locked blocks, move around them.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-15000, DSG-14900.
- **Acceptance:**
  - [ ] Locked blocks stay put.
  - [ ] No block inside a locked one.
  - [ ] Order of locked blocks kept.
  - [ ] Same look as any block.
  - [ ] No count shown.
- **Test plan:** unit (move around a locked block), UI (page with three locked blocks), manual script (drag a block past a locked one).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock on a block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15004 What a block lock never does

- **Parent / sub-features:** child of DSG-15000, children DSG-15004.1 (no secret), DSG-15004.2 (no report), DSG-15004.3 (limits)
- **What it does:** Keeps a block lock an editing guard and never a secret or a share.
- **Rules and edge cases:**
  - 1. A block lock never hides a block and the app never presents it as privacy, on the rule in DSG-14104.
  - 2. A person who can edit the page can unlock a block and the app never keeps the lock from them.
  - 3. The app never asks for a password or a code to unlock a block.
  - 4. The app never reports a lock and never counts locked blocks.
  - 5. The app never stops a page being printed, exported or backed up because a block is locked, on the rule in DSG-9500.
  - 6. The app never tells another person that a block was locked.
  - 7. The help states in one sentence that a block lock stops changes to that block.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15000, DSG-14104, DSG-9500.
- **Acceptance:**
  - [ ] Block not hidden.
  - [ ] No password.
  - [ ] Nothing reported.
  - [ ] Print and backup still work.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (lock a block, print the page), check no share path reads the lock.
- **Sources:** our design.
- **Baseline:** `[ ]` no lock on a block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
