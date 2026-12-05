# 07.363 Design marketplace: a reader who reads what others asked

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who asks before buying is MKT-34300, a publisher who answers with a video is MKT-34800, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36300 A reader who reads what others asked

- **Parent / sub-features:** child of MKT-34300, children MKT-36300.1 (the questions), MKT-36300.2 (the reader), MKT-36300.3 (limits)
- **What it does:** Shows a reader the questions other readers asked about a listing, and never shows who asked them.
- **Rules and edge cases:**
  - 1. A reader reads the questions others asked, on the rule in MKT-34300.
  - 2. The app never shows who asked a question, on the rule in MKT-36304.
  - 3. A reader who reads sees the answers beside the questions, on the rule in MKT-36300.
  - 4. The app never changes a question's own words for the display, on the rule in MKT-36300.
  - 5. A reader who looks sees the newest first, on the rule in MKT-36302.
  - 6. The app never counts a question as a review, on the rule in MKT-36304.
  - 7. A reader who asks their own sees it added at the top, on the rule in MKT-36301.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: questions listed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34300.
- **Acceptance:**
  - [ ] Questions shown.
  - [ ] Nobody named.
  - [ ] Answers beside them.
  - [ ] Words kept.
  - [ ] Newest first.
- **Test plan:** unit (list path), manual script (open a listing with four questions).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers reading questions others asked.
- **Arabic and RTL:** Questions read in their own language and direction.

### MKT-36301 A question the publisher has not answered

- **Parent / sub-features:** child of MKT-36300, children MKT-36301.1 (the wait), MKT-36301.2 (the reader), MKT-36301.3 (limits)
- **What it does:** Marks a question with no answer yet, and never lets a reader think the publisher answered it.
- **Rules and edge cases:**
  - 1. A question with no answer is marked plainly, on the rule in MKT-34300.
  - 2. The app never lets an unanswered question look answered, on the rule in MKT-36304.
  - 3. A reader who looks sees how long it has waited, on the rule in MKT-36301.
  - 4. The app never changes the question's own words while it waits, on the rule in MKT-36301.
  - 5. A reader who reads on sees the publisher's own reply when it comes, on the rule in MKT-36300.
  - 6. The app never counts the wait as a fault in the listing, on the rule in MKT-36304.
  - 7. A reader who asks the same question sees the earlier one linked, on the rule in MKT-36301.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: unanswered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36300.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Nothing looks answered.
  - [ ] Wait shown.
  - [ ] Words kept.
  - [ ] Reply appears.
- **Test plan:** unit (wait path), manual script (read a listing with an unanswered question).
- **Sources:** our design.
- **Baseline:** no rule covers a question the publisher has not answered at commit 37105ab.
- **Arabic and RTL:** The mark reads in the reader's own direction.

### MKT-36302 A question the publisher answers with a video

- **Parent / sub-features:** child of MKT-36300, children MKT-36302.1 (the video), MKT-36302.2 (the reader), MKT-36302.3 (limits)
- **What it does:** Plays an answer recorded as a video beside its question, and never starts it without the reader asking.
- **Rules and edge cases:**
  - 1. A video answer plays beside its question, on the rule in MKT-34800.
  - 2. The app never starts a video without the reader asking, on the rule in MKT-36304.
  - 3. A reader who looks sees the length before playing, on the rule in MKT-36302.
  - 4. The app never changes the question's own words for the video, on the rule in MKT-36302.
  - 5. A reader who plays hears the answer from its start, on the rule in MKT-36300.
  - 6. The app never counts the video as a review, on the rule in MKT-36304.
  - 7. A reader who cannot play it sees the answer's own words instead, on the rule in MKT-36302.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: video answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36300.
- **Acceptance:**
  - [ ] Plays beside the question.
  - [ ] Nothing autoplays.
  - [ ] Length shown.
  - [ ] Words kept.
  - [ ] Words fallback.
- **Test plan:** unit (video path), manual script (open a listing with a video answer).
- **Sources:** our design.
- **Baseline:** no rule covers a question answered with a video at commit 37105ab.
- **Arabic and RTL:** The video plays with captions in the reader's own language.

### MKT-36303 A question a reader wants taken down

- **Parent / sub-features:** child of MKT-36300, children MKT-36303.1 (the takedown), MKT-36303.2 (the reader), MKT-36303.3 (limits)
- **What it does:** Lets a reader ask for their own question to come down, and never takes down a question that helps other readers without the publisher saying so.
- **Rules and edge cases:**
  - 1. A reader asks for their own question to come down, on the rule in MKT-34300.
  - 2. The app never takes down a question another reader still needs without the publisher's word, on the rule in MKT-36304.
  - 3. A reader who asks sees the question marked as asked to come down, on the rule in MKT-36303.
  - 4. The app never changes the answer beside it for the ask, on the rule in MKT-36303.
  - 5. A reader who looks sees it gone once it comes down, on the rule in MKT-36300.
  - 6. The app never counts the ask as a review takedown, on the rule in MKT-33900.
  - 7. A reader who asks twice sees the first ask still open, on the rule in MKT-36303.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: asked to come down.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36300.
- **Acceptance:**
  - [ ] Ask works.
  - [ ] Nothing pulled unasked.
  - [ ] Mark shown.
  - [ ] Answer kept.
  - [ ] Gone after.
- **Test plan:** unit (takedown path), manual script (ask for a question to come down).
- **Sources:** our design.
- **Baseline:** no rule covers a question a reader wants taken down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36304 What a public question never changes

- **Parent / sub-features:** child of MKT-36300, children MKT-36304.1 (the limits), MKT-36304.2 (the reader), MKT-36304.3 (limits)
- **What it does:** Keeps a question a reader's own words to a publisher, and never a change to the listing, its price or another reader's name.
- **Rules and edge cases:**
  - 1. A question never changes the listing's own words, on the rule in MKT-36304.
  - 2. A question never changes the listing's own price, on the rule in MKT-25600.
  - 3. A question never shows who asked it, on the rule in MKT-36304.
  - 4. A question never changes another reader's own question, on the rule in MKT-36304.
  - 5. A question never changes the listing's own reviews, on the rule in MKT-36304.
  - 6. A question never changes what a search finds about the listing, on the rule in MKT-28900.
  - 7. A question never changes the publisher's own name, on the rule in MKT-36304.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any question.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36300.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Price kept.
  - [ ] Nobody named.
  - [ ] Other questions kept.
  - [ ] Reviews kept.
- **Test plan:** unit (no stored change), manual script (ask a question and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a public question never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
