# 06.208 Page designer: a block copied with its comments

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A comment a user resolves is DSG-18000, copying a block onto another page is DSG-9400, and the page's history is DSG-2200.

### DSG-20800 A block copied with its comments

- **Parent / sub-features:** child of DSG-18000, children DSG-20800.1 (the copy), DSG-20800.2 (the reader), DSG-20800.3 (limits)
- **What it does:** Copies a block with the comments that are still open on it, and leaves the resolved ones behind.
- **Rules and edge cases:**
  - 1. The copy carries the block's own text and the comments that are still open on it.
  - 2. The app never carries a resolved comment to the copy, on the rule in DSG-18000.
  - 3. The copy's comments are new comments and the app never ties them to the ones on the original.
  - 4. The app never carries the people who wrote the comments to the copy as their authors, and shows the words alone with the original writer's name.
  - 5. A comment on the original made after the copy does not appear on the copy.
  - 6. The app never copies a comment the reader may not read, on the rule in DSG-18700.
  - 7. The copy is one step the user can undo and the app takes its comments away with it.
- **Data:** the block's own text and its open comments.
- **API and events:** none.
- **UI:** the block's own menu; states: comments carried, none.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for blocks and comments.
- **Dependencies:** DSG-18000, DSG-9400.
- **Acceptance:**
  - [ ] Open comments carried.
  - [ ] Resolved ones left.
  - [ ] Comments independent.
  - [ ] Later comments stay on the original.
  - [ ] Undo takes them away.
- **Test plan:** unit (copy with comments), manual script (copy a block with two comments, one resolved).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks and comments at commit 37105ab and no rule covers copying them together.
- **Arabic and RTL:** Each comment keeps its own direction on the copy.

### DSG-20801 A comment on a copied block

- **Parent / sub-features:** child of DSG-20800, children DSG-20801.1 (the new comment), DSG-20801.2 (the original), DSG-20801.3 (limits)
- **What it does:** Keeps a comment made on a copy from appearing on the block it was copied from.
- **Rules and edge cases:**
  - 1. A comment on the copy stays on the copy and the app never shows it on the original.
  - 2. The app never tells the people who commented on the original that a copy exists.
  - 3. A comment on the original after the copy stays on the original and the app never shows it on the copy.
  - 4. The app never links a copy's comment to the original's thread.
  - 5. A person who may comment on the copy may comment on it whatever their access to the original, on the rule in DSG-18700.
  - 6. The app never merges the two sets of comments when a copy is deleted.
  - 7. The app never counts a copy's comments in the original page's own history, on the rule in DSG-2200.
- **Data:** each comment and the block it sits on.
- **API and events:** none.
- **UI:** the comment; states: on the copy, on the original.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for comments.
- **Dependencies:** DSG-20800.
- **Acceptance:**
  - [ ] Comments stay apart.
  - [ ] Nothing said.
  - [ ] Access per page.
  - [ ] No merge on delete.
  - [ ] History separate.
- **Test plan:** unit (comment ownership), manual script (comment on a copy and read the original).
- **Sources:** our design.
- **Baseline:** no rule covers a comment on a copied block at commit 37105ab; comments are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20802 A block copied into another page with its comments

- **Parent / sub-features:** child of DSG-20800, children DSG-20802.1 (the page), DSG-20802.2 (the reader), DSG-20802.3 (limits)
- **What it does:** Copies a block onto a page whose readers may not see the comments the block carries, and never shows them the comments.
- **Rules and edge cases:**
  - 1. The copy carries only the comments a reader of the new page may read, on the rule in DSG-18700.
  - 2. The app never shows a reader of the new page a comment written on the old one.
  - 3. The copy keeps the block's own text whatever comments it carried.
  - 4. The app never asks the user which comments to carry and drops the rest without a word.
  - 5. A copy onto a page on another board carries the same way, on the rule in DSG-18400.
  - 6. The app never tells the people who wrote the dropped comments that their words were left behind.
  - 7. The copy's own history starts with the copy and the app never carries the original's history, on the rule in DSG-2200.
- **Data:** the block's own text and its comments.
- **API and events:** none.
- **UI:** the page; states: copy made.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for blocks and comments.
- **Dependencies:** DSG-20800, DSG-9400.
- **Acceptance:**
  - [ ] Only readable comments carried.
  - [ ] Text kept.
  - [ ] Nothing asked.
  - [ ] Nothing said.
  - [ ] History starts fresh.
- **Test plan:** unit (comment filter on a copy), manual script (copy a commented block onto a page shared with others).
- **Sources:** our design.
- **Baseline:** no rule covers a copy onto a page with other readers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-20803 A comment the copy does not carry

- **Parent / sub-features:** child of DSG-20800, children DSG-20803.1 (the comment), DSG-20803.2 (the writer), DSG-20803.3 (limits)
- **What it does:** Keeps a comment that was not copied readable on the block it was written on, and never deletes it with the copy.
- **Rules and edge cases:**
  - 1. A comment the copy did not carry stays on the original block and the app never removes it.
  - 2. The person who wrote it still sees it where they wrote it.
  - 3. The app never shows the writer a copy of their comment on the new page.
  - 4. The app never tells the writer that their comment was left behind.
  - 5. A resolved comment left behind keeps its own state on the original, on the rule in DSG-18000.
  - 6. The app never counts the copy as an answer to the comment.
  - 7. Deleting the original block later takes its own comments with it and the app never touches the copy's, on the rule in DSG-16900.
- **Data:** each comment and the block it sits on.
- **API and events:** none.
- **UI:** the comment; states: on the original only.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for comments.
- **Dependencies:** DSG-20800.
- **Acceptance:**
  - [ ] Comment kept.
  - [ ] Writer sees it.
  - [ ] Nothing said.
  - [ ] State kept.
  - [ ] Copy's comments untouched.
- **Test plan:** unit (comment left behind), manual script (copy a block and read both pages).
- **Sources:** our design.
- **Baseline:** no rule covers a comment that a copy does not carry at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-20804 Resolving a comment on a copy

- **Parent / sub-features:** child of DSG-20800, children DSG-20804.1 (the resolve), DSG-20804.2 (the original), DSG-20804.3 (limits)
- **What it does:** Lets a person resolve a comment on a copy without resolving the one it came from.
- **Rules and edge cases:**
  - 1. Resolving a comment on the copy leaves the original's own comment open, on the rule in DSG-18000.
  - 2. The app never tells the original's readers that a copy's comment was resolved.
  - 3. A person who may resolve on the copy may do so whatever their access to the original.
  - 4. The app never copies the resolve back to the original.
  - 5. The app never counts a resolved comment on a copy in the copy page's own history, on the rule in DSG-2200.
  - 6. The app never shows the original's writer the copy's resolve state.
  - 7. Resolving on the copy is one step the user can undo.
- **Data:** each comment's own state.
- **API and events:** none.
- **UI:** the comment; states: open, resolved.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for comments.
- **Dependencies:** DSG-20800, DSG-18000.
- **Acceptance:**
  - [ ] Original stays open.
  - [ ] Nothing said.
  - [ ] Access per page.
  - [ ] No copy back.
  - [ ] Undo works.
- **Test plan:** unit (resolve on a copy), manual script (resolve a copy's comment and read the original).
- **Sources:** our design.
- **Baseline:** no rule covers resolving a comment on a copy at commit 37105ab.
- **Arabic and RTL:** Direction independent.
