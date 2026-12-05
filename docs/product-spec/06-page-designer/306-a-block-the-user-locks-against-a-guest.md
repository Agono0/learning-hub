# 06.306 Page designer: a block the user locks against a guest

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A checklist a guest ticks is DSG-19400, a page the user takes back from readers is DSG-29900, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30600 A block the user locks against a guest

- **Parent / sub-features:** child of DSG-19400, children DSG-30600.1 (the lock), DSG-30600.2 (the reader), DSG-30600.3 (limits)
- **What it does:** Stops a guest from changing one block while the rest of the page stays open to them, and never hides the block's own words.
- **Rules and edge cases:**
  - 1. A locked block stays readable to a guest and cannot be changed by them, on the rule in DSG-19400.
  - 2. The app never hides a locked block's own words from a guest, on the rule in DSG-30604.
  - 3. A user who locks a block sees a plain mark on it in the editor, on the rule in DSG-30600.
  - 4. The app never locks the whole page for one locked block, on the rule in DSG-30600.
  - 5. A guest who tries to change it sees one plain line, on the rule in DSG-30601.
  - 6. The app never counts a refused change as a lost edit, on the rule in DSG-30604.
  - 7. A user who unlocks the block sees guests change it again, on the rule in DSG-30602.
- **Data:** the block's own lock state.
- **API and events:** none.
- **UI:** the block editor; states: locked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-19400.
- **Acceptance:**
  - [ ] Readable to guests.
  - [ ] Not changeable.
  - [ ] Mark in the editor.
  - [ ] Rest of the page open.
  - [ ] Unlock restores editing.
- **Test plan:** unit (lock path), manual script (lock a block and try to edit it as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a block locked against a guest.
- **Arabic and RTL:** The mark and the line read in the reader's own direction.

### DSG-30601 A guest who tries to change a locked block

- **Parent / sub-features:** child of DSG-30600, children DSG-30601.1 (the try), DSG-30601.2 (the reader), DSG-30601.3 (limits)
- **What it does:** Tells a guest plainly that one block is locked, and never pretends their change went through.
- **Rules and edge cases:**
  - 1. A guest who tries to change a locked block sees one plain line, on the rule in DSG-30600.
  - 2. The app never shows a guest their change as saved, on the rule in DSG-30604.
  - 3. A guest who sees the line keeps their own words in their own draft, on the rule in DSG-30601.
  - 4. The app never sends a guest's own words to the user from a locked block, on the rule in DSG-30601.
  - 5. A user who opens the page sees no change from the guest, on the rule in DSG-30600.
  - 6. The app never counts a refused try as a broken page, on the rule in DSG-30604.
  - 7. A guest who tries twice sees the same line, on the rule in DSG-30601.
- **Data:** none.
- **API and events:** none.
- **UI:** the block for a guest; states: refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing shown as saved.
  - [ ] Guest's own draft kept.
  - [ ] Nothing sent to the user.
  - [ ] Same line on a second try.
- **Test plan:** unit (refusal path), manual script (edit a locked block as a guest and reload).
- **Sources:** our design.
- **Baseline:** no rule covers a guest who tries to change a locked block at commit 37105ab.
- **Arabic and RTL:** The line reads in the guest's own direction.

### DSG-30602 A lock the user removes

- **Parent / sub-features:** child of DSG-30600, children DSG-30602.1 (the unlock), DSG-30602.2 (the reader), DSG-30602.3 (limits)
- **What it does:** Opens a block to guests again when the user unlocks it, and never keeps a refused change from before.
- **Rules and edge cases:**
  - 1. An unlocked block can be changed by a guest at once, on the rule in DSG-30600.
  - 2. The app never applies a change a guest was refused before the unlock, on the rule in DSG-30604.
  - 3. A user who unlocks sees the plain mark go from the editor, on the rule in DSG-30602.
  - 4. The app never keeps the lock on another block the user did not unlock, on the rule in DSG-30602.
  - 5. A guest who opens the page again can change the block, on the rule in DSG-30600.
  - 6. The app never counts an unlock as a page share, on the rule in DSG-30604.
  - 7. A user who locks it again sees guests refused as before, on the rule in DSG-30602.
- **Data:** the block's own lock state.
- **API and events:** none.
- **UI:** the block editor; states: unlocked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30600.
- **Acceptance:**
  - [ ] Change allowed at once.
  - [ ] Old refusal not applied.
  - [ ] Mark gone.
  - [ ] Other locks kept.
  - [ ] Relock works.
- **Test plan:** unit (unlock path), manual script (unlock a block and edit it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a lock the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-30603 A locked block on a page a guest copies

- **Parent / sub-features:** child of DSG-30600, children DSG-30603.1 (the copy), DSG-30603.2 (the reader), DSG-30603.3 (limits)
- **What it does:** Carries a locked block's own words into a copy, and never carries the lock with them.
- **Rules and edge cases:**
  - 1. A copied page keeps a locked block's own words, on the rule in DSG-30600.
  - 2. The app never carries the lock into the copy, on the rule in DSG-30604.
  - 3. A guest who copies sees the block editable in their own copy, on the rule in DSG-30603.
  - 4. The app never sends the guest's own copy changes back to the user, on the rule in DSG-30603.
  - 5. A user who copies their own page sees the lock left behind, on the rule in DSG-30600.
  - 6. The app never counts a copy as an unlock of the original, on the rule in DSG-30604.
  - 7. A user who wants the lock in the copy sets it there, on the rule in DSG-30603.
- **Data:** the block's own words.
- **API and events:** none.
- **UI:** the copy; states: copied page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30600.
- **Acceptance:**
  - [ ] Words carried.
  - [ ] Lock left behind.
  - [ ] Editable in the copy.
  - [ ] Nothing sent back.
  - [ ] Original still locked.
- **Test plan:** unit (copy path), manual script (copy a page with a locked block and edit the copy).
- **Sources:** our design.
- **Baseline:** no rule covers a locked block on a page a guest copies at commit 37105ab.
- **Arabic and RTL:** The words keep their own direction.

### DSG-30604 What a lock never changes

- **Parent / sub-features:** child of DSG-30600, children DSG-30604.1 (the limits), DSG-30604.2 (the reader), DSG-30604.3 (limits)
- **What it does:** Keeps a lock a rule about who may change one block, and never a change to the page, its style or a reader's own view.
- **Rules and edge cases:**
  - 1. A lock never changes a block's own words, on the rule in DSG-30604.
  - 2. A lock never changes the page's own guest link, on the rule in DSG-26800.
  - 3. A lock never changes another block's own settings, on the rule in DSG-30604.
  - 4. A lock never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A lock never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A lock never changes the block's own position on the page, on the rule in DSG-30604.
  - 7. A lock never changes what the app stores about a reader, on the rule in DSG-30604.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any lock.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30600.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Guest link kept.
  - [ ] Other blocks kept.
  - [ ] Search kept.
  - [ ] Position kept.
- **Test plan:** unit (no stored change), manual script (lock and unlock a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a lock never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
