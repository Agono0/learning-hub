# 07.328 Design marketplace: a question a reader asks in public

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers a reader is MKT-26000, a reader who leaves a review before installing is MKT-26900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32800 A question a reader asks in public

- **Parent / sub-features:** child of MKT-26000, children MKT-32800.1 (the question), MKT-32800.2 (the reader), MKT-32800.3 (limits)
- **What it does:** Lets a reader ask a question on a listing where other readers can see it, and never shows their own account details with it.
- **Rules and edge cases:**
  - 1. A reader asks a question on a listing in public, on the rule in MKT-26000.
  - 2. The app never shows a reader's own account details with a question, on the rule in MKT-32804.
  - 3. A reader who asks sees their question with their own chosen name, on the rule in MKT-32800.
  - 4. The app never changes a question's own words after it is sent, on the rule in MKT-32800.
  - 5. A publisher who sees it can answer where everyone sees, on the rule in MKT-32802.
  - 6. The app never counts a question as a review, on the rule in MKT-32804.
  - 7. A reader who asks twice sees both questions kept, on the rule in MKT-32801.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: question asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Public question.
  - [ ] No account details.
  - [ ] Chosen name used.
  - [ ] Words kept.
  - [ ] Two questions kept.
- **Test plan:** unit (question path), manual script (ask a question and read the listing as another reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a public question.
- **Arabic and RTL:** The question keeps the reader's own direction.

### MKT-32801 A question a reader deletes

- **Parent / sub-features:** child of MKT-32800, children MKT-32801.1 (the delete), MKT-32801.2 (the reader), MKT-32801.3 (limits)
- **What it does:** Deletes a reader's own question and its answer together, and never deletes another reader's question.
- **Rules and edge cases:**
  - 1. A reader deletes their own question, on the rule in MKT-26000.
  - 2. The app never deletes another reader's own question, on the rule in MKT-32804.
  - 3. A reader who deletes sees the answer go with it, on the rule in MKT-32801.
  - 4. The app never keeps the publisher's own answer visible without the question, on the rule in MKT-32801.
  - 5. A publisher who answered sees one plain line that the question went, on the rule in MKT-32800.
  - 6. The app never counts a deleted question as a withdrawn listing, on the rule in MKT-32804.
  - 7. A reader who asks again sees a fresh question, on the rule in MKT-32801.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: question deleted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32800.
- **Acceptance:**
  - [ ] Own question only.
  - [ ] Nothing of others.
  - [ ] Answer goes too.
  - [ ] No orphan answer.
  - [ ] Fresh question works.
- **Test plan:** unit (delete path), manual script (delete an answered question).
- **Sources:** our design.
- **Baseline:** no rule covers a question a reader deletes at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-32802 A publisher who answers in public

- **Parent / sub-features:** child of MKT-32800, children MKT-32802.1 (the answer), MKT-32802.2 (the reader), MKT-32802.3 (limits)
- **What it does:** Lets a publisher answer a question where other readers see it, and never shows them the asker's own account.
- **Rules and edge cases:**
  - 1. A publisher answers a question in public, on the rule in MKT-26000.
  - 2. The app never shows a publisher the asker's own account details, on the rule in MKT-32804.
  - 3. A publisher who answers sees one answer per question, on the rule in MKT-32802.
  - 4. The app never changes a question's own words in an answer, on the rule in MKT-32802.
  - 5. A reader who reads the answer sees it under the question, on the rule in MKT-32800.
  - 6. The app never counts an answer as a change to the listing, on the rule in MKT-32804.
  - 7. A publisher who answers again sees the second answer beside the first, on the rule in MKT-32802.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the publisher's own page; states: answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32800.
- **Acceptance:**
  - [ ] Answer in public.
  - [ ] No account details.
  - [ ] One answer each.
  - [ ] Question kept.
  - [ ] Second answer kept.
- **Test plan:** unit (answer path), manual script (answer a question and read it as another reader).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers in public at commit 37105ab.
- **Arabic and RTL:** The answer reads in the publisher's own direction.

### MKT-32803 A question a publisher cannot answer

- **Parent / sub-features:** child of MKT-32800, children MKT-32803.1 (the unanswered), MKT-32803.2 (the reader), MKT-32803.3 (limits)
- **What it does:** Shows a question with no answer as unanswered, and never fills the gap with a note the publisher did not write.
- **Rules and edge cases:**
  - 1. A question with no answer shows as unanswered, on the rule in MKT-26000.
  - 2. The app never writes an answer for a publisher, on the rule in MKT-32804.
  - 3. A reader who sees it sees when the question was asked, on the rule in MKT-32803.
  - 4. The app never hides an unanswered question from readers, on the rule in MKT-32803.
  - 5. A publisher who stops selling sees the old questions kept, on the rule in MKT-32800.
  - 6. The app never counts an unanswered question as a complaint, on the rule in MKT-32804.
  - 7. A publisher who answers late sees the answer shown, on the rule in MKT-32803.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: unanswered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32800.
- **Acceptance:**
  - [ ] Marked unanswered.
  - [ ] Nothing written.
  - [ ] Ask date shown.
  - [ ] Nothing hidden.
  - [ ] Late answer shown.
- **Test plan:** unit (unanswered path), manual script (leave a question unanswered for a day).
- **Sources:** our design.
- **Baseline:** no rule covers a question a publisher cannot answer at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-32804 What a public question never changes

- **Parent / sub-features:** child of MKT-32800, children MKT-32804.1 (the limits), MKT-32804.2 (the reader), MKT-32804.3 (limits)
- **What it does:** Keeps a question a reader's own words to a publisher, and never a change to a listing, a price or another reader's own record.
- **Rules and edge cases:**
  - 1. A question never changes a listing's own price, on the rule in MKT-25600.
  - 2. A question never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A question never changes a reader's own purchase, on the rule in MKT-32804.
  - 4. A question never changes another reader's own questions, on the rule in MKT-32804.
  - 5. A question never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A question never changes a reader's own saved list, on the rule in MKT-13700.
  - 7. A question never changes what the marketplace stores about a reader, on the rule in MKT-32804.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any question.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32800.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Others' questions kept.
  - [ ] Saved lists kept.
- **Test plan:** unit (no stored change), manual script (ask and answer a question and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a public question never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
