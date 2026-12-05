# 06.227 Page designer: a block the user marks as a question

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A note on a block is DSG-4400, a block whose text the user makes bold is DSG-21300, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-22700 A block the user marks as a question

- **Parent / sub-features:** child of DSG-4400, children DSG-22700.1 (the mark), DSG-22700.2 (the reader), DSG-22700.3 (limits)
- **What it does:** Lets a user set a block aside as something still to be answered, and never shows it to a reader as a fault in the page.
- **Rules and edge cases:**
  - 1. A block marked as a question carries a quiet mark and the app never changes the block's own words.
  - 2. The mark belongs to the page's own content and every reader sees it, on the rule in DSG-4400.
  - 3. The app never answers a question on the page's behalf and never removes the mark on its own.
  - 4. The app never counts a question in the page's own count of words, on the rule in DSG-16100.
  - 5. A block the user marks and then answers loses the mark and the app keeps the answer as the block's own text.
  - 6. The app never shows a question as a comment, on the rule in DSG-22501.
  - 7. A guest sees the question's own mark as the page's owner made it, on the rule in DSG-21503.
- **Data:** the block's own mark.
- **API and events:** none.
- **UI:** the page; states: question, answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-4400.
- **Acceptance:**
  - [ ] Quiet mark.
  - [ ] Words unchanged.
  - [ ] Every reader sees it.
  - [ ] Nothing answered for the user.
  - [ ] Mark clears when answered.
- **Test plan:** unit (mark stored), manual script (mark a block as a question and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's marks at commit 37105ab and no rule covers a question mark on a block.
- **Arabic and RTL:** The mark sits on the edge the page's direction begins at.

### DSG-22701 A page's own list of questions

- **Parent / sub-features:** child of DSG-22700, children DSG-22701.1 (the list), DSG-22701.2 (the user), DSG-22701.3 (limits)
- **What it does:** Shows the page's owner the questions still open, and never shows that list to a reader.
- **Rules and edge cases:**
  - 1. The page's own questions are listed for its owner with their own block's first words and the app never shows the list to a reader, on the rule in DSG-22700.
  - 2. The app never counts a question as an unanswered comment, on the rule in DSG-22501.
  - 3. A question the owner answers leaves the list at once.
  - 4. The app never shows the list in the page's own outline, on the rule in DSG-14500.
  - 5. A reader who looks at the page sees no count of questions.
  - 6. The app never sends the owner a message about a question, on the rule in DSG-22702.
  - 7. A page with no questions shows no empty list.
- **Data:** the page's own marks.
- **API and events:** none.
- **UI:** the page; states: questions open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the marks.
- **Dependencies:** DSG-22700.
- **Acceptance:**
  - [ ] Owner sees the list.
  - [ ] Readers do not.
  - [ ] Answered ones leave.
  - [ ] No empty list.
  - [ ] Nothing sent.
- **Test plan:** unit (question list), manual script (mark two blocks and open the owner's view).
- **Sources:** our design.
- **Baseline:** no rule covers a page's own list of questions at commit 37105ab.
- **Arabic and RTL:** The list follows the owner's own direction.

### DSG-22702 A question nobody answers

- **Parent / sub-features:** child of DSG-22700, children DSG-22702.1 (the question), DSG-22702.2 (the reader), DSG-22702.3 (limits)
- **What it does:** Keeps an old question where it is, and never turns it into a warning or a count a reader has to carry.
- **Rules and edge cases:**
  - 1. A question that stays open keeps its own mark and the app never makes it heavier over time, on the rule in DSG-22700.
  - 2. The app never sends anyone a reminder about it.
  - 3. The app never blocks the page from being shared because a question is open, on the rule in DSG-18100.
  - 4. The app never shows a reader a count of open questions.
  - 5. A question the owner deletes with its block leaves nothing behind.
  - 6. The app never keeps the question in the page's own history as an open item, on the rule in DSG-4300.
  - 7. The app never changes a block's own text because its question is old.
- **Data:** the block's own mark.
- **API and events:** none.
- **UI:** the page; states: question open for long.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the marks.
- **Dependencies:** DSG-22700.
- **Acceptance:**
  - [ ] Mark unchanged.
  - [ ] No reminder.
  - [ ] Sharing allowed.
  - [ ] No count.
  - [ ] Nothing in history.
- **Test plan:** unit (old question), manual script (leave a question open and share the page).
- **Sources:** our design.
- **Baseline:** no rule covers a question that stays open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22703 A question in a page someone else edits

- **Parent / sub-features:** child of DSG-22700, children DSG-22703.1 (the page), DSG-22703.2 (the user), DSG-22703.3 (limits)
- **What it does:** Keeps a question with its own block when another person edits the page, and never lets their edit answer it.
- **Rules and edge cases:**
  - 1. A question stays with its block when another person changes the page's other blocks, on the rule in DSG-22700.
  - 2. The app never removes the mark because another person edited the block's words.
  - 3. The app never counts another person's edit as an answer.
  - 4. A block the other person moves takes its question with it, on the rule in DSG-14900.
  - 5. The app never shows the other person the owner's own list of questions, on the rule in DSG-22701.
  - 6. A block the other person deletes takes its question with it and the app never shows it in the list.
  - 7. The app never keeps two questions on one block.
- **Data:** the block's own mark.
- **API and events:** none.
- **UI:** the page; states: edited by another person.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the marks.
- **Dependencies:** DSG-22700.
- **Acceptance:**
  - [ ] Question follows its block.
  - [ ] Not answered by an edit.
  - [ ] Move keeps it.
  - [ ] Deleted with the block.
  - [ ] One per block.
- **Test plan:** unit (edit by another person), manual script (edit a page holding a question from another account).
- **Sources:** our design.
- **Baseline:** no rule covers a question in a page another person edits at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22704 What a question never changes

- **Parent / sub-features:** child of DSG-22700, children DSG-22704.1 (the limits), DSG-22704.2 (the reader), DSG-22704.3 (limits)
- **What it does:** Keeps a question a mark on a block, and never a change to the block's words or to the page's own record.
- **Rules and edge cases:**
  - 1. A question never changes a block's own words and never adds a question mark the user did not type.
  - 2. A question never changes a block's own order or its place in the page.
  - 3. A question never changes what a search inside the page finds, on the rule in DSG-21101.
  - 4. A question never changes the block's own count of words, on the rule in DSG-16104.
  - 5. A question never appears in the page's own history as a change of its own, on the rule in DSG-4300.
  - 6. A question never changes what a reader copies out of the page.
  - 7. A question never survives into a page the text is pasted into, on the rule in DSG-21304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any question.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-22700.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Order kept.
  - [ ] Search unchanged.
  - [ ] Count unchanged.
  - [ ] Copy plain.
- **Test plan:** unit (stored text after a mark), manual script (mark a block and copy the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a question never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
