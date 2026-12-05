# 06.368 Page designer: a block the user locks against editing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block kept behind a password is DSG-35000, a page whose earlier version the user keeps is DSG-35300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-36800 A block the user locks against editing

- **Parent / sub-features:** child of DSG-35000, children DSG-36800.1 (the lock), DSG-36800.2 (the user), DSG-36800.3 (limits)
- **What it does:** Locks a block so nobody edits it by accident, and never locks it against a reader who only wants to read.
- **Rules and edge cases:**
  - 1. A user locks a block against editing, on the rule in DSG-35000.
  - 2. The app never locks a block against reading, on the rule in DSG-36804.
  - 3. A user who locks one sees it marked in plain words, on the rule in DSG-36800.
  - 4. The app never changes the block's own words for the lock, on the rule in DSG-36800.
  - 5. A reader who looks reads it as before, on the rule in DSG-36802.
  - 6. The app never counts a locked block as a hidden one, on the rule in DSG-36804.
  - 7. A user who unlocks it sees it editable again, on the rule in DSG-36801.
- **Data:** the block's own lock state.
- **API and events:** none.
- **UI:** the block editor; states: locked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35000.
- **Acceptance:**
  - [ ] Lock works.
  - [ ] Reading unaffected.
  - [ ] Mark shown.
  - [ ] Words kept.
  - [ ] Unlock works.
- **Test plan:** unit (lock path), manual script (lock a block and try to type in it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers locking a block against editing.
- **Arabic and RTL:** The mark sits on the user's own side of the block.

### DSG-36801 An edit a locked block refuses

- **Parent / sub-features:** child of DSG-36800, children DSG-36801.1 (the refusal), DSG-36801.2 (the user), DSG-36801.3 (limits)
- **What it does:** Refuses an edit to a locked block in plain words, and never throws the user's typing away without telling them.
- **Rules and edge cases:**
  - 1. A locked block refuses an edit in plain words, on the rule in DSG-35000.
  - 2. The app never throws a user's own typing away without telling them, on the rule in DSG-36804.
  - 3. A user who tries sees the refusal and a way to unlock, on the rule in DSG-36801.
  - 4. The app never changes the block's own words for the refusal, on the rule in DSG-36801.
  - 5. A user who unlocks sees the block open for typing, on the rule in DSG-36800.
  - 6. The app never counts a refusal as a lost edit, on the rule in DSG-36804.
  - 7. A user who types elsewhere sees that block take the words, on the rule in DSG-36801.
- **Data:** the block's own lock state.
- **API and events:** none.
- **UI:** the block editor; states: edit refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36800.
- **Acceptance:**
  - [ ] Refusal plain.
  - [ ] Nothing lost silently.
  - [ ] Unlock offered.
  - [ ] Words kept.
  - [ ] Typing works after unlock.
- **Test plan:** unit (refusal path), manual script (type into a locked block).
- **Sources:** our design.
- **Baseline:** no rule covers an edit a locked block refuses at commit 37105ab.
- **Arabic and RTL:** The refusal reads in the user's own direction.

### DSG-36802 A locked block a co-editor opens

- **Parent / sub-features:** child of DSG-36800, children DSG-36802.1 (the co-editor), DSG-36802.2 (the co-editor), DSG-36802.3 (limits)
- **What it does:** Shows a co-editor the lock in plain words, and never lets them unlock a block the owner locked.
- **Rules and edge cases:**
  - 1. A co-editor sees the lock in plain words, on the rule in DSG-35000.
  - 2. The app never lets a co-editor unlock a block the owner locked, on the rule in DSG-36804.
  - 3. A co-editor who opens it sees who can unlock, on the rule in DSG-36802.
  - 4. The app never changes the block's own words for the co-editor, on the rule in DSG-36802.
  - 5. A co-editor who reads on sees the rest of the page editable, on the rule in DSG-36800.
  - 6. The app never counts the lock as a removed block, on the rule in DSG-36804.
  - 7. A co-editor who asks the owner sees a plain way to do it, on the rule in DSG-36802.
- **Data:** the block's own lock state.
- **API and events:** none.
- **UI:** the page; states: locked for a co-editor.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36800.
- **Acceptance:**
  - [ ] Lock shown.
  - [ ] Nobody else unlocks.
  - [ ] Who can unlock named.
  - [ ] Words kept.
  - [ ] Rest editable.
- **Test plan:** unit (co-editor path), manual script (open a locked page as a co-editor).
- **Sources:** our design.
- **Baseline:** no rule covers a locked block a co-editor opens at commit 37105ab.
- **Arabic and RTL:** The line reads in the co-editor's own direction.

### DSG-36803 A lock the user keeps through a new version

- **Parent / sub-features:** child of DSG-36800, children DSG-36803.1 (the version), DSG-36803.2 (the user), DSG-36803.3 (limits)
- **What it does:** Keeps a block locked in a version the user saves, and never leaves the lock off in the copy.
- **Rules and edge cases:**
  - 1. A saved version keeps its locked blocks locked, on the rule in DSG-35300.
  - 2. The app never leaves a lock off in a saved copy, on the rule in DSG-36804.
  - 3. A user who saves a version sees the locks named, on the rule in DSG-36803.
  - 4. The app never changes the block's own words for the version, on the rule in DSG-36803.
  - 5. A reader who opens the version reads the block as before, on the rule in DSG-36800.
  - 6. The app never counts the lock as a change in the version, on the rule in DSG-36804.
  - 7. A user who restores the version sees the locks back, on the rule in DSG-36803.
- **Data:** the block's own lock state.
- **API and events:** none.
- **UI:** the version list; states: locked blocks kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36800.
- **Acceptance:**
  - [ ] Locks kept.
  - [ ] Nothing unlocked.
  - [ ] Locks named.
  - [ ] Words kept.
  - [ ] Restore keeps them.
- **Test plan:** unit (version path), manual script (save a version with a locked block and open it).
- **Sources:** our design.
- **Baseline:** no rule covers a lock kept through a new version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-36804 What a lock never changes

- **Parent / sub-features:** child of DSG-36800, children DSG-36804.1 (the limits), DSG-36804.2 (the reader), DSG-36804.3 (limits)
- **What it does:** Keeps a lock a rule about editing, and never a change to who reads the page or what it says.
- **Rules and edge cases:**
  - 1. A lock never changes who reads the page, on the rule in DSG-36804.
  - 2. A lock never changes the block's own words, on the rule in DSG-36804.
  - 3. A lock never changes the page's own block order, on the rule in DSG-36804.
  - 4. A lock never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A lock never changes what a reader's own search finds, on the rule in DSG-36804.
  - 6. A lock never changes the printed sheet's own blocks, on the rule in DSG-32700.
  - 7. A lock never changes another block's own lock, on the rule in DSG-36804.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any lock.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36800.
- **Acceptance:**
  - [ ] Reading kept.
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Search kept.
  - [ ] Other locks kept.
- **Test plan:** unit (no stored change), manual script (lock a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a lock never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
