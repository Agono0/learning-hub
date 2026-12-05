# 06.360 Page designer: a page the user drops a file onto

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user pastes from another document is DSG-34700, a picture the user crops is DSG-35500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-36000 A page the user drops a file onto

- **Parent / sub-features:** child of DSG-34700, children DSG-36000.1 (the drop), DSG-36000.2 (the user), DSG-36000.3 (limits)
- **What it does:** Turns a file the user drops onto a page into a block of the right kind, and never keeps a copy the user did not ask for.
- **Rules and edge cases:**
  - 1. A dropped file becomes a block of its own kind, on the rule in DSG-34700.
  - 2. The app never keeps a copy of a file the user did not drop, on the rule in DSG-36004.
  - 3. A user who drops one sees where the block landed, on the rule in DSG-36000.
  - 4. The app never changes the file's own contents on the way in, on the rule in DSG-36000.
  - 5. A reader who looks sees the file's own words or picture, on the rule in DSG-36002.
  - 6. The app never counts a drop as a paste of text, on the rule in DSG-36004.
  - 7. A user who takes the block out sees the page as it was, on the rule in DSG-36001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: file dropped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34700.
- **Acceptance:**
  - [ ] Block made.
  - [ ] Nothing kept unasked.
  - [ ] Landing shown.
  - [ ] Contents kept.
  - [ ] Taking out works.
- **Test plan:** unit (drop path), manual script (drop a text file and a picture on a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers dropping a file onto a page.
- **Arabic and RTL:** The block's words follow their own language and direction.

### DSG-36001 A file kind the page cannot hold

- **Parent / sub-features:** child of DSG-36000, children DSG-36001.1 (the kind), DSG-36001.2 (the user), DSG-36001.3 (limits)
- **What it does:** Says plainly when a dropped file cannot become a block, and never takes the file without saying what will happen.
- **Rules and edge cases:**
  - 1. A file the page cannot hold says so in plain words, on the rule in DSG-34700.
  - 2. The app never takes a file without saying what will happen, on the rule in DSG-36004.
  - 3. A user who sees the line can pick a file the page holds, on the rule in DSG-36001.
  - 4. The app never changes the file's own kind on the way in, on the rule in DSG-36001.
  - 5. A user who looks sees the page as it was, on the rule in DSG-36000.
  - 6. The app never counts the refusal as a failed drop, on the rule in DSG-36004.
  - 7. A user who drops a file the page holds sees it work as any other, on the rule in DSG-36001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: file kind refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing taken quietly.
  - [ ] Another file possible.
  - [ ] Kind kept.
  - [ ] Page unchanged.
- **Test plan:** unit (kind path), manual script (drop a file kind the page cannot hold).
- **Sources:** our design.
- **Baseline:** no rule covers a file kind the page cannot hold at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-36002 A file so large it fills the page

- **Parent / sub-features:** child of DSG-36000, children DSG-36002.1 (the size), DSG-36002.2 (the user), DSG-36002.3 (limits)
- **What it does:** Says plainly when a dropped file would fill the whole page, and never drops the rest of the page's blocks.
- **Rules and edge cases:**
  - 1. A file that would fill the page says so in plain words, on the rule in DSG-34700.
  - 2. The app never drops the page's other blocks for a large file, on the rule in DSG-36004.
  - 3. A user who sees it can add the file on a page of its own, on the rule in DSG-36002.
  - 4. The app never changes the file's own contents to make it fit, on the rule in DSG-36002.
  - 5. A user who adds it anyway sees the blocks after it pushed down, on the rule in DSG-36000.
  - 6. The app never counts the large file as a new page, on the rule in DSG-36004.
  - 7. A user who takes it out sees the page's own order back, on the rule in DSG-36002.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: file fills the page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Other blocks kept.
  - [ ] Own page offered.
  - [ ] Contents kept.
  - [ ] Order restorable.
- **Test plan:** unit (size path), manual script (drop a very large file on a full page).
- **Sources:** our design.
- **Baseline:** no rule covers a file large enough to fill a page at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own reading direction.

### DSG-36003 A drop onto a page a reader has open

- **Parent / sub-features:** child of DSG-36000, children DSG-36003.1 (the reader), DSG-36003.2 (the user), DSG-36003.3 (limits)
- **What it does:** Keeps a reader's own place when a file is dropped on the page they read, and never moves them to the new block.
- **Rules and edge cases:**
  - 1. A reader keeps their place when a block lands, on the rule in DSG-34700.
  - 2. The app never moves a reader to the new block, on the rule in DSG-36004.
  - 3. A reader who looks after sees one plain line that the page grew, on the rule in DSG-36003.
  - 4. The app never changes the reader's own place in the page, on the rule in DSG-36003.
  - 5. A user who drops sees the reader's place kept, on the rule in DSG-36000.
  - 6. The app never counts the drop as a page reload, on the rule in DSG-36004.
  - 7. A reader who reloads sees the new block in its place, on the rule in DSG-36003.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: dropped while read.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36000.
- **Acceptance:**
  - [ ] Reader stays put.
  - [ ] No jump.
  - [ ] Line shown.
  - [ ] Place kept.
  - [ ] Reload shows it.
- **Test plan:** unit (reader path), manual script (drop a file while a reader reads).
- **Sources:** our design.
- **Baseline:** no rule covers a drop onto a page a reader has open at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-36004 What a drop never changes

- **Parent / sub-features:** child of DSG-36000, children DSG-36004.1 (the limits), DSG-36004.2 (the user), DSG-36004.3 (limits)
- **What it does:** Keeps a drop a new block on a page, and never a change to the file, the page's own settings or another page.
- **Rules and edge cases:**
  - 1. A drop never changes the file it came from, on the rule in DSG-36004.
  - 2. A drop never changes the page's own tokens, on the rule in DSG-28200.
  - 3. A drop never changes the page's own name or address, on the rule in DSG-36004.
  - 4. A drop never changes another page's own blocks, on the rule in DSG-36004.
  - 5. A drop never changes what a reader's own search finds, on the rule in DSG-36004.
  - 6. A drop never changes the blocks already on the page, on the rule in DSG-36004.
  - 7. A drop never changes who can open the page, on the rule in DSG-36004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any drop.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36000.
- **Acceptance:**
  - [ ] Source file kept.
  - [ ] Tokens kept.
  - [ ] Address kept.
  - [ ] Other pages kept.
  - [ ] Access kept.
- **Test plan:** unit (no stored change), manual script (drop a file and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a drop never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
