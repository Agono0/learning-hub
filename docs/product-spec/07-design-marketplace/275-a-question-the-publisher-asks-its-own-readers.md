# 07.275 Design marketplace: a question the publisher asks its own readers

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher's note to readers is MKT-10100, an item whose publisher answers a question in private is MKT-26100, and answers live in `packages/db/src/repos/canvas.ts`.

### MKT-27500 A question the publisher asks its own readers

- **Parent / sub-features:** child of MKT-10100, children MKT-27500.1 (the question), MKT-27500.2 (the user), MKT-27500.3 (limits)
- **What it does:** Lets a publisher ask the readers who own an item a question, and never counts a reader who ignores it as one who answered.
- **Rules and edge cases:**
  - 1. A question reaches only the readers who own the item, on the rule in MKT-10100.
  - 2. The app never shows a publisher's question to a reader who does not own the item, on the rule in MKT-27504.
  - 3. A reader who answers sees their own answer saved with the date, on the rule in MKT-27500.
  - 4. The app never counts an ignored question as an answer, on the rule in MKT-27504.
  - 5. A reader who answers with no words sees their choice saved as it is, on the rule in MKT-27500.
  - 6. The app never shows one reader's own answer to another reader, on the rule in MKT-27504.
  - 7. A publisher who closes a question sees the answers it holds, on the rule in MKT-27502.
- **Data:** the question and the answers.
- **API and events:** none.
- **UI:** the item page; states: question from the publisher.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-10100.
- **Acceptance:**
  - [ ] Only owners asked.
  - [ ] Answer saved with a date.
  - [ ] Ignored not counted.
  - [ ] Answers private.
  - [ ] Closed question keeps answers.
- **Test plan:** unit (question path), manual script (ask owners a question and answer it as one).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own questions at commit 37105ab and no rule covers a question the publisher asks readers.
- **Arabic and RTL:** A question reads in the direction the publisher wrote it, and each reader's own answer keeps its own direction.

### MKT-27501 A reader who changes their answer

- **Parent / sub-features:** child of MKT-27500, children MKT-27501.1 (the change), MKT-27501.2 (the user), MKT-27501.3 (limits)
- **What it does:** Lets a reader change an answer while the question is open, and never keeps the first answer beside the second.
- **Rules and edge cases:**
  - 1. A reader changes an answer while the question is open, on the rule in MKT-27500.
  - 2. The app never keeps two answers from one reader, on the rule in MKT-27504.
  - 3. A reader who changes an answer sees the new one in their own view at once, on the rule in MKT-27501.
  - 4. The app never changes the answer's own date when it is changed, on the rule in MKT-27501.
  - 5. A reader who changes an answer after the question closed is told it is closed, on the rule in MKT-27502.
  - 6. The app never counts a change as a second answer, on the rule in MKT-27501.
  - 7. A reader who changes an answer keeps the first one in their own record of what they sent, on the rule in MKT-27500.
- **Data:** the question and the reader's answer.
- **API and events:** none.
- **UI:** the item page; states: answer changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-27500.
- **Acceptance:**
  - [ ] One answer kept.
  - [ ] Change shown at once.
  - [ ] Date kept.
  - [ ] Closed question refuses.
  - [ ] Nothing counted twice.
- **Test plan:** unit (change path), manual script (answer a question and change the answer).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who changes their answer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27502 A question the publisher closes

- **Parent / sub-features:** child of MKT-27500, children MKT-27502.1 (the close), MKT-27502.2 (the user), MKT-27502.3 (limits)
- **What it does:** Closes a question to new answers when the publisher ends it, and never takes the answers it holds.
- **Rules and edge cases:**
  - 1. A closed question takes no new answers, on the rule in MKT-27500.
  - 2. The app never removes the answers a closed question holds, on the rule in MKT-27504.
  - 3. A reader who opens a closed question sees the answers it holds without their names, on the rule in MKT-27502.
  - 4. The app never shows a closed question as still open, on the rule in MKT-27502.
  - 5. A reader who answered before the close sees their own answer kept, on the rule in MKT-27500.
  - 6. The app never counts a closed question as a deleted one, on the rule in MKT-27502.
  - 7. A publisher who closes a question with no answers sees it listed as one nobody answered, on the rule in MKT-27500.
- **Data:** the question and its answers.
- **API and events:** none.
- **UI:** the item page; states: question closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-27500.
- **Acceptance:**
  - [ ] No new answers.
  - [ ] Answers kept.
  - [ ] Shown without names.
  - [ ] Not shown as open.
  - [ ] Empty close listed.
- **Test plan:** unit (close path), manual script (close a question and open it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a question the publisher closes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27503 A question asked in another language

- **Parent / sub-features:** child of MKT-27500, children MKT-27503.1 (the language), MKT-27503.2 (the user), MKT-27503.3 (limits)
- **What it does:** Sends a publisher's question in each reader's own app language, and never mixes two languages in one question.
- **Rules and edge cases:**
  - 1. A question reaches each reader in their own app language, on the rule in MKT-27500.
  - 2. The app never mixes the publisher's language with the reader's in one line, on the rule in MKT-27504.
  - 3. A reader whose language the publisher did not write sees the publisher's own words and that they are not translated, on the rule in MKT-27503.
  - 4. The app never translates a reader's own answer on the way to the publisher, on the rule in MKT-27503.
  - 5. A reader who changes the app's own language sees the question in it, on the rule in MKT-27500.
  - 6. The app never changes the question's own words between readers, on the rule in MKT-27503.
  - 7. A publisher who reads answers in two languages sees each answer in the language it was written in, on the rule in MKT-27503.
- **Data:** the question and its answers.
- **API and events:** none.
- **UI:** the item page; states: question in another language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-27500.
- **Acceptance:**
  - [ ] Reader's language used.
  - [ ] No mixing.
  - [ ] Publisher's words named as untranslated.
  - [ ] Answers untranslated.
  - [ ] Question words kept.
- **Test plan:** unit (language path), manual script (ask a question and read it in two app languages).
- **Sources:** our design.
- **Baseline:** no rule covers a question asked in another language at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case: an Arabic question and an English answer each keep their own direction in the publisher's own view.

### MKT-27504 What a publisher's question never changes

- **Parent / sub-features:** child of MKT-27500, children MKT-27504.1 (the limits), MKT-27504.2 (the user), MKT-27504.3 (limits)
- **What it does:** Keeps a question a private exchange, and never a change to the item, a reader's own purchase, or what a search finds.
- **Rules and edge cases:**
  - 1. A question never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A question never changes the item's own description or price, on the rule in MKT-27500.
  - 3. A question never changes a reader's own purchase or licence, on the rule in MKT-16200.
  - 4. A question never changes another reader's own answers, on the rule in MKT-27502.
  - 5. A question never changes the item's own reviews or its install count, on the rule in MKT-13200.
  - 6. A question never changes what a search finds for the item, on the rule in MKT-27504.
  - 7. A question never changes a reader's own saved items, on the rule in MKT-27501.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any question.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-27500.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Listing kept.
  - [ ] Purchases kept.
  - [ ] Counts kept.
  - [ ] Saved items kept.
- **Test plan:** unit (no stored change beyond the answers), manual script (ask a question and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a publisher's question never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
