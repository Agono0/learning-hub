# 06.329 Page designer: a block the user locks against a reader

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block whose words the user highlights for a reader is DSG-26000, a page the user takes back from readers is DSG-29900, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32900 A block the user locks against a reader

- **Parent / sub-features:** child of DSG-26000, children DSG-32900.1 (the lock), DSG-32900.2 (the reader), DSG-32900.3 (limits)
- **What it does:** Stops a reader changing one block the user shares, and never stops them reading it.
- **Rules and edge cases:**
  - 1. A user locks one block against changes by a reader, on the rule in DSG-26000.
  - 2. The app never stops a reader reading a locked block, on the rule in DSG-32904.
  - 3. A user who locks it sees one plain line that readers can read but not change, on the rule in DSG-32900.
  - 4. The app never changes a locked block's own words, on the rule in DSG-32900.
  - 5. A reader who tries to change it sees it held still, on the rule in DSG-32902.
  - 6. The app never counts a locked block as a hidden one, on the rule in DSG-32904.
  - 7. A user who unlocks it sees readers change it again, on the rule in DSG-32901.
- **Data:** the block's own lock.
- **API and events:** none.
- **UI:** the block menu; states: locked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-26000.
- **Acceptance:**
  - [ ] Locked block readable.
  - [ ] Reader cannot change it.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Unlock works.
- **Test plan:** unit (lock path), manual script (lock a block and try to change it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a locked block.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-32901 A block the user locks while a reader edits it

- **Parent / sub-features:** child of DSG-32900, children DSG-32901.1 (the clash), DSG-32901.2 (the reader), DSG-32901.3 (limits)
- **What it does:** Locks a block a reader is editing and keeps what they already typed, and never throws their words away.
- **Rules and edge cases:**
  - 1. A lock lands while a reader is editing and keeps their own words, on the rule in DSG-26000.
  - 2. The app never throws away words a reader already typed, on the rule in DSG-32904.
  - 3. A reader who is editing sees one plain line that the block is now held, on the rule in DSG-32901.
  - 4. The app never keeps a change made after the lock, on the rule in DSG-32901.
  - 5. A user who locks it sees what the reader had typed, on the rule in DSG-32900.
  - 6. The app never counts a held change as a lost one, on the rule in DSG-32904.
  - 7. A user who unlocks it sees the reader carry on, on the rule in DSG-32901.
- **Data:** the block's own lock and words.
- **API and events:** none.
- **UI:** the page; states: locked mid edit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32900.
- **Acceptance:**
  - [ ] Typed words kept.
  - [ ] Nothing thrown away.
  - [ ] Line shown.
  - [ ] Later changes held.
  - [ ] Unlock continues.
- **Test plan:** unit (clash path), manual script (lock a block while a reader types in it).
- **Sources:** our design.
- **Baseline:** no rule covers a block locked while a reader edits it at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-32902 A reader who tries to change a locked block

- **Parent / sub-features:** child of DSG-32900, children DSG-32902.1 (the try), DSG-32902.2 (the reader), DSG-32902.3 (limits)
- **What it does:** Holds a locked block still when a reader tries to change it, and never hides why it will not move.
- **Rules and edge cases:**
  - 1. A reader who tries to change a locked block sees it hold still, on the rule in DSG-26000.
  - 2. The app never hides why the block will not move, on the rule in DSG-32904.
  - 3. A reader who tries sees one plain line that the user holds this block, on the rule in DSG-32902.
  - 4. The app never shows a reader the user's own reason, on the rule in DSG-32902.
  - 5. A user who reads the page as a reader sees the same line, on the rule in DSG-32900.
  - 6. The app never counts a held change as a reader's mistake, on the rule in DSG-32904.
  - 7. A reader who tries after an unlock sees the change go through, on the rule in DSG-32902.
- **Data:** the block's own lock.
- **API and events:** none.
- **UI:** the page; states: change held.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32900.
- **Acceptance:**
  - [ ] Block holds.
  - [ ] Reason shown.
  - [ ] Line shown.
  - [ ] No private reason.
  - [ ] Works after unlock.
- **Test plan:** unit (try path), manual script (change a locked block as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who tries to change a locked block at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-32903 A locked block on a page a reader copies

- **Parent / sub-features:** child of DSG-32900, children DSG-32903.1 (the copy), DSG-32903.2 (the reader), DSG-32903.3 (limits)
- **What it does:** Lets a reader copy a page with its locked blocks still locked in their own copy, and never unlocks them for them.
- **Rules and edge cases:**
  - 1. A reader who copies a page keeps its locked blocks locked, on the rule in DSG-26000.
  - 2. The app never unlocks a block in a reader's own copy, on the rule in DSG-32904.
  - 3. A reader who copies sees one plain line that some blocks come held, on the rule in DSG-32903.
  - 4. The app never changes the user's own page for a reader's copy, on the rule in DSG-32903.
  - 5. A reader who tries to change a held block in their copy sees it hold, on the rule in DSG-32900.
  - 6. The app never counts a reader's copy as the user's page, on the rule in DSG-32904.
  - 7. A user who unlocks a block later sees the reader's copy still held, on the rule in DSG-32903.
- **Data:** the block's own lock.
- **API and events:** none.
- **UI:** the page; states: copied with locks.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32900.
- **Acceptance:**
  - [ ] Locks kept in the copy.
  - [ ] Nothing unlocked.
  - [ ] Line shown.
  - [ ] User's page kept.
  - [ ] Later unlock does not reach the copy.
- **Test plan:** unit (copy path), manual script (copy a page with a locked block).
- **Sources:** our design.
- **Baseline:** no rule covers a locked block on a page a reader copies at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-32904 What a lock never changes

- **Parent / sub-features:** child of DSG-32900, children DSG-32904.1 (the limits), DSG-32904.2 (the reader), DSG-32904.3 (limits)
- **What it does:** Keeps a lock a way to hold one block still, and never a change to who reads the page or to a reader's own copy.
- **Rules and edge cases:**
  - 1. A lock never changes who can read the page, on the rule in DSG-29900.
  - 2. A lock never changes a block's own words, on the rule in DSG-32904.
  - 3. A lock never changes another block on the page, on the rule in DSG-32900.
  - 4. A lock never changes a reader's own copy of the page, on the rule in DSG-32904.
  - 5. A lock never changes what a search finds in the page, on the rule in DSG-27900.
  - 6. A lock never changes a reader's own ticks or notes, on the rule in DSG-32904.
  - 7. A lock never changes what the app stores about a reader, on the rule in DSG-32904.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any lock.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-32900.
- **Acceptance:**
  - [ ] Readers kept.
  - [ ] Words kept.
  - [ ] Other blocks kept.
  - [ ] Copies kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (lock and unlock a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a lock never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
