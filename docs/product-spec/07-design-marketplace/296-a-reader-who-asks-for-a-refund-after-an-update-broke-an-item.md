# 07.296 Design marketplace: a reader who asks for a refund after an update broke an item

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who withdraws an item is MKT-9900, a card that is refused is MKT-26600, and purchase records live in `packages/db/src/repos/canvas.ts`.

### MKT-29600 A reader who asks for a refund after an update broke an item

- **Parent / sub-features:** child of MKT-26600, children MKT-29600.1 (the request), MKT-29600.2 (the publisher), MKT-29600.3 (limits)
- **What it does:** Lets a reader ask for their money back when a later version of an item stopped working for them, and never takes the item away while the request is open.
- **Rules and edge cases:**
  - 1. A reader can ask for a refund in one step from the item's own page, on the rule in MKT-26600.
  - 2. The app never takes an item away from a reader while their request is open, on the rule in MKT-29604.
  - 3. A reader who asks sees the item's own version they bought in the request, on the rule in MKT-29600.
  - 4. The app never decides a refund on its own, on the rule in MKT-29604.
  - 5. A publisher who answers sees the reader's own words and the version, on the rule in MKT-29601.
  - 6. The app never counts a request as a review, on the rule in MKT-29604.
  - 7. A reader who withdraws the request keeps the item, on the rule in MKT-29600.
- **Data:** the reader's own purchase and request.
- **API and events:** none.
- **UI:** the item page; states: refund asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-26600.
- **Acceptance:**
  - [ ] One step to ask.
  - [ ] Item kept while open.
  - [ ] Version shown.
  - [ ] Publisher sees the words.
  - [ ] Withdraw keeps the item.
- **Test plan:** unit (request path), manual script (ask for a refund and withdraw it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds purchase records at commit 37105ab and no rule covers a refund asked after an update.
- **Arabic and RTL:** The request's own words read in the reader's direction.

### MKT-29601 A publisher who answers a refund request

- **Parent / sub-features:** child of MKT-29600, children MKT-29601.1 (the answer), MKT-29601.2 (the publisher), MKT-29601.3 (limits)
- **What it does:** Gives a publisher one plain way to answer a refund request, and never lets the answer change the reader's own licence before they agree.
- **Rules and edge cases:**
  - 1. A publisher answers a request in one reply, on the rule in MKT-29600.
  - 2. The app never changes a reader's own licence from a publisher's answer alone, on the rule in MKT-29604.
  - 3. A publisher who answers sees the reader's own words in full, on the rule in MKT-29601.
  - 4. The app never shows a publisher the reader's own payment details, on the rule in MKT-29601.
  - 5. A reader who reads the answer sees it on the item's own page, on the rule in MKT-29600.
  - 6. The app never counts an answer as a new version of the item, on the rule in MKT-29604.
  - 7. A publisher who answers twice sees one thread of answers, on the rule in MKT-29601.
- **Data:** the request's own answers.
- **API and events:** none.
- **UI:** the publisher's own page; states: answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29600.
- **Acceptance:**
  - [ ] One reply.
  - [ ] Licence unchanged.
  - [ ] Words in full.
  - [ ] No payment details shown.
  - [ ] One thread.
- **Test plan:** unit (answer path), manual script (answer a request as a publisher and read it as the reader).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers a refund request at commit 37105ab.
- **Arabic and RTL:** The answer reads in the publisher's own direction.

### MKT-29602 A refund the marketplace grants

- **Parent / sub-features:** child of MKT-29600, children MKT-29602.1 (the grant), MKT-29602.2 (the publisher), MKT-29602.3 (limits)
- **What it does:** Tells both sides plainly when the marketplace itself grants a refund, and never leaves the publisher to find out from a balance alone.
- **Rules and edge cases:**
  - 1. A granted refund reaches the reader's own method and is said in one line, on the rule in MKT-29600.
  - 2. The app never leaves a publisher to find out from a balance alone, on the rule in MKT-29604.
  - 3. A publisher who sees the grant sees the reader's own request beside it, on the rule in MKT-29602.
  - 4. The app never grants a refund without a reason a reader can read, on the rule in MKT-29602.
  - 5. A reader who is granted a refund keeps the item until the money lands, on the rule in MKT-29600.
  - 6. The app never counts a grant as a bad review of the item, on the rule in MKT-29604.
  - 7. A publisher who disagrees can say so once on the same thread, on the rule in MKT-29602.
- **Data:** the request's own outcome.
- **API and events:** none.
- **UI:** both sides' own pages; states: granted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29600.
- **Acceptance:**
  - [ ] Reader told plainly.
  - [ ] Publisher told.
  - [ ] Request shown beside the grant.
  - [ ] Reason readable.
  - [ ] Item kept until the money lands.
- **Test plan:** unit (grant path), manual script (grant a refund and check both sides' own pages).
- **Sources:** our design.
- **Baseline:** no rule covers a refund the marketplace grants at commit 37105ab.
- **Arabic and RTL:** Both lines read in each side's own direction.

### MKT-29603 A refund request the publisher never answers

- **Parent / sub-features:** child of MKT-29600, children MKT-29603.1 (the silence), MKT-29603.2 (the publisher), MKT-29603.3 (limits)
- **What it does:** Says plainly when a publisher has not answered a request, and never treats silence as agreement or refusal.
- **Rules and edge cases:**
  - 1. A request with no answer says so plainly to the reader, on the rule in MKT-29600.
  - 2. The app never treats a publisher's silence as a refusal, on the rule in MKT-29604.
  - 3. A reader who sees the silence can ask the marketplace once, on the rule in MKT-29603.
  - 4. The app never closes a request on silence alone, on the rule in MKT-29603.
  - 5. A publisher who sees the request again sees the reader's own words unchanged, on the rule in MKT-29600.
  - 6. The app never counts silence as a slow answer in the publisher's own record, on the rule in MKT-29604.
  - 7. A reader who asks the marketplace sees the same request thread, on the rule in MKT-29603.
- **Data:** the request's own state.
- **API and events:** none.
- **UI:** the item page; states: unanswered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29600.
- **Acceptance:**
  - [ ] Silence stated.
  - [ ] Not a refusal.
  - [ ] Marketplace ask offered once.
  - [ ] Request not closed.
  - [ ] Same thread kept.
- **Test plan:** unit (silence path), manual script (leave a request unanswered and read the item page).
- **Sources:** our design.
- **Baseline:** no rule covers a refund request the publisher never answers at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29604 What a refund request never changes

- **Parent / sub-features:** child of MKT-29600, children MKT-29604.1 (the limits), MKT-29604.2 (the publisher), MKT-29604.3 (limits)
- **What it does:** Keeps a refund request a conversation about one purchase, and never a change to the item, its price or anyone's own record.
- **Rules and edge cases:**
  - 1. A request never changes an item's own price, on the rule in MKT-25600.
  - 2. A request never changes an item's own licence for other readers, on the rule in MKT-27800.
  - 3. A request never changes a reader's own licence before the request is settled, on the rule in MKT-29604.
  - 4. A request never changes a publisher's own record of other sales, on the rule in MKT-29604.
  - 5. A request never changes what a search finds about an item, on the rule in MKT-28900.
  - 6. A request never changes another reader's own purchase, on the rule in MKT-29604.
  - 7. A request never changes what the marketplace stores about a reader beyond this purchase, on the rule in MKT-29604.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any request.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29600.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Reader's licence kept.
  - [ ] Other sales kept.
  - [ ] Other readers kept.
- **Test plan:** unit (no stored change), manual script (open and settle a request and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a refund request never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
