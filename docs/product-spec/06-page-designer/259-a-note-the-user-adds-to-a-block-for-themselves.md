# 06.259 Page designer: a note the user adds to a block for themselves

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Comments are DSG-18000, a block's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25900 A note the user adds to a block for themselves

- **Parent / sub-features:** child of DSG-18000, children DSG-25900.1 (the note), DSG-25900.2 (the user), DSG-25900.3 (limits)
- **What it does:** Lets a user keep a private note on a block, and never shows it to a reader or to a guest.
- **Rules and edge cases:**
  - 1. A note stays with the block and shows only to the user, on the rule in DSG-18000.
  - 2. The app never shows a private note to a guest, on the rule in DSG-25904.
  - 3. A user who adds a note sees it beside the block and not in the page's own words, on the rule in DSG-9200.
  - 4. The app never counts a note in the page's own count of words, on the rule in DSG-16104.
  - 5. A note stays with its block when the block moves, on the rule in DSG-21101.
  - 6. The app never sends a note in a copy of the page, on the rule in DSG-21304.
  - 7. A user who deletes a block deletes its note with it, on the rule in DSG-25901.
- **Data:** the block's own note.
- **API and events:** none.
- **UI:** the page; states: noted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own note.
- **Dependencies:** DSG-18000.
- **Acceptance:**
  - [ ] Note private.
  - [ ] Not in the words.
  - [ ] Not counted.
  - [ ] Moves with the block.
  - [ ] Deleted with the block.
- **Test plan:** unit (note stored), manual script (add a note and open the guest link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own record at commit 37105ab and no rule covers a private note.
- **Arabic and RTL:** The note follows the page's own direction.

### DSG-25901 A note on a block the user deletes

- **Parent / sub-features:** child of DSG-25900, children DSG-25901.1 (the delete), DSG-25901.2 (the user), DSG-25901.3 (limits)
- **What it does:** Takes a block's own note with the block when the user deletes it, and never leaves the note behind on the page.
- **Rules and edge cases:**
  - 1. Deleting a block deletes its note, on the rule in DSG-25900.
  - 2. The app never leaves a note on the page with no block, on the rule in DSG-25904.
  - 3. A user who deletes a block sees the page without the note, on the rule in DSG-9200.
  - 4. The app never counts a deleted note in the page's own history as a second change, on the rule in DSG-4300.
  - 5. A user who undoes the delete gets the block and its note back, on the rule in DSG-25901.
  - 6. The app never moves a deleted block's own note to a neighbour, on the rule in DSG-25900.
  - 7. A deleted block's own note stays out of the page's own printout, on the rule in DSG-20104.
- **Data:** the block's own note.
- **API and events:** none.
- **UI:** the page; states: block deleted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own note.
- **Dependencies:** DSG-25900.
- **Acceptance:**
  - [ ] Note gone with the block.
  - [ ] Nothing left behind.
  - [ ] One history entry.
  - [ ] Undo restores both.
  - [ ] Print clean.
- **Test plan:** unit (delete path), manual script (delete a block with a note and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a note on a deleted block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25902 A note the user shares by accident

- **Parent / sub-features:** child of DSG-25900, children DSG-25902.1 (the leak), DSG-25902.2 (the user), DSG-25902.3 (limits)
- **What it does:** Keeps a note out of everything the user shares, and never sends one because a page was copied or printed.
- **Rules and edge cases:**
  - 1. A shared page carries no note, on the rule in DSG-25904.
  - 2. The app never prints a note with the page, on the rule in DSG-20104.
  - 3. A user who copies a page's own text gets no note with it, on the rule in DSG-21304.
  - 4. The app never shows a note in a preview of a shared page, on the rule in DSG-21304.
  - 5. A page with many notes shares the same as one with none, on the rule in DSG-25900.
  - 6. The app never tells a guest that a page has notes.
  - 7. A user who checks the page before sharing sees where the notes are, on the rule in DSG-4500.
- **Data:** the block's own note.
- **API and events:** none.
- **UI:** the page; states: shared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own note.
- **Dependencies:** DSG-25900.
- **Acceptance:**
  - [ ] No note shared.
  - [ ] No note printed.
  - [ ] No note copied.
  - [ ] Nothing said to guests.
  - [ ] Check shows notes.
- **Test plan:** unit (share payload), manual script (share a page with notes and read it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a note that could leak through a share at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25903 A note the user turns into a comment

- **Parent / sub-features:** child of DSG-25900, children DSG-25903.1 (the change), DSG-25903.2 (the user), DSG-25903.3 (limits)
- **What it does:** Lets a user turn their own note into a comment others can read, and never publishes a note without their own word.
- **Rules and edge cases:**
  - 1. A user turns a note into a comment and the words carry over, on the rule in DSG-18000.
  - 2. The app never publishes a note as a comment on its own, on the rule in DSG-25904.
  - 3. A user who turns a note into a comment sees it as a comment at once, on the rule in DSG-25903.
  - 4. The app never keeps the note beside the new comment, on the rule in DSG-25900.
  - 5. A comment made from a note shows the user as its author, on the rule in DSG-18000.
  - 6. The app never changes the note's own words in the move, on the rule in DSG-9200.
  - 7. A user who turns a note into a comment keeps the block's own text as it was, on the rule in DSG-9200.
- **Data:** the block's own note and the comment.
- **API and events:** none.
- **UI:** the page; states: note turned into a comment.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own note.
- **Dependencies:** DSG-25900.
- **Acceptance:**
  - [ ] Words carried over.
  - [ ] Nothing published unasked.
  - [ ] Shown as a comment.
  - [ ] Note gone.
  - [ ] Author right.
- **Test plan:** unit (convert path), manual script (turn a note into a comment).
- **Sources:** our design.
- **Baseline:** no rule covers a note turned into a comment at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25904 What a note never changes

- **Parent / sub-features:** child of DSG-25900, children DSG-25904.1 (the limits), DSG-25904.2 (the user), DSG-25904.3 (limits)
- **What it does:** Keeps a note a private word beside a block, and never a change to the block, the page's own words, or what a reader gets.
- **Rules and edge cases:**
  - 1. A note never changes the block's own text, on the rule in DSG-9200.
  - 2. A note never changes the page's own count of words, on the rule in DSG-16104.
  - 3. A note never changes what a guest reads, on the rule in DSG-21503.
  - 4. A note never changes the page's own history, on the rule in DSG-4300.
  - 5. A note never changes the page's own outline, on the rule in DSG-14500.
  - 6. A note never changes what a search inside the page finds, on the rule in DSG-3300.
  - 7. A note never changes a block's own mark as reviewed, on the rule in DSG-24100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any note.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own note.
- **Dependencies:** DSG-25900.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Count unchanged.
  - [ ] Guests unaffected.
  - [ ] History clean.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the note), manual script (add notes and read the page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers what a note never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
