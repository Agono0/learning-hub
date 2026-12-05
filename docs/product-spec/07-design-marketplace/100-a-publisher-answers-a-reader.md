# 07.100 Design marketplace: a publisher answers a reader

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. The publisher's name is MKT-9000; the listing's words are MKT-9203.

### MKT-10000 A reader's question to a publisher

- **Parent / sub-features:** child of MKT-4700, children MKT-10000.1 (where it is asked), MKT-10000.2 (what it carries), MKT-10000.3 (limits)
- **What it does:** Lets a reader ask one publisher one question about an item, without either one's address changing hands.
- **Rules and edge cases:**
  - 1. A listing offers one control to ask its publisher a question, and the question is written on the listing rather than in mail.
  - 2. A question holds at most three hundred characters and one paragraph, and it names the item it belongs to.
  - 3. The app never shows a publisher's address, a reader's address or any way to reach a person off the app.
  - 4. A reader may ask one question about an item at a time, and the app refuses a second in one line until the first is answered.
  - 5. The app never sends the question by mail and never puts a reader's words anywhere outside the listing.
  - 6. A question is kept with the item, so a publisher sees it on their own item and not in a separate inbox.
  - 7. The app never lets a reader ask about an item that is not listed, and the control is absent there.
- **Data:** questions.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] One control on the listing.
  - [ ] Three hundred characters.
  - [ ] No addresses shown.
  - [ ] One open question per reader.
  - [ ] Question kept with the item.
- **Test plan:** unit (second question refused), copy review of the listing's control.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists and no way to reach a publisher; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The field takes the direction of the text the reader types.

### MKT-10001 A publisher's answer

- **Parent / sub-features:** child of MKT-10000, children MKT-10001.1 (the answer), MKT-10001.2 (who sees it), MKT-10001.3 (limits)
- **What it does:** Lets a publisher answer a question in one line that the reader sees and no one else does.
- **Rules and edge cases:**
  - 1. A publisher answers in one line of at most three hundred characters, and the answer sits under the question.
  - 2. The reader who asked sees the answer when they next open the listing, and the app sends no notice about it.
  - 3. The app never shows a question or an answer to another reader, since a question belongs to the person who asked.
  - 4. A publisher may answer once and change the answer later, and the reader sees the newest words.
  - 5. The app never lets a publisher delete a question, and a question stands until its reader removes it.
  - 6. A question and its answer are removed from the listing when the item is withdrawn, on the rule in MKT-9900, and the app keeps neither.
  - 7. The app never counts questions on a listing and never shows how quickly a publisher answers.
- **Data:** questions.
- **API and events:** none.
- **UI:** the listing page, the publisher's own item.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-10000.
- **Acceptance:**
  - [ ] One answer, three hundred characters.
  - [ ] Reader sees it on next open.
  - [ ] No other reader sees it.
  - [ ] Answer can be changed.
  - [ ] Nothing counted.
- **Test plan:** unit (answer visible to the asker only), check a withdrawn item's questions.
- **Sources:** our design.
- **Baseline:** `[ ]` no question path exists.
- **Arabic and RTL:** Answers follow the direction of their own text.

### MKT-10002 A question nobody answers

- **Parent / sub-features:** child of MKT-10000, children MKT-10002.1 (the wait), MKT-10002.2 (removing), MKT-10002.3 (limits)
- **What it does:** Keeps an unanswered question from blocking a reader or nagging a publisher.
- **Rules and edge cases:**
  - 1. An unanswered question stands until the reader removes it, and the app never closes it on a timer.
  - 2. The app never reminds a publisher about a question and never shows a count of unanswered ones.
  - 3. A reader may remove their question at any time, and the app takes it and its answer off the listing.
  - 4. Where a publisher has left, on the rule in MKT-9001, the question stands with no answer and the app says nothing about why.
  - 5. The app never shows a reader whether a publisher has read the question.
  - 6. A reader who removes a question may ask again, and the app does not keep the removed words.
  - 7. The app never moves a question to another item when the publisher republishes one, since a question belongs to the listing it was asked on.
- **Data:** questions.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10000.
- **Acceptance:**
  - [ ] Question stands, no timer.
  - [ ] No reminders.
  - [ ] Reader can remove it.
  - [ ] No read mark.
  - [ ] Nothing kept after removal.
- **Test plan:** unit (remove a question, ask again), check a departed publisher's item.
- **Sources:** our design.
- **Baseline:** `[ ]` no question path exists.
- **Arabic and RTL:** Direction independent.

### MKT-10003 A question that carries someone else's words

- **Parent / sub-features:** child of MKT-10000, children MKT-10003.1 (links), MKT-10003.2 (addresses), MKT-10003.3 (limits)
- **What it does:** Keeps a question and an answer from becoming a way to send a link or an address through the marketplace.
- **Rules and edge cases:**
  - 1. A question and an answer hold words only, and the app never turns part of one into a link, on the rule in DSG-10000 for what a link needs.
  - 2. Where a question holds something that looks like an address, the app keeps it as words and shows it as the reader typed it.
  - 3. The app never draws a preview of anything a question names.
  - 4. The app never sends a question or an answer to a service and keeps both on the app's own store.
  - 5. A publisher cannot answer with a file, a picture or a link, and the app offers no control for any of them.
  - 6. The app never reads a question for a phone number or an address and never flags one.
  - 7. The help states in one sentence that a question and an answer are words on a listing that only the asker and the publisher see.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10000.
- **Acceptance:**
  - [ ] Words only.
  - [ ] No link drawn.
  - [ ] No previews.
  - [ ] No files or pictures.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no link or file path sits on a question.
- **Sources:** our design.
- **Baseline:** `[ ]` no question path exists.
- **Arabic and RTL:** The sentence is translated.

### MKT-10004 What questions do not become

- **Parent / sub-features:** child of MKT-10000, children MKT-10004.1 (no public thread), MKT-10004.2 (no rating), MKT-10004.3 (limits)
- **What it does:** Keeps questions from turning into reviews or a public thread on a listing.
- **Rules and edge cases:**
  - 1. A question and its answer are never shown publicly and never gathered into a list of common questions.
  - 2. The app never turns an answer into a rating, a score or a count on the listing, on the rule in MKT-9404.
  - 3. A reader cannot answer another reader's question, and the app offers no reply between readers.
  - 4. The app never sorts questions, since a listing holds at most the questions its readers asked.
  - 5. No copy calls the questions a forum, a community or support.
  - 6. The app never sends a question to a person other than the item's publishers.
  - 7. The help states in one sentence that a question goes to the item's publishers and no one else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10000.
- **Acceptance:**
  - [ ] Never public.
  - [ ] No rating from an answer.
  - [ ] No reader to reader reply.
  - [ ] Wording avoids forum terms.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the question's readers.
- **Sources:** our design.
- **Baseline:** `[ ]` no question path exists.
- **Arabic and RTL:** The sentence is translated.
