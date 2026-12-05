# 06.204 Page designer: a link in a comment

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A comment a user resolves is DSG-18000, a link to a deleted page is DSG-17100, and the access states are DSG-4200.

### DSG-20400 A link in a comment

- **Parent / sub-features:** child of DSG-18000, children DSG-20400.1 (the link), DSG-20400.2 (the reader), DSG-20400.3 (limits)
- **What it does:** Keeps a link a person writes in a comment working for whoever may open the comment, and never opens it for anyone else.
- **Rules and edge cases:**
  - 1. A link in a comment opens the page it names for a reader who may open that page and the app never opens it for a reader who may not.
  - 2. A reader who may not open the linked page sees the comment without the link and the app never shows the page's name, on the rule in DSG-4200.
  - 3. The app never turns a link in a comment into a preview of the linked page.
  - 4. The app never rewrites the words of a link the person typed.
  - 5. A link to a page on another board opens it when the reader may open it and the app never asks the reader to join the board.
  - 6. The app never opens a link from a comment in a new window on its own, and it never leaves the comment behind.
  - 7. A link a person typed as plain text is not made clickable and the app never guesses which words are a link.
- **Data:** the comment's own text.
- **API and events:** none.
- **UI:** the comment; states: link allowed, link hidden.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the comment's text; the comment view in `apps/web/src/components`.
- **Dependencies:** DSG-18000, DSG-4200.
- **Acceptance:**
  - [ ] Link works for a reader with access.
  - [ ] Hidden without access.
  - [ ] No preview.
  - [ ] Words kept.
  - [ ] Plain text stays plain.
- **Test plan:** unit (link under an access check), manual script (write a link in a comment and open the page as two readers).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the comment's text at commit 37105ab and no rule covers a link inside it.
- **Arabic and RTL:** The link sits inside the comment's own direction without moving the text around it.

### DSG-20401 A comment whose link points at a deleted page

- **Parent / sub-features:** child of DSG-20400, children DSG-20401.1 (the link), DSG-20401.2 (the reader), DSG-20401.3 (limits)
- **What it does:** Leaves a comment readable when the page its link points at is deleted, and never turns the comment into a broken one.
- **Rules and edge cases:**
  - 1. A comment whose linked page was deleted still shows the comment's own words and the app never hides the comment.
  - 2. The link is drawn as plain text from then on and the app never opens a page that is not there, on the rule in DSG-17100.
  - 3. The app never shows a message about the deleted page inside the comment.
  - 4. Restoring the page on its board makes the link work again and the app never asks the person to write it again.
  - 5. The app never deletes a comment because its link is dead.
  - 6. A comment with a dead link keeps its own place in the page's comments and the app never reorders the comments.
  - 7. The app never shows the deleted page's name to a reader who could not open it before the delete.
- **Data:** the comment's own text and the page's state.
- **API and events:** none.
- **UI:** the comment; states: link live, link dead.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the comment and the page.
- **Dependencies:** DSG-20400, DSG-17100.
- **Acceptance:**
  - [ ] Comment stays.
  - [ ] Link drawn as text.
  - [ ] Nothing said.
  - [ ] Restore works.
  - [ ] Comment not deleted.
- **Test plan:** unit (dead link), manual script (delete a linked page and read the comment).
- **Sources:** our design.
- **Baseline:** no rule covers a comment's link to a deleted page at commit 37105ab; comments are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20402 A link in a comment to a block on the page

- **Parent / sub-features:** child of DSG-20400, children DSG-20402.1 (the block), DSG-20402.2 (the reader), DSG-20402.3 (limits)
- **What it does:** Takes a reader to the block a comment talks about, without closing the comment they came from.
- **Rules and edge cases:**
  - 1. A link to a block on the same page scrolls the page to that block and the app never reloads the page.
  - 2. The comment stays open beside the block and the app never closes it to show the block.
  - 3. The block the link names is marked once when the reader arrives and the app never leaves the mark behind.
  - 4. A block the reader may not see is not reached and the app never scrolls to a gap, on the rule in DSG-14100.
  - 5. The app never moves the block to the top of the page to show it.
  - 6. A block that was deleted since the comment was written leaves the link dead, on the rule in DSG-20401.
  - 7. The app never counts the reader's arrival at a block as reading the comment.
- **Data:** the comment's own text and the block it names.
- **API and events:** none.
- **UI:** the comment and the page; states: link followed, link dead.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the comment and the blocks.
- **Dependencies:** DSG-20400.
- **Acceptance:**
  - [ ] Page scrolls.
  - [ ] Comment stays open.
  - [ ] Mark drawn once.
  - [ ] Hidden block not reached.
  - [ ] Nothing counted.
- **Test plan:** unit (link to a block), manual script (follow a comment link to a block far down a page).
- **Sources:** our design.
- **Baseline:** no rule covers a comment's link to a block at commit 37105ab; blocks are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The scroll follows the page's own direction.

### DSG-20403 A guest who follows a link in a comment

- **Parent / sub-features:** child of DSG-20400, children DSG-20403.1 (the guest), DSG-20403.2 (the link), DSG-20403.3 (limits)
- **What it does:** Keeps a guest's follow of a link in a comment inside what the guest may open, and never sends them to a page they cannot see.
- **Rules and edge cases:**
  - 1. A guest who follows a link in a comment reaches a page only when that page is shared with them, on the rule in DSG-4200.
  - 2. A guest who may not open the linked page sees the comment without the link and the app never shows them an error page.
  - 3. The app never shows a guest the name of a page they may not open, on the rule in DSG-19600.
  - 4. The app never asks a guest to sign in to open a linked page.
  - 5. The app never sends the guest's own reading of a comment to the owner.
  - 6. A guest whose link expires while reading a comment loses the comment with the page, on the rule in DSG-20301.
  - 7. The app never shows a guest a comment they were not meant to read, on the rule in DSG-18700.
- **Data:** the comment's own text.
- **API and events:** none.
- **UI:** the guest view; states: link allowed, link hidden.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the comment; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20400, DSG-4200.
- **Acceptance:**
  - [ ] Only shared pages reached.
  - [ ] No error page.
  - [ ] No name shown.
  - [ ] No sign in asked.
  - [ ] Nothing reported.
- **Test plan:** unit (guest link check), manual script (follow a comment link as a guest with one page shared).
- **Sources:** our design.
- **Baseline:** no rule covers a guest following a comment's link at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** The guest view keeps the comment's own direction.

### DSG-20404 The link a resolved comment keeps

- **Parent / sub-features:** child of DSG-20400, children DSG-20404.1 (the resolved comment), DSG-20404.2 (the reader), DSG-20404.3 (limits)
- **What it does:** Keeps a resolved comment's link out of the way while the comment stays readable, and never breaks the link by resolving it.
- **Rules and edge cases:**
  - 1. A resolved comment keeps its own text and its link and the app never strips either.
  - 2. The link still works for a reader who opens the resolved comment, on the rule in DSG-20400.
  - 3. The app never opens a resolved comment's link on its own when the page loads.
  - 4. Resolving a comment writes nothing about its link into the page's history, on the rule in DSG-2200.
  - 5. A reader who resolves a comment and then reopens it sees the same link.
  - 6. The app never counts a resolved comment's link as a link on the page, on the rule in DSG-16100.
  - 7. A resolved comment whose block was deleted keeps its dead link as text, on the rule in DSG-20401.
- **Data:** the comment's own text.
- **API and events:** none.
- **UI:** the comment; states: open, resolved.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the comment.
- **Dependencies:** DSG-20400, DSG-18000.
- **Acceptance:**
  - [ ] Text and link kept.
  - [ ] Link works.
  - [ ] Not opened on load.
  - [ ] Nothing in history.
  - [ ] Not counted as a page link.
- **Test plan:** unit (resolved comment text), manual script (resolve a comment with a link and reopen it).
- **Sources:** our design.
- **Baseline:** no rule covers a resolved comment's link at commit 37105ab; comments are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.
