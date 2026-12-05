# 06.169 Page designer: a comment on a block that was deleted

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Comments and review are DSG-2100 and notes on a block are DSG-4400. Comments are read through `packages/db/src/repos/canvas.ts`.

### DSG-16900 A comment on a block that was deleted

- **Parent / sub-features:** child of DSG-2100, children DSG-16900.1 (the comment), DSG-16900.2 (the page), DSG-16900.3 (limits)
- **What it does:** Keeps a comment readable when the block it was written on is deleted.
- **Rules and edge cases:**
  - 1. A comment whose block is deleted stays in the page's comments and the app never deletes it with the block.
  - 2. The app shows the comment without a block to point at and the app never shows a broken reference.
  - 3. The app keeps the comment's own text, its author and its time.
  - 4. The app never moves the comment to another block.
  - 5. The app never shows the comment as resolved on its own.
  - 6. The app never shows a line about a deleted block beside the comment.
  - 7. Undoing the block's delete puts the comment back on it, on the rule in DSG-11100.
- **Data:** comments kept with their block id after a delete.
- **API and events:** the block delete writes no comment change.
- **UI:** the page's comments panel; states: comment with a block, comment without.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, comments panel (path unknown at 37105ab).
- **Dependencies:** DSG-2100, DSG-4400, DSG-11100.
- **Acceptance:**
  - [ ] Comment kept.
  - [ ] Shown without a block.
  - [ ] Text, author and time kept.
  - [ ] Not resolved on its own.
  - [ ] Undo reattaches it.
- **Test plan:** unit (delete a commented block), manual script (comment on a block, delete it, open the panel).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks and comments at commit 37105ab and no rule covers a comment's block going away.
- **Arabic and RTL:** The comment's text follows its own direction and the app never flips it to the panel's.

### DSG-16901 A comment on a block the user cannot see

- **Parent / sub-features:** child of DSG-16900, children DSG-16901.1 (the comment), DSG-16901.2 (the reader), DSG-16901.3 (limits)
- **What it does:** Keeps a comment on a hidden block out of a reader's view while keeping it for the page's people.
- **Rules and edge cases:**
  - 1. A comment on a block the user hid stays out of a reader's comments and the app never shows it to them, on the rule in DSG-14100.
  - 2. The app keeps the comment for the page's own people and the app never deletes it.
  - 3. The app never shows a guest the block's text through its comment.
  - 4. The app never shows a line about a hidden comment.
  - 5. The app keeps the comment's place in the panel for the page's people when the block is shown again.
  - 6. The app never counts hidden comments.
  - 7. The app never shows the comment in the page's print or export, on the rule in DSG-9500.
- **Data:** none.
- **API and events:** the comments read filters hidden blocks for a guest.
- **UI:** the comments panel; states: page's people, guest.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16900, DSG-14100, DSG-2900.
- **Acceptance:**
  - [ ] Hidden from a reader.
  - [ ] Kept for the page's people.
  - [ ] No text leaked.
  - [ ] Place kept when shown again.
  - [ ] Not exported.
- **Test plan:** unit (hidden block comment), manual script (comment on a block, hide it, open as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a comment on a hidden block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16902 A comment whose author left the page

- **Parent / sub-features:** child of DSG-16900, children DSG-16902.1 (the author), DSG-16902.2 (the comment), DSG-16902.3 (limits)
- **What it does:** Keeps a comment readable when its author no longer has access to the page.
- **Rules and edge cases:**
  - 1. A comment by a person who left keeps their name and its text and the app never removes it.
  - 2. The app never shows the person as able to reply.
  - 3. The app keeps the comment's time and the app never changes it.
  - 4. The app never offers to delete the comment with the person.
  - 5. The app keeps a reply to the comment and the app never hides it.
  - 6. The app never shows a line about a person who left.
  - 7. The app never counts a departed author's comments.
- **Data:** comments kept with their author's name.
- **API and events:** none.
- **UI:** the comments panel; states: author with access, author without.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16900, DSG-10700.
- **Acceptance:**
  - [ ] Comment kept.
  - [ ] Name kept.
  - [ ] No reply offered.
  - [ ] Replies kept.
  - [ ] No line shown.
- **Test plan:** unit (departed author), manual script (remove a person from a page they commented on).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a comment by a departed author at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16903 A comment on a block in a page that was copied

- **Parent / sub-features:** child of DSG-16900, children DSG-16903.1 (the copy), DSG-16903.2 (the comment), DSG-16903.3 (limits)
- **What it does:** Keeps comments out of a page's copy unless the user asks for them.
- **Rules and edge cases:**
  - 1. A page copied without its comments leaves them on the original and the app never copies them.
  - 2. The app never shows a copied page's block as having comments it does not have.
  - 3. The app keeps the original's comments and their blocks whole.
  - 4. The app never copies a resolved comment as unresolved.
  - 5. The app never tells the comment's authors that the page was copied.
  - 6. The app never shows a line about comments left behind.
  - 7. The app keeps a copied page's own new comments apart from the original's.
- **Data:** comments per page.
- **API and events:** the copy writes blocks only.
- **UI:** the copied page; states: no comments, own comments.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16900, DSG-13000.
- **Acceptance:**
  - [ ] Comments not copied.
  - [ ] Original kept.
  - [ ] No false comment marks.
  - [ ] Authors not told.
  - [ ] New comments separate.
- **Test plan:** unit (copy a page with comments), manual script (copy a commented page and open both).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers copying a page with comments at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16904 What a comment never does

- **Parent / sub-features:** child of DSG-16900, children DSG-16904.1 (no edit), DSG-16904.2 (no report), DSG-16904.3 (limits)
- **What it does:** Keeps a comment from editing a page, blocking a save or reporting the user.
- **Rules and edge cases:**
  - 1. A comment never edits a block and the app never applies a comment's words to the page.
  - 2. The app never blocks a page's save for an open comment.
  - 3. The app never sends a comment to another person as a message outside the page, on the rule in DSG-2100.
  - 4. The app never reports a comment and never counts comments per person.
  - 5. The app never shows a comment to a reader who cannot see its block, on the rule in DSG-16901.
  - 6. The app never keeps a comment on a page's print or export.
  - 7. The help states in one sentence that comments stay with the page when a block goes.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16900, DSG-2100, DSG-16901.
- **Acceptance:**
  - [ ] No edit.
  - [ ] No save blocked.
  - [ ] Nothing reported.
  - [ ] Not shown to a reader.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (comment on a page, delete the block, print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a comment may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
