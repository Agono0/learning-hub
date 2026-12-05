# 07.347 Design marketplace: a reader who waits for a listing to return

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a publisher pauses is MKT-32000, a listing a publisher retires is MKT-34000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34700 A reader who waits for a listing to return

- **Parent / sub-features:** child of MKT-32000, children MKT-34700.1 (the wait), MKT-34700.2 (the reader), MKT-34700.3 (limits)
- **What it does:** Lets a reader ask to hear when a paused listing comes back, and never promises a day it will.
- **Rules and edge cases:**
  - 1. A reader asks to hear when a paused listing returns, on the rule in MKT-32000.
  - 2. The app never promises a day a listing will come back, on the rule in MKT-34704.
  - 3. A reader who asks sees one plain line that they will hear, on the rule in MKT-34700.
  - 4. The app never changes the listing's own price for a wait, on the rule in MKT-25600.
  - 5. A reader who hears later sees one message and no more, on the rule in MKT-34702.
  - 6. The app never counts a wait as a purchase, on the rule in MKT-34704.
  - 7. A reader who stops waiting sees the listing as any other, on the rule in MKT-34701.
- **Data:** the reader's own waits.
- **API and events:** none.
- **UI:** the listing; states: waiting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32000.
- **Acceptance:**
  - [ ] Wait set.
  - [ ] No day promised.
  - [ ] Line shown.
  - [ ] Price kept.
  - [ ] One message only.
- **Test plan:** unit (wait path), manual script (ask to hear about a paused listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a reader waiting for a listing to return.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34701 A reader who stops waiting

- **Parent / sub-features:** child of MKT-34700, children MKT-34701.1 (the stop), MKT-34701.2 (the reader), MKT-34701.3 (limits)
- **What it does:** Ends a wait when a reader asks and never sends them a message after that.
- **Rules and edge cases:**
  - 1. A reader ends their own wait, on the rule in MKT-32000.
  - 2. The app never sends a message after a wait ends, on the rule in MKT-34704.
  - 3. A reader who stops sees one plain line that the wait ended, on the rule in MKT-34701.
  - 4. The app never changes the listing's own state for a stop, on the rule in MKT-34701.
  - 5. A reader who asks again later sees a new wait, on the rule in MKT-34700.
  - 6. The app never counts a stopped wait as a refused one, on the rule in MKT-34704.
  - 7. A publisher who looks sees the count of waiting readers drop, on the rule in MKT-34701.
- **Data:** the reader's own waits.
- **API and events:** none.
- **UI:** the listing; states: wait ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34700.
- **Acceptance:**
  - [ ] Wait ends.
  - [ ] Nothing sent after.
  - [ ] Line shown.
  - [ ] Listing kept.
  - [ ] New wait possible.
- **Test plan:** unit (stop path), manual script (stop a wait and let the listing return).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who stops waiting at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34702 A listing that returns at a different price

- **Parent / sub-features:** child of MKT-34700, children MKT-34702.1 (the price), MKT-34702.2 (the reader), MKT-34702.3 (limits)
- **What it does:** Tells a waiting reader the new price when a listing returns, and never lets the message stand for the old one.
- **Rules and edge cases:**
  - 1. A waiting reader sees the new price with the message, on the rule in MKT-32000.
  - 2. The app never lets a message stand for the price the reader first saw, on the rule in MKT-34704.
  - 3. A reader who reads it sees the price as it stands that day, on the rule in MKT-34702.
  - 4. The app never changes the listing's own price for the message, on the rule in MKT-34702.
  - 5. A reader who buys sees the price they were shown, on the rule in MKT-34700.
  - 6. The app never counts a changed price as a new listing, on the rule in MKT-34704.
  - 7. A reader who does not buy sees no further messages, on the rule in MKT-34702.
- **Data:** the reader's own waits.
- **API and events:** none.
- **UI:** the listing; states: back at a new price.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34700.
- **Acceptance:**
  - [ ] New price in the message.
  - [ ] Nothing stale.
  - [ ] Price as it stands.
  - [ ] Price kept.
  - [ ] One message only.
- **Test plan:** unit (price path), manual script (return a paused listing at a new price).
- **Sources:** our design.
- **Baseline:** no rule covers a listing that returns at a different price at commit 37105ab.
- **Arabic and RTL:** The amount reads in the reader's own direction.

### MKT-34703 A wait on a listing that is retired instead

- **Parent / sub-features:** child of MKT-34700, children MKT-34703.1 (the retirement), MKT-34703.2 (the reader), MKT-34703.3 (limits)
- **What it does:** Says plainly to a waiting reader that the listing is retired for good, and never leaves them waiting on it.
- **Rules and edge cases:**
  - 1. A waiting reader hears when a listing is retired, on the rule in MKT-34000.
  - 2. The app never leaves a reader waiting on a retired listing, on the rule in MKT-34704.
  - 3. A reader who hears sees one plain line that it is not coming back, on the rule in MKT-34703.
  - 4. The app never changes the listing's own state for the message, on the rule in MKT-34703.
  - 5. A reader who bought earlier sees their own item kept, on the rule in MKT-34700.
  - 6. The app never counts the message as a return, on the rule in MKT-34704.
  - 7. A reader who looks later sees the listing gone from their waits, on the rule in MKT-34703.
- **Data:** the reader's own waits.
- **API and events:** none.
- **UI:** the listing; states: retired while waiting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34700.
- **Acceptance:**
  - [ ] Message sent.
  - [ ] Nothing left waiting.
  - [ ] Line shown.
  - [ ] State kept.
  - [ ] Gone from waits.
- **Test plan:** unit (retire path), manual script (retire a listing a reader waits on).
- **Sources:** our design.
- **Baseline:** no rule covers a wait on a listing that is retired at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34704 What a wait never changes

- **Parent / sub-features:** child of MKT-34700, children MKT-34704.1 (the limits), MKT-34704.2 (the reader), MKT-34704.3 (limits)
- **What it does:** Keeps a wait a message to come, and never a change to the listing, its price or another reader's own waits.
- **Rules and edge cases:**
  - 1. A wait never changes the listing's own price, on the rule in MKT-25600.
  - 2. A wait never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A wait never changes the listing's own state, on the rule in MKT-34704.
  - 4. A wait never changes another reader's own waits, on the rule in MKT-34704.
  - 5. A wait never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A wait never changes the publisher's own answer times, on the rule in MKT-34704.
  - 7. A wait never changes what the marketplace stores about a reader, on the rule in MKT-34704.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any wait.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] State kept.
  - [ ] Other waits kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (wait on a listing and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a wait never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
