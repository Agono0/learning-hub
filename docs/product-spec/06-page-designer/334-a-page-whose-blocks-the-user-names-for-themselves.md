# 06.334 Page designer: a page whose own blocks the user names for themselves

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose blocks the user reorders with a handle is DSG-25500, a block the user hides from the page is DSG-14100, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33400 A page whose own blocks the user names for themselves

- **Parent / sub-features:** child of DSG-25500, children DSG-33400.1 (the names), DSG-33400.2 (the reader), DSG-33400.3 (limits)
- **What it does:** Lets the user name a block for their own use in the editor, and never shows that name to a reader.
- **Rules and edge cases:**
  - 1. A user names a block for their own use, on the rule in DSG-25500.
  - 2. The app never shows a block's own name to a reader, on the rule in DSG-33404.
  - 3. A user who names it sees the name beside the block in the editor, on the rule in DSG-33400.
  - 4. The app never changes a block's own words for a name, on the rule in DSG-33400.
  - 5. A reader sees the block without its name, on the rule in DSG-33402.
  - 6. The app never counts a name as a heading, on the rule in DSG-33404.
  - 7. A user who renames it sees the new name in the editor at once, on the rule in DSG-33401.
- **Data:** each block's own name.
- **API and events:** none.
- **UI:** the block menu; states: named.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-25500.
- **Acceptance:**
  - [ ] Name in the editor.
  - [ ] Never shown to readers.
  - [ ] Name beside the block.
  - [ ] Words kept.
  - [ ] Rename works.
- **Test plan:** unit (name path), manual script (name two blocks and open the page as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers a block named for the user.
- **Arabic and RTL:** The name reads in the user's own direction.

### DSG-33401 A block whose own name the user reuses

- **Parent / sub-features:** child of DSG-33400, children DSG-33401.1 (the repeat), DSG-33401.2 (the reader), DSG-33401.3 (limits)
- **What it does:** Lets two blocks carry the same name and says plainly which is which, and never renames one to keep them apart.
- **Rules and edge cases:**
  - 1. Two blocks can carry the same name, on the rule in DSG-25500.
  - 2. The app never renames a block to keep two names apart, on the rule in DSG-33404.
  - 3. A user who reuses a name sees which block is which by its place, on the rule in DSG-33401.
  - 4. The app never changes a block's own order for a name, on the rule in DSG-33401.
  - 5. A reader sees neither name, on the rule in DSG-33400.
  - 6. The app never counts two names as one block, on the rule in DSG-33404.
  - 7. A user who renames one of them sees the other kept, on the rule in DSG-33401.
- **Data:** each block's own name.
- **API and events:** none.
- **UI:** the block list; states: two same names.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33400.
- **Acceptance:**
  - [ ] Same names allowed.
  - [ ] Nothing renamed.
  - [ ] Place tells them apart.
  - [ ] Order kept.
  - [ ] One rename only.
- **Test plan:** unit (repeat path), manual script (name two blocks the same).
- **Sources:** our design.
- **Baseline:** no rule covers a block name the user reuses at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own text.

### DSG-33402 A block the user finds by its own name

- **Parent / sub-features:** child of DSG-33400, children DSG-33402.1 (the find), DSG-33402.2 (the reader), DSG-33402.3 (limits)
- **What it does:** Finds a block by the name the user gave it, and never finds it by words a reader can see.
- **Rules and edge cases:**
  - 1. A user finds a block by the name they gave it, on the rule in DSG-25500.
  - 2. The app never shows a reader's own search the block names, on the rule in DSG-33404.
  - 3. A user who searches sees the block open in the editor, on the rule in DSG-33402.
  - 4. The app never changes the page's own words for a find, on the rule in DSG-33402.
  - 5. A reader who searches the page sees only its own visible words, on the rule in DSG-33400.
  - 6. The app never counts a name as visible text, on the rule in DSG-33404.
  - 7. A user who searches a name no block has sees one plain line, on the rule in DSG-33402.
- **Data:** each block's own name.
- **API and events:** none.
- **UI:** the editor; states: found by name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33400.
- **Acceptance:**
  - [ ] Found by name.
  - [ ] Readers cannot search names.
  - [ ] Block opens.
  - [ ] Words kept.
  - [ ] Miss stated.
- **Test plan:** unit (find path), manual script (find a block by its name).
- **Sources:** our design.
- **Baseline:** no rule covers finding a block by its own name at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33403 A block name on a page the user shares for editing

- **Parent / sub-features:** child of DSG-33400, children DSG-33403.1 (the share), DSG-33403.2 (the reader), DSG-33403.3 (limits)
- **What it does:** Shows block names to another person the user shares the page with for editing, and never shows them to a reader.
- **Rules and edge cases:**
  - 1. A person the user shares the page with for editing sees the block names, on the rule in DSG-25500.
  - 2. The app never shows a block name to a reader, on the rule in DSG-33404.
  - 3. A person who edits sees the names beside the blocks, on the rule in DSG-33403.
  - 4. The app never changes a block's own name for a second editor, on the rule in DSG-33403.
  - 5. A reader of the same page sees the blocks without names, on the rule in DSG-33400.
  - 6. The app never counts an editor as a reader, on the rule in DSG-33404.
  - 7. A user who stops sharing for editing sees the names hidden from that person, on the rule in DSG-33403.
- **Data:** each block's own name.
- **API and events:** none.
- **UI:** the page; states: shared for editing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33400.
- **Acceptance:**
  - [ ] Editors see names.
  - [ ] Readers do not.
  - [ ] Names beside blocks.
  - [ ] Names kept.
  - [ ] Stopping hides them.
- **Test plan:** unit (share path), manual script (share a page for editing and check both views).
- **Sources:** our design.
- **Baseline:** no rule covers a block name on a page shared for editing at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own text.

### DSG-33404 What a block name never changes

- **Parent / sub-features:** child of DSG-33400, children DSG-33404.1 (the limits), DSG-33404.2 (the reader), DSG-33404.3 (limits)
- **What it does:** Keeps a name a label for the user, and never a change to the page, its readers or what a search finds.
- **Rules and edge cases:**
  - 1. A name never changes a block's own words, on the rule in DSG-33404.
  - 2. A name never changes the page's own outline, on the rule in DSG-33404.
  - 3. A name never changes who can read the page, on the rule in DSG-33404.
  - 4. A name never changes what a reader's own search finds, on the rule in DSG-27900.
  - 5. A name never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A name never changes a block the user hid from readers, on the rule in DSG-14100.
  - 7. A name never changes what the app stores about a reader, on the rule in DSG-33404.
- **Data:** none.
- **API and events:** none.
- **UI:** the editor; states: any name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-33400.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Outline kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Hidden blocks kept.
- **Test plan:** unit (no stored change), manual script (name blocks and compare the reader's view).
- **Sources:** our design.
- **Baseline:** no rule covers what a block name never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
