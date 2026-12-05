# 07.292 Design marketplace: a publisher who stops answering questions

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A question the publisher answers in private is MKT-26100, a listing whose support address stops working is MKT-27200, and questions live in `packages/db/src/repos/canvas.ts`.

### MKT-29200 A publisher who stops answering questions

- **Parent / sub-features:** child of MKT-26100, children MKT-29200.1 (the silence), MKT-29200.2 (the reader), MKT-29200.3 (limits)
- **What it does:** Shows a reader that a publisher has not answered questions for a long time, and never hides the questions they left open.
- **Rules and edge cases:**
  - 1. A publisher who has not answered for a long time is marked on their listings, on the rule in MKT-26100.
  - 2. The app never hides the questions a publisher left open, on the rule in MKT-29204.
  - 3. A reader who sees the mark can still ask a question, on the rule in MKT-29200.
  - 4. The app never stops a publisher from answering because of the mark, on the rule in MKT-29204.
  - 5. A reader who asks anyway sees the question in the open list, on the rule in MKT-29200.
  - 6. The app never counts the mark as a report against the publisher, on the rule in MKT-28600.
  - 7. A publisher who answers once sees the mark go, on the rule in MKT-29201.
- **Data:** the item's own questions and the publisher's own answers.
- **API and events:** none.
- **UI:** the item page; states: publisher quiet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-26100.
- **Acceptance:**
  - [ ] Mark on the listing.
  - [ ] Open questions shown.
  - [ ] Asking still possible.
  - [ ] Answering still possible.
  - [ ] Mark goes on an answer.
- **Test plan:** unit (silence path), manual script (open a listing whose publisher has not answered for months).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own questions at commit 37105ab and no rule covers a publisher who stops answering.
- **Arabic and RTL:** The mark reads in the reader's own direction.

### MKT-29201 A question a publisher answers after a long silence

- **Parent / sub-features:** child of MKT-29200, children MKT-29201.1 (the late answer), MKT-29201.2 (the reader), MKT-29201.3 (limits)
- **What it does:** Posts a late answer on the question it belongs to, and never moves it to the top of the list as if it were new.
- **Rules and edge cases:**
  - 1. A late answer sits on the question it belongs to, on the rule in MKT-29200.
  - 2. The app never moves a late answer to the top as if it were a new question, on the rule in MKT-29204.
  - 3. A reader who asked sees the answer where they asked, on the rule in MKT-29201.
  - 4. The app never tells every reader of the item about a late answer, on the rule in MKT-29204.
  - 5. A reader who reads the answer sees the question above it, on the rule in MKT-29200.
  - 6. The app never counts a late answer as a new listing change, on the rule in MKT-20700.
  - 7. A publisher who answers late sees the mark go from their listings, on the rule in MKT-29200.
- **Data:** the item's own questions and answers.
- **API and events:** none.
- **UI:** the question page; states: answered late.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29200.
- **Acceptance:**
  - [ ] Answer on its question.
  - [ ] Nothing moved to the top.
  - [ ] Asker sees it there.
  - [ ] No notice to everyone.
  - [ ] Mark gone.
- **Test plan:** unit (late path), manual script (answer an old question and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a question answered after a long silence at commit 37105ab.
- **Arabic and RTL:** Direction follows the answer's own text.

### MKT-29202 A question no publisher will answer because the item is withdrawn

- **Parent / sub-features:** child of MKT-29200, children MKT-29202.1 (the withdrawn item), MKT-29202.2 (the reader), MKT-29202.3 (limits)
- **What it does:** Says an item is withdrawn when a reader tries to ask about it, and never takes a question nobody can answer.
- **Rules and edge cases:**
  - 1. A reader asking about a withdrawn item sees it is withdrawn in one line, on the rule in MKT-29200.
  - 2. The app never takes a question on a withdrawn item, on the rule in MKT-29204.
  - 3. A reader who already bought sees their own questions kept, on the rule in MKT-29202.
  - 4. The app never deletes a question a reader asked before a withdrawal, on the rule in MKT-29202.
  - 5. A publisher who withdrew sees the old questions still there, on the rule in MKT-29200.
  - 6. The app never counts a refused question as a report, on the rule in MKT-28600.
  - 7. A reader whose item comes back sees asking work again, on the rule in MKT-29202.
- **Data:** the item's own questions and its state.
- **API and events:** none.
- **UI:** the question page; states: item withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29200.
- **Acceptance:**
  - [ ] Line about the withdrawal.
  - [ ] No new question taken.
  - [ ] Old questions kept.
  - [ ] Nothing deleted.
  - [ ] Asking back when the item returns.
- **Test plan:** unit (withdrawn path), manual script (try to ask about a withdrawn item).
- **Sources:** our design.
- **Baseline:** no rule covers a question about a withdrawn item at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29203 A publisher who answers one reader and not another

- **Parent / sub-features:** child of MKT-29200, children MKT-29203.1 (the uneven answers), MKT-29203.2 (the reader), MKT-29203.3 (limits)
- **What it does:** Keeps each answer with its own question when a publisher answers some and not others, and never shows a reader another reader's answer as their own.
- **Rules and edge cases:**
  - 1. Each answer stays with the question it belongs to, on the rule in MKT-29200.
  - 2. The app never shows a reader another reader's own answer as theirs, on the rule in MKT-29204.
  - 3. A reader whose question is unanswered sees it still open, on the rule in MKT-29203.
  - 4. The app never marks an unanswered question as read by the publisher, on the rule in MKT-29203.
  - 5. A publisher who answers the second question sees both answers in order, on the rule in MKT-29200.
  - 6. The app never counts an unanswered question as refused, on the rule in MKT-29204.
  - 7. A reader who asks again on an open question sees it stay one question, on the rule in MKT-29203.
- **Data:** the item's own questions and answers.
- **API and events:** none.
- **UI:** the question page; states: some answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29200.
- **Acceptance:**
  - [ ] Answers on their own questions.
  - [ ] Nothing shown as another's.
  - [ ] Open question stays open.
  - [ ] Not counted as refused.
  - [ ] One question after a follow up.
- **Test plan:** unit (uneven path), manual script (answer one of two questions and open both).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers one reader and not another at commit 37105ab.
- **Arabic and RTL:** Direction follows each question's own text.

### MKT-29204 What a quiet publisher never changes

- **Parent / sub-features:** child of MKT-29200, children MKT-29204.1 (the limits), MKT-29204.2 (the reader), MKT-29204.3 (limits)
- **What it does:** Keeps a publisher's own silence a fact about their answers, and never a change to the item or to what readers can do with it.
- **Rules and edge cases:**
  - 1. A quiet publisher never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A quiet publisher never changes the item's own price, on the rule in MKT-6000.
  - 3. A quiet publisher never changes a reader's own licence, on the rule in MKT-16200.
  - 4. A quiet publisher never stops readers buying the item, on the rule in MKT-29204.
  - 5. A quiet publisher never changes the item's own reviews, on the rule in MKT-25800.
  - 6. A quiet publisher never changes what a search finds for the item, on the rule in MKT-29204.
  - 7. A quiet publisher never changes another publisher's own listings, on the rule in MKT-29204.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any silence.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29200.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Licences kept.
  - [ ] Buying still works.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (open a listing whose publisher is quiet and try to buy).
- **Sources:** our design.
- **Baseline:** no rule covers what a quiet publisher never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
