# 07.343 Design marketplace: a reader who asks before buying

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A question asked in public is MKT-32800, a publisher's answer with a link is MKT-30200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34300 A reader who asks before buying

- **Parent / sub-features:** child of MKT-32800, children MKT-34300.1 (the question), MKT-34300.2 (the reader), MKT-34300.3 (limits)
- **What it does:** Lets a reader ask a publisher one question before they buy, and never shows that question to other readers.
- **Rules and edge cases:**
  - 1. A reader asks one question before buying, on the rule in MKT-32800.
  - 2. The app never shows that question to other readers, on the rule in MKT-34304.
  - 3. A reader who asks sees one plain line that the publisher answers, on the rule in MKT-34300.
  - 4. The app never changes the reader's own words for the ask, on the rule in MKT-34300.
  - 5. A publisher who answers sees only that reader's question, on the rule in MKT-34302.
  - 6. The app never counts the question as a review, on the rule in MKT-34304.
  - 7. A reader who asks twice sees one question kept, on the rule in MKT-34301.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: asked privately.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32800.
- **Acceptance:**
  - [ ] Ask works.
  - [ ] Nothing public.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] One question kept.
- **Test plan:** unit (ask path), manual script (ask a question and look at the public page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a question asked before buying.
- **Arabic and RTL:** The question reads in the reader's own direction.

### MKT-34301 A question a publisher never answers

- **Parent / sub-features:** child of MKT-34300, children MKT-34301.1 (the silence), MKT-34301.2 (the reader), MKT-34301.3 (limits)
- **What it does:** Says plainly to a reader when a publisher has not answered, and never pretends an answer came.
- **Rules and edge cases:**
  - 1. A reader whose question sits unanswered sees how long it has sat, on the rule in MKT-32800.
  - 2. The app never pretends an answer came, on the rule in MKT-34304.
  - 3. A reader who waits sees one plain line and a way to take the question back, on the rule in MKT-34301.
  - 4. The app never changes the publisher's own page for a waiting question, on the rule in MKT-34301.
  - 5. A publisher who looks sees the question with its own date, on the rule in MKT-34300.
  - 6. The app never counts a waiting question as a refused one, on the rule in MKT-34304.
  - 7. A reader who takes it back sees it gone from the publisher's page, on the rule in MKT-34301.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: unanswered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34300.
- **Acceptance:**
  - [ ] Time shown.
  - [ ] Nothing faked.
  - [ ] Take back works.
  - [ ] Publisher sees the date.
  - [ ] Gone when taken back.
- **Test plan:** unit (silence path), manual script (ask and wait a day).
- **Sources:** our design.
- **Baseline:** no rule covers a question a publisher never answers at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34302 A publisher who answers with a link

- **Parent / sub-features:** child of MKT-34300, children MKT-34302.1 (the link), MKT-34302.2 (the publisher), MKT-34302.3 (limits)
- **What it does:** Lets a publisher answer with a link to their own site, and never makes a reader leave the marketplace to read the answer.
- **Rules and edge cases:**
  - 1. A publisher answers with a link to their own site, on the rule in MKT-30200.
  - 2. The app never makes a reader leave to read the answer, on the rule in MKT-34304.
  - 3. A reader who reads the answer sees the link and where it goes, on the rule in MKT-34302.
  - 4. The app never changes the publisher's own words for a link, on the rule in MKT-34302.
  - 5. A reader who follows it sees a plain warning that they are leaving, on the rule in MKT-34300.
  - 6. The app never counts a link as a paid placement, on the rule in MKT-34304.
  - 7. A publisher who corrects the answer sees the earlier words replaced, on the rule in MKT-31400.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the listing; states: answered with a link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34300.
- **Acceptance:**
  - [ ] Answer readable here.
  - [ ] Destination shown.
  - [ ] Words kept.
  - [ ] Leaving warned.
  - [ ] Correction replaces.
- **Test plan:** unit (link path), manual script (answer a question with a link).
- **Sources:** our design.
- **Baseline:** no rule covers an answer with a link to the publisher's own site at commit 37105ab.
- **Arabic and RTL:** The destination reads in the reader's own direction.

### MKT-34303 A question that gives away a reader's own details

- **Parent / sub-features:** child of MKT-34300, children MKT-34303.1 (the details), MKT-34303.2 (the reader), MKT-34303.3 (limits)
- **What it does:** Warns a reader when their question holds an address or a phone number, and never sends it on without their say.
- **Rules and edge cases:**
  - 1. A question holding an address or a phone number warns the reader, on the rule in MKT-32800.
  - 2. The app never sends such a question on without the reader's say, on the rule in MKT-34304.
  - 3. A reader who sees the warning can take the details out, on the rule in MKT-34303.
  - 4. The app never changes the reader's own words to hide details, on the rule in MKT-34303.
  - 5. A publisher who reads the question sees it as the reader sent it, on the rule in MKT-34300.
  - 6. The app never counts a held question as a sent one, on the rule in MKT-34304.
  - 7. A reader who sends it anyway sees it sent with the details, on the rule in MKT-34303.
- **Data:** the listing's own questions.
- **API and events:** none.
- **UI:** the question box; states: details found.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34300.
- **Acceptance:**
  - [ ] Warning shown.
  - [ ] Nothing sent unasked.
  - [ ] Details removable.
  - [ ] Words kept.
  - [ ] Sending anyway works.
- **Test plan:** unit (details path), manual script (ask with a phone number in the text).
- **Sources:** our design.
- **Baseline:** no rule covers a question that holds a reader's own details at commit 37105ab.
- **Arabic and RTL:** The warning reads in the reader's own direction.

### MKT-34304 What a question never changes

- **Parent / sub-features:** child of MKT-34300, children MKT-34304.1 (the limits), MKT-34304.2 (the reader), MKT-34304.3 (limits)
- **What it does:** Keeps a question a message to one publisher, and never a change to the listing, its price or another reader's own page.
- **Rules and edge cases:**
  - 1. A question never changes the listing's own price, on the rule in MKT-25600.
  - 2. A question never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A question never changes the listing's own screenshots or words, on the rule in MKT-34304.
  - 4. A question never changes another reader's own question, on the rule in MKT-34304.
  - 5. A question never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A question never changes the publisher's own answer count in public, on the rule in MKT-34304.
  - 7. A question never changes what the marketplace stores about a reader, on the rule in MKT-34304.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any question.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34300.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Listing words kept.
  - [ ] Other questions kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (ask a question and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a question never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
