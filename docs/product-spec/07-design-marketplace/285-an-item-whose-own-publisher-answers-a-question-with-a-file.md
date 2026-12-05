# 07.285 Design marketplace: an item whose own publisher answers a question with a file

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose publisher answers with a video is MKT-27700, a question the publisher answers in private is MKT-26100, and questions live in `packages/db/src/repos/canvas.ts`.

### MKT-28500 An item whose own publisher answers a question with a file

- **Parent / sub-features:** child of MKT-27700, children MKT-28500.1 (the file), MKT-28500.2 (the reader), MKT-28500.3 (limits)
- **What it does:** Lets a publisher answer a reader's question with a file, and never opens a file to anyone but the reader who asked.
- **Rules and edge cases:**
  - 1. An answer with a file shows the file's own name and size, on the rule in MKT-27700.
  - 2. The app never shows a publisher's answer file to a reader who did not ask, on the rule in MKT-28504.
  - 3. A reader who opens the answer sees the file download to their own device, on the rule in MKT-28500.
  - 4. The app never scans a publisher's file for the reader's own safety silently, on the rule in MKT-28504.
  - 5. A publisher who answers with a file sees it attached to the answer for good, on the rule in MKT-28500.
  - 6. The app never counts an answer file as part of the item's own files, on the rule in MKT-28502.
  - 7. A reader who buys the item later does not get the answer file, on the rule in MKT-28500.
- **Data:** the question, the answer and the file.
- **API and events:** none.
- **UI:** the question page; states: answered with a file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-27700.
- **Acceptance:**
  - [ ] Name and size shown.
  - [ ] Only the asker sees it.
  - [ ] Downloads to the asker.
  - [ ] Attached for good.
  - [ ] Not part of the item.
- **Test plan:** unit (file answer path), manual script (answer a question with a file and open it as another reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own questions at commit 37105ab and no rule covers an answer with a file.
- **Arabic and RTL:** The file's own name reads in its own direction, and the answer's own words in the reader's.

### MKT-28501 An answer file the publisher replaces

- **Parent / sub-features:** child of MKT-28500, children MKT-28501.1 (the replacement), MKT-28501.2 (the reader), MKT-28501.3 (limits)
- **What it does:** Lets a publisher replace a file in an answer, and never swaps it under the reader without a word.
- **Rules and edge cases:**
  - 1. A replaced answer file shows the new file with a plain line about the change, on the rule in MKT-28500.
  - 2. The app never swaps an answer file under a reader without a word, on the rule in MKT-28504.
  - 3. A reader who already downloaded the old file keeps it, on the rule in MKT-28501.
  - 4. The app never deletes the old file from a reader's own device, on the rule in MKT-28501.
  - 5. A publisher who replaces a file sees both versions named on the answer, on the rule in MKT-28500.
  - 6. The app never counts a replacement as a new answer, on the rule in MKT-28504.
  - 7. A reader who opens the answer again sees the new file first, on the rule in MKT-28501.
- **Data:** the answer and its file.
- **API and events:** none.
- **UI:** the question page; states: file replaced.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-28500.
- **Acceptance:**
  - [ ] New file named.
  - [ ] Change stated.
  - [ ] Old file kept.
  - [ ] Both versions listed.
  - [ ] Not a new answer.
- **Test plan:** unit (replacement path), manual script (replace an answer file and open the answer again).
- **Sources:** our design.
- **Baseline:** no rule covers an answer file the publisher replaces at commit 37105ab.
- **Arabic and RTL:** The plain line reads in the reader's own direction.

### MKT-28502 An answer file that is too big to send

- **Parent / sub-features:** child of MKT-28500, children MKT-28502.1 (the big file), MKT-28502.2 (the reader), MKT-28502.3 (limits)
- **What it does:** Tells a publisher their file is too big for an answer, and never sends half of it.
- **Rules and edge cases:**
  - 1. A file over the answer's own size limit is refused in one line, on the rule in MKT-28500.
  - 2. The app never sends half of a file, on the rule in MKT-28504.
  - 3. A publisher who sees the line can answer with words or a link instead, on the rule in MKT-28502.
  - 4. The app never cuts a file down to fit, on the rule in MKT-28502.
  - 5. A reader who sees an answer without a file sees the words the publisher wrote, on the rule in MKT-28500.
  - 6. The app never counts a refused file as a broken answer, on the rule in MKT-28504.
  - 7. A publisher whose file fits sees it attach as any other, on the rule in MKT-28500.
- **Data:** the answer and its file.
- **API and events:** none.
- **UI:** the question page; states: file too big.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-28500.
- **Acceptance:**
  - [ ] Refused in one line.
  - [ ] Nothing half sent.
  - [ ] Words or link offered.
  - [ ] Nothing cut down.
  - [ ] Words still shown.
- **Test plan:** unit (big file path), manual script (answer a question with a file over the limit).
- **Sources:** our design.
- **Baseline:** no rule covers an answer file that is too big to send at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-28503 A reader who asks again after an answer with a file

- **Parent / sub-features:** child of MKT-28500, children MKT-28503.1 (the follow up), MKT-28503.2 (the reader), MKT-28503.3 (limits)
- **What it does:** Keeps a reader's follow up beside the answer it follows, and never starts a new question thread for it.
- **Rules and edge cases:**
  - 1. A follow up sits under the answer it follows, on the rule in MKT-28500.
  - 2. The app never starts a new question thread for a follow up, on the rule in MKT-28504.
  - 3. A reader who asks again sees the earlier answer and its file in the same place, on the rule in MKT-28503.
  - 4. The app never re-sends the answer file to the reader unasked, on the rule in MKT-28503.
  - 5. A publisher who answers a follow up sees both answers in order, on the rule in MKT-28500.
  - 6. The app never counts a follow up as a second question in the item's own count, on the rule in MKT-28504.
  - 7. A reader who closes the question keeps the file they downloaded, on the rule in MKT-28501.
- **Data:** the question and its answers.
- **API and events:** none.
- **UI:** the question page; states: follow up.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-28500.
- **Acceptance:**
  - [ ] Follow up under the answer.
  - [ ] No new thread.
  - [ ] Earlier answer in place.
  - [ ] No unasked re-send.
  - [ ] Not a second question.
- **Test plan:** unit (follow up path), manual script (answer with a file, then ask again).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who asks again after an answer with a file at commit 37105ab.
- **Arabic and RTL:** Direction follows each run's own text.

### MKT-28504 What an answer file never does

- **Parent / sub-features:** child of MKT-28500, children MKT-28504.1 (the limits), MKT-28504.2 (the reader), MKT-28504.3 (limits)
- **What it does:** Keeps an answer file a reply to one reader, and never a second listing or a way to hand out the item.
- **Rules and edge cases:**
  - 1. An answer file never becomes part of the item's own files, on the rule in `packages/core/src/plugin.ts`.
  - 2. An answer file never reaches a reader who did not ask, on the rule in MKT-28500.
  - 3. An answer file never counts as a licence, on the rule in MKT-16200.
  - 4. An answer file never changes the item's own price, on the rule in MKT-6000.
  - 5. An answer file never changes the item's own reviews, on the rule in MKT-25800.
  - 6. An answer file never changes what a search finds for the item, on the rule in MKT-28504.
  - 7. An answer file never changes the publisher's own word about the item, on the rule in MKT-28504.
- **Data:** none.
- **API and events:** none.
- **UI:** the question page; states: any answer file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-28500.
- **Acceptance:**
  - [ ] Not part of the item.
  - [ ] Only the asker.
  - [ ] Not a licence.
  - [ ] Price kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the answer), manual script (answer with a file and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what an answer file never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
