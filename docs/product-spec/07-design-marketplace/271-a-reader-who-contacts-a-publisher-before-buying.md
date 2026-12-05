# 07.271 Design marketplace: a reader who contacts a publisher before buying

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose publisher names a support address is MKT-23100, publisher support and disputes are MKT-2200, and contact records live in `packages/db/src/repos/canvas.ts`.

### MKT-27100 A reader who contacts a publisher before buying

- **Parent / sub-features:** child of MKT-23100, children MKT-27100.1 (the contact), MKT-27100.2 (the user), MKT-27100.3 (limits)
- **What it does:** Lets a reader write to a publisher about an item they have not bought, and never passes their own address on without their word.
- **Rules and edge cases:**
  - 1. A reader writes to a publisher from the item's own page, on the rule in MKT-23100.
  - 2. The app never gives the publisher the reader's own address without their word, on the rule in MKT-27104.
  - 3. A reader who writes sees what the publisher will see, on the rule in MKT-27100.
  - 4. The app never sends a message to a publisher who named no support address, on the rule in MKT-27104.
  - 5. A reader who writes before buying sees the item's own name in the message, on the rule in MKT-27100.
  - 6. The app never counts a message as a review, on the rule in MKT-27104.
  - 7. A reader who writes and then buys sees their own message still in the thread, on the rule in MKT-27102.
- **Data:** the message and what the publisher sees.
- **API and events:** none.
- **UI:** the item page; states: message to the publisher.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own messages.
- **Dependencies:** MKT-23100.
- **Acceptance:**
  - [ ] Message from the item page.
  - [ ] Address not shared unasked.
  - [ ] Preview of what is sent.
  - [ ] Nothing sent without an address.
  - [ ] Not counted as a review.
- **Test plan:** unit (contact path), manual script (write to a publisher from an item the reader has not bought).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds an item's own messages at commit 37105ab and no rule covers a reader writing before buying.
- **Arabic and RTL:** The message reads in the direction the reader wrote it, and the item's own name keeps its direction inside it.

### MKT-27101 A publisher who answers before the reader buys

- **Parent / sub-features:** child of MKT-27100, children MKT-27101.1 (the answer), MKT-27101.2 (the user), MKT-27101.3 (limits)
- **What it does:** Shows a reader an answer that arrives before they buy, and never counts the answer as a promise about the item.
- **Rules and edge cases:**
  - 1. An answer reaches the reader in the same thread, on the rule in MKT-27100.
  - 2. The app never treats an answer as part of the item's own description, on the rule in MKT-27104.
  - 3. A reader who gets an answer sees the publisher's own name and the date, on the rule in MKT-27101.
  - 4. The app never tells the reader the publisher promised anything, on the rule in MKT-27101.
  - 5. A reader who buys after an answer sees the thread unchanged, on the rule in MKT-27100.
  - 6. The app never shows the thread to another reader, on the rule in MKT-27104.
  - 7. A reader who reports a listing over what an answer said goes through the report path, on the rule in MKT-18100.
- **Data:** the thread and its answers.
- **API and events:** none.
- **UI:** the item page; states: answer before buying.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own messages.
- **Dependencies:** MKT-27100.
- **Acceptance:**
  - [ ] Answer in the thread.
  - [ ] Not part of the description.
  - [ ] Name and date shown.
  - [ ] Nothing called a promise.
  - [ ] Thread private.
- **Test plan:** unit (answer path), manual script (answer a reader's question and read the item as another reader).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers before the reader buys at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27102 A reader who contacts a publisher about an item they removed

- **Parent / sub-features:** child of MKT-27100, children MKT-27102.1 (the removed item), MKT-27102.2 (the user), MKT-27102.3 (limits)
- **What it does:** Keeps a reader's own thread with a publisher after they remove the item, and never closes it on them.
- **Rules and edge cases:**
  - 1. A thread survives the reader removing the item, on the rule in MKT-27100.
  - 2. The app never deletes a thread because the item was removed, on the rule in MKT-27104.
  - 3. A reader who removes an item still sees the thread and can answer, on the rule in MKT-27102.
  - 4. The app never sends a new message about an item the reader removed unless they write one, on the rule in MKT-27102.
  - 5. A reader who installs the item again sees the same thread, on the rule in MKT-27100.
  - 6. The app never shows the thread to the publisher after the reader deletes it, on the rule in MKT-27104.
  - 7. A reader who deletes a thread sees it gone from their own list at once, on the rule in MKT-27102.
- **Data:** the thread and its messages.
- **API and events:** none.
- **UI:** the item page; states: thread after a removal.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own messages.
- **Dependencies:** MKT-27100.
- **Acceptance:**
  - [ ] Thread kept.
  - [ ] Nothing deleted alone.
  - [ ] Reader can answer.
  - [ ] Same thread on reinstall.
  - [ ] Delete works for the reader.
- **Test plan:** unit (removal path), manual script (write to a publisher, remove the item, and read the thread).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who contacts a publisher about an item they removed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27103 A message in another language

- **Parent / sub-features:** child of MKT-27100, children MKT-27103.1 (the language), MKT-27103.2 (the user), MKT-27103.3 (limits)
- **What it does:** Sends a reader's own words as they wrote them, and never translates a message on their behalf.
- **Rules and edge cases:**
  - 1. A message is sent in the words the reader wrote, on the rule in MKT-27100.
  - 2. The app never translates a message for the publisher, on the rule in MKT-27104.
  - 3. A reader who writes in a language the publisher may not read sees a plain note that the app will not translate it, on the rule in MKT-27103.
  - 4. The app never changes a message's own direction on the way out, on the rule in MKT-27103.
  - 5. A reader who writes a message with two directions sees each line keep its own, on the rule in MKT-27100.
  - 6. The app never adds a machine translation under a message, on the rule in MKT-27104.
  - 7. A reader who gets an answer in another language sees it as written, on the rule in MKT-27101.
- **Data:** the message as written.
- **API and events:** none.
- **UI:** the item page; states: message in another language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own messages.
- **Dependencies:** MKT-27100.
- **Acceptance:**
  - [ ] Words as written.
  - [ ] Nothing translated.
  - [ ] Plain note.
  - [ ] Direction kept.
  - [ ] Answer as written.
- **Test plan:** unit (language path), manual script (write a message in Arabic to a publisher who lists in English).
- **Sources:** our design.
- **Baseline:** no rule covers a message in another language at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case: a message written in Arabic goes out in its own direction and is not flipped on the way.

### MKT-27104 What contacting a publisher never changes

- **Parent / sub-features:** child of MKT-27100, children MKT-27104.1 (the limits), MKT-27104.2 (the user), MKT-27104.3 (limits)
- **What it does:** Keeps a message a private exchange, and never a change to the listing, the reader's own purchase, or another reader's view.
- **Rules and edge cases:**
  - 1. A message never changes the item's own description or screenshots, on the rule in MKT-27100.
  - 2. A message never changes the item's own price or licence, on the rule in MKT-16200.
  - 3. A message never changes another reader's own threads, on the rule in MKT-27101.
  - 4. A message never changes the item's own reviews or its install count, on the rule in MKT-13200.
  - 5. A message never changes the reader's own installed list, on the rule in MKT-27102.
  - 6. A message never changes what a search finds for the item, on the rule in MKT-27104.
  - 7. A message never changes the publisher's own public answers, on the rule in MKT-23400.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any message.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own messages.
- **Dependencies:** MKT-27100.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Price kept.
  - [ ] Other threads kept.
  - [ ] Counts kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the thread), manual script (write to a publisher and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what contacting a publisher never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
