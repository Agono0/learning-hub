# 06.180 Page designer: a comment a user resolves

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Comment threads on blocks are DSG-2100 and a read only guest link is DSG-2900. Comments are stored through `packages/db/src/repos/canvas.ts`.

### DSG-18000 A comment a user resolves

- **Parent / sub-features:** child of DSG-2100, children DSG-18000.1 (the comment), DSG-18000.2 (the page), DSG-18000.3 (limits)
- **What it does:** Takes a comment out of the way once its point is settled, without losing it.
- **Rules and edge cases:**
  - 1. A resolved comment leaves the block's own side and the app never shows it as open again.
  - 2. The app keeps the comment's text where the user can read it later, on the rule in DSG-2100.
  - 3. The app never deletes a resolved comment and the app never counts it as removed.
  - 4. The app never resolves a comment for another person and the app never resolves a thread on its own.
  - 5. The app keeps the block's own text unchanged by a resolution.
  - 6. The app never shows a line about a resolution on the page.
  - 7. A page with one open comment and one resolved shows one open mark and the app never shows two.
- **Data:** the comment and its state.
- **API and events:** none.
- **UI:** the comment thread; states: open, resolved.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page screen (path unknown at 37105ab).
- **Dependencies:** DSG-2100, DSG-2900.
- **Acceptance:**
  - [ ] Resolved comment leaves the block side.
  - [ ] Text still readable.
  - [ ] Comment not deleted.
  - [ ] Only its own author resolves it.
  - [ ] One open mark left.
- **Test plan:** unit (comment state), manual script (resolve one of two comments on a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds comments at commit 37105ab and no rule covers a resolved comment.
- **Arabic and RTL:** The thread follows the block's direction.

### DSG-18001 A resolved comment someone answers

- **Parent / sub-features:** child of DSG-18000, children DSG-18001.1 (the answer), DSG-18001.2 (the thread), DSG-18001.3 (limits)
- **What it does:** Keeps an answer to a settled comment from going unseen.
- **Rules and edge cases:**
  - 1. An answer written after a resolution opens the thread again and the app never leaves it settled.
  - 2. The app keeps the earlier comment and the answer in their own order.
  - 3. The app never resolves the thread again on its own after an answer.
  - 4. The app keeps the person who answered the same as any other commenter.
  - 5. The app never shows a line about a reopened thread.
  - 6. The app keeps the block's own place on the page.
  - 7. A guest who may comment can answer a resolved thread on the same rule, on the rule in DSG-2900.
- **Data:** the thread's own state.
- **API and events:** none.
- **UI:** the comment thread; states: resolved, reopened.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18000, DSG-2900.
- **Acceptance:**
  - [ ] Answer reopens the thread.
  - [ ] Order kept.
  - [ ] Not resolved again alone.
  - [ ] Guest answer allowed.
  - [ ] No line shown.
- **Test plan:** unit (reopen on answer), manual script (resolve a thread and answer it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an answer to a resolved comment at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18002 A resolved comment and the page's history

- **Parent / sub-features:** child of DSG-18000, children DSG-18002.1 (the history), DSG-18002.2 (the undo), DSG-18002.3 (limits)
- **What it does:** Keeps a resolution out of the page's own history of block changes.
- **Rules and edge cases:**
  - 1. A resolution never adds a history entry for the page's blocks, on the rule in DSG-2200.
  - 2. The app never marks the page as edited because a comment was resolved.
  - 3. An undo of a block change leaves resolved comments as they are.
  - 4. The app keeps the resolution's own time on the comment.
  - 5. The app never shows a resolved comment in the page's history list.
  - 6. The app never counts a resolution as a change by the person who resolved it.
  - 7. A page whose only change was a resolution shows the same last edited time as before.
- **Data:** the comment's own time.
- **API and events:** none.
- **UI:** the page screen; states: comment resolved.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18000, DSG-2200.
- **Acceptance:**
  - [ ] No history entry.
  - [ ] Page not marked edited.
  - [ ] Undo leaves comments.
  - [ ] Resolution time kept.
  - [ ] Last edited time unchanged.
- **Test plan:** unit (history untouched), manual script (resolve a comment and open the history).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a resolution and the page's history at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18003 A resolved comment on a block that is deleted

- **Parent / sub-features:** child of DSG-18000, children DSG-18003.1 (the block), DSG-18003.2 (the comment), DSG-18003.3 (limits)
- **What it does:** Keeps a resolved comment readable after the block it sat on is deleted.
- **Rules and edge cases:**
  - 1. A resolved comment on a deleted block stays readable in the page's own comment list and the app never drops it.
  - 2. The app never shows the comment on a block that no longer exists.
  - 3. The app keeps the comment's own text and its own time.
  - 4. The app never restores the block to hold the comment.
  - 5. The app never shows a line about a deleted block in the thread.
  - 6. An open comment on a deleted block follows the same rule and the app never leaves it open on nothing, on the rule in DSG-2100.
  - 7. A page whose blocks were all deleted keeps its comments until the page is archived, on the rule in DSG-9600.
- **Data:** the comment and the block it named.
- **API and events:** none.
- **UI:** the comment list; states: block gone.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18000, DSG-2100, DSG-9600.
- **Acceptance:**
  - [ ] Comment still readable.
  - [ ] Not shown on a missing block.
  - [ ] Text and time kept.
  - [ ] Block not restored.
  - [ ] Comments kept until archive.
- **Test plan:** unit (comment anchor after block delete), manual script (resolve a comment and delete its block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a comment on a deleted block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18004 What a resolution never does

- **Parent / sub-features:** child of DSG-18000, children DSG-18004.1 (no delete), DSG-18004.2 (no report), DSG-18004.3 (limits)
- **What it does:** Keeps a resolution from deleting a comment, closing a thread for others or reporting who settled what.
- **Rules and edge cases:**
  - 1. A resolution never deletes a comment and the app never hides a resolved comment from the people on the page.
  - 2. The app never stops another person from answering a resolved thread.
  - 3. The app never reports who resolved which comment.
  - 4. The app never shows a resolved comment to a guest who cannot comment on the page, on the rule in DSG-2900.
  - 5. The app never resolves a thread after a set time on its own.
  - 6. The app never counts a resolution as work done by the person who resolved it.
  - 7. The help states in one sentence that a resolved comment stays on the page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18000, DSG-2900.
- **Acceptance:**
  - [ ] Comment kept.
  - [ ] Answering still allowed.
  - [ ] Nothing reported.
  - [ ] Guest access unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (resolve a comment and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a resolution may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
