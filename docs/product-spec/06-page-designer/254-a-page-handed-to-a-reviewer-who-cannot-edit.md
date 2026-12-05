# 06.254 Page designer: a page handed to a reviewer who cannot edit

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page a guest reads is DSG-21503, comments are DSG-18000, and a page's own record is stored through `packages/db/src/repos/canvas.ts`.

### DSG-25400 A page handed to a reviewer who cannot edit

- **Parent / sub-features:** child of DSG-21503, children DSG-25400.1 (the hand), DSG-25400.2 (the user), DSG-25400.3 (limits)
- **What it does:** Lets a user give one person a link to read a page and comment on it, and never lets them change the page itself.
- **Rules and edge cases:**
  - 1. A reviewer opens the page and sees every block, on the rule in DSG-21503.
  - 2. The app never lets a reviewer change a block's own text, on the rule in DSG-25404.
  - 3. A reviewer who comments leaves a comment the user reads, on the rule in DSG-18000.
  - 4. The app never lets a reviewer move a block, on the rule in DSG-21101.
  - 5. A user who hands a page to a reviewer sees who has read it, on the rule in DSG-25401.
  - 6. The app never sends the reviewer's own comment to another reader, on the rule in DSG-25403.
  - 7. A reviewer whose own access ends sees the page no more, on the rule in DSG-25402.
- **Data:** the page's own share and the reviewer's own access.
- **API and events:** none.
- **UI:** the page; states: reviewer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-21503.
- **Acceptance:**
  - [ ] Reads every block.
  - [ ] Cannot edit.
  - [ ] Can comment.
  - [ ] Cannot move.
  - [ ] Access ends.
- **Test plan:** unit (reviewer path), manual script (open a page as a reviewer and try to edit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own share at commit 37105ab and no rule covers a reviewer who cannot edit.
- **Arabic and RTL:** Direction independent.

### DSG-25401 A reviewer who reads and says nothing

- **Parent / sub-features:** child of DSG-25400, children DSG-25401.1 (the silence), DSG-25401.2 (the user), DSG-25401.3 (limits)
- **What it does:** Shows the user that a reviewer opened the page, and never turns a read into an approval.
- **Rules and edge cases:**
  - 1. A user who handed a page to a reviewer sees when they opened it, on the rule in DSG-25400.
  - 2. The app never counts an open as an approval of the page, on the rule in DSG-25404.
  - 3. A reviewer who opened the page and left no comment shows as read and silent, on the rule in DSG-18000.
  - 4. The app never shows the reviewer's own reading time to the user.
  - 5. A user who hands a page to two reviewers sees each one's own read, on the rule in DSG-25400.
  - 6. The app never sends the user a notice for each open, on the rule in DSG-25403.
  - 7. A reviewer who opens the page again shows as read once, on the rule in DSG-25400.
- **Data:** the reviewer's own access.
- **API and events:** none.
- **UI:** the page; states: read, silent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-25400.
- **Acceptance:**
  - [ ] Open shown.
  - [ ] Not an approval.
  - [ ] Silent shown.
  - [ ] Two reviewers apart.
  - [ ] One read.
- **Test plan:** unit (read recorded), manual script (open a page as a reviewer without commenting).
- **Sources:** our design.
- **Baseline:** no rule covers a reviewer who says nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25402 A reviewer whose own access the user ends

- **Parent / sub-features:** child of DSG-25400, children DSG-25402.1 (the end), DSG-25402.2 (the user), DSG-25402.3 (limits)
- **What it does:** Closes a reviewer's own access at once and never takes away the comments they already left.
- **Rules and edge cases:**
  - 1. A user ends a reviewer's own access and the link stops working at once, on the rule in DSG-25400.
  - 2. The app never keeps a reviewer's own copy of the page working, on the rule in DSG-25404.
  - 3. A user who ends access keeps the comments the reviewer left, on the rule in DSG-18000.
  - 4. The app never tells the reviewer why their access ended, on the rule in DSG-25403.
  - 5. A reviewer whose access ended and is given it again opens the page as before, on the rule in DSG-25400.
  - 6. The app never counts an ended access as a deleted comment, on the rule in DSG-18000.
  - 7. A user who ends access for one reviewer leaves the others working, on the rule in DSG-25401.
- **Data:** the reviewer's own access.
- **API and events:** none.
- **UI:** the page; states: access ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-25400.
- **Acceptance:**
  - [ ] Link stops.
  - [ ] Comments kept.
  - [ ] No reason given.
  - [ ] Others unaffected.
  - [ ] Regrant works.
- **Test plan:** unit (access end), manual script (end a reviewer's access and open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a reviewer whose access the user ends at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25403 A reviewer who asks for an edit

- **Parent / sub-features:** child of DSG-25400, children DSG-25403.1 (the ask), DSG-25403.2 (the user), DSG-25403.3 (limits)
- **What it does:** Lets a reviewer ask for a change in a comment and never makes the change for them.
- **Rules and edge cases:**
  - 1. A reviewer asks for an edit in a comment on the block, on the rule in DSG-18000.
  - 2. The app never applies an edit a reviewer asked for, on the rule in DSG-25404.
  - 3. A user who reads the ask sees which block it points at, on the rule in DSG-18000.
  - 4. The app never marks the ask as done when the user edits the block, on the rule in DSG-25403.
  - 5. A user who takes the ask up edits the block and the reviewer's own access still shows the page, on the rule in DSG-25400.
  - 6. The app never sends the reviewer's own ask to another reviewer, on the rule in DSG-25401.
  - 7. A reviewer who asks twice on one block has two comments, on the rule in DSG-18000.
- **Data:** the page's own comments.
- **API and events:** none.
- **UI:** the page; states: ask open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own comments.
- **Dependencies:** DSG-25400.
- **Acceptance:**
  - [ ] Ask lands on the block.
  - [ ] Nothing applied.
  - [ ] Block named.
  - [ ] Not auto done.
  - [ ] Two asks kept.
- **Test plan:** unit (comment path), manual script (ask for an edit as a reviewer).
- **Sources:** our design.
- **Baseline:** no rule covers a reviewer who asks for an edit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25404 What a reviewer's own access never changes

- **Parent / sub-features:** child of DSG-25400, children DSG-25404.1 (the limits), DSG-25404.2 (the user), DSG-25404.3 (limits)
- **What it does:** Keeps a reviewer's own access a right to read and comment, and never a change to the page, its blocks, or the user's own record of who may edit.
- **Rules and edge cases:**
  - 1. A reviewer's own access never changes the page's own blocks, on the rule in DSG-9200.
  - 2. A reviewer's own access never changes who else may read the page, on the rule in DSG-25402.
  - 3. A reviewer's own access never changes the page's own history beyond comments, on the rule in DSG-4300.
  - 4. A reviewer's own access never changes the page's own count of words, on the rule in DSG-16104.
  - 5. A reviewer's own access never changes the check before sharing, on the rule in DSG-4500.
  - 6. A reviewer's own access never reaches another page of the user's, on the rule in DSG-21503.
  - 7. A reviewer's own access never changes a block's own mark as reviewed, on the rule in DSG-24100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any reviewer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-25400.
- **Acceptance:**
  - [ ] Blocks untouched.
  - [ ] Other readers untouched.
  - [ ] History clean.
  - [ ] Count unchanged.
  - [ ] Other pages untouched.
- **Test plan:** unit (no stored change beyond comments), manual script (read a page as a reviewer and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what a reviewer's own access never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
