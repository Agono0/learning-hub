# 07.319 Design marketplace: an update a publisher pushes to a bought listing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, a reader who corrects an answer is MKT-32000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31900 An update a publisher pushes to a bought listing

- **Parent / sub-features:** child of MKT-26000, children MKT-31900.1 (the update), MKT-31900.2 (the publisher), MKT-31900.3 (limits)
- **What it does:** Sends a short note about a change to readers who bought the listing, and never changes the copy they already hold.
- **Rules and edge cases:**
  - 1. A publisher sends a short note about a change to readers who bought it, on the rule in MKT-26000.
  - 2. The app never changes a copy a reader already holds, on the rule in MKT-31904.
  - 3. A publisher who sends a note sees who will get it in plain words, on the rule in MKT-31900.
  - 4. The app never sends a note to a reader who did not buy, on the rule in MKT-31900.
  - 5. A reader who gets a note sees the change in plain words, on the rule in MKT-31902.
  - 6. The app never counts a note as a new listing, on the rule in MKT-31904.
  - 7. A publisher who sends a second note sees both kept in order, on the rule in MKT-31901.
- **Data:** the listing's own notes.
- **API and events:** none.
- **UI:** the publisher's own page; states: note sent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Note to buyers only.
  - [ ] Reader copies kept.
  - [ ] Recipients shown.
  - [ ] Change in plain words.
  - [ ] Second note ordered.
- **Test plan:** unit (note path), manual script (send a note to two buyers and one non-buyer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a note to buyers.
- **Arabic and RTL:** The note reads in each reader's own direction.

### MKT-31901 An update the publisher wants to withdraw

- **Parent / sub-features:** child of MKT-31900, children MKT-31901.1 (the withdrawal), MKT-31901.2 (the publisher), MKT-31901.3 (limits)
- **What it does:** Withdraws a note the publisher sent and marks it withdrawn for readers who got it, and never pretends it was never sent.
- **Rules and edge cases:**
  - 1. A publisher withdraws a note they sent, on the rule in MKT-26000.
  - 2. The app never pretends a withdrawn note was never sent, on the rule in MKT-31904.
  - 3. A reader who got it sees it marked withdrawn in one plain line, on the rule in MKT-31901.
  - 4. The app never removes the reader's own copy of the note, on the rule in MKT-31901.
  - 5. A publisher who withdraws sees the note kept in their own list, on the rule in MKT-26000.
  - 6. The app never counts a withdrawal as a refund, on the rule in MKT-31904.
  - 7. A reader who reads it later sees the mark, on the rule in MKT-31901.
- **Data:** the listing's own notes.
- **API and events:** none.
- **UI:** the publisher's own page; states: note withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] Withdrawal works.
  - [ ] Mark shown.
  - [ ] Reader's copy kept.
  - [ ] Note listed for publisher.
  - [ ] Mark stays.
- **Test plan:** unit (withdrawal path), manual script (withdraw a note and open it as a buyer).
- **Sources:** our design.
- **Baseline:** no rule covers an update a publisher withdraws at commit 37105ab.
- **Arabic and RTL:** The mark reads in the reader's own direction.

### MKT-31902 A reader who reads an update

- **Parent / sub-features:** child of MKT-31900, children MKT-31902.1 (the read), MKT-31902.2 (the publisher), MKT-31902.3 (limits)
- **What it does:** Shows a buyer an update on the listing they bought, and never tells the publisher who read it.
- **Rules and edge cases:**
  - 1. A buyer sees an update on the listing they bought, on the rule in MKT-26000.
  - 2. The app never tells a publisher which buyer read a note, on the rule in MKT-31904.
  - 3. A buyer who reads it sees the change and what it means for their own copy, on the rule in MKT-31902.
  - 4. The app never changes the buyer's own copy for a read, on the rule in MKT-31902.
  - 5. A publisher who sends a note sees a count of buyers, not names, on the rule in MKT-26000.
  - 6. The app never counts a read as a complaint, on the rule in MKT-31904.
  - 7. A buyer who wants the new version sees a plain way to get it, on the rule in MKT-31902.
- **Data:** the listing's own notes.
- **API and events:** none.
- **UI:** the buyer's own page; states: update read.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] Update shown.
  - [ ] No names to publisher.
  - [ ] Meaning stated.
  - [ ] Copy unchanged.
  - [ ] New version reachable.
- **Test plan:** unit (read path), manual script (read an update as a buyer and check the publisher's view).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who reads an update at commit 37105ab.
- **Arabic and RTL:** The update reads in the buyer's own direction.

### MKT-31903 An update that changes what the listing offers

- **Parent / sub-features:** child of MKT-31900, children MKT-31903.1 (the change), MKT-31903.2 (the publisher), MKT-31903.3 (limits)
- **What it does:** Marks a note that changes what the listing offers as a change of terms, and never applies it to a buyer who does not accept.
- **Rules and edge cases:**
  - 1. A note that changes what the listing offers is marked as a change of terms, on the rule in MKT-26000.
  - 2. The app never applies a change of terms to a buyer who does not accept, on the rule in MKT-31904.
  - 3. A buyer who sees it can keep their own copy under the old terms, on the rule in MKT-31903.
  - 4. The app never hides the old terms from a buyer, on the rule in MKT-31903.
  - 5. A publisher who marks it sees who has not yet answered, on the rule in MKT-26000.
  - 6. The app never counts a buyer's silence as acceptance, on the rule in MKT-31904.
  - 7. A buyer who accepts sees the new terms on their own copy, on the rule in MKT-31903.
- **Data:** the listing's own notes and terms.
- **API and events:** none.
- **UI:** the publisher's own page; states: terms changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] Marked as terms.
  - [ ] No silent change.
  - [ ] Old copy kept.
  - [ ] Old terms readable.
  - [ ] Silence is not yes.
- **Test plan:** unit (terms path), manual script (send a terms change and answer as one buyer).
- **Sources:** our design.
- **Baseline:** no rule covers an update that changes what the listing offers at commit 37105ab.
- **Arabic and RTL:** Direction follows the buyer's own text.

### MKT-31904 What an update never changes

- **Parent / sub-features:** child of MKT-31900, children MKT-31904.1 (the limits), MKT-31904.2 (the publisher), MKT-31904.3 (limits)
- **What it does:** Keeps an update a note about a change, and never a change to a buyer's own copy, price or record.
- **Rules and edge cases:**
  - 1. An update never changes a buyer's own copy of the item, on the rule in MKT-31904.
  - 2. An update never changes a price a buyer already paid, on the rule in MKT-25600.
  - 3. An update never changes the listing's own licence for past buyers, on the rule in MKT-27800.
  - 4. An update never changes a buyer's own record of the purchase, on the rule in MKT-31904.
  - 5. An update never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An update never changes another publisher's own listing, on the rule in MKT-31904.
  - 7. An update never changes what the marketplace stores about a buyer, on the rule in MKT-31904.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher's own page; states: any update.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] Copies kept.
  - [ ] Price already paid kept.
  - [ ] Licence kept.
  - [ ] Purchase records kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (send an update and compare the buyer's copy).
- **Sources:** our design.
- **Baseline:** no rule covers what an update never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
