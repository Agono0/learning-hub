# 07.252 Design marketplace: a reader who asks for a refund after an item broke

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A refund window is MKT-22600, an item that breaks after an update is MKT-24300, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25200 A reader who asks for a refund after an item broke

- **Parent / sub-features:** child of MKT-22600, children MKT-25200.1 (the ask), MKT-25200.2 (the reader), MKT-25200.3 (limits)
- **What it does:** Lets a reader ask for their money back when an item stopped working, and never decides the refund for the publisher.
- **Rules and edge cases:**
  - 1. A reader asks for a refund with the item's own break named, on the rule in MKT-22600.
  - 2. The app never refuses an ask because the item is still installed, on the rule in MKT-24300.
  - 3. A reader who asks sees the ask on their own record at once, on the rule in MKT-25200.
  - 4. The app never refunds money on its own, on the rule in MKT-25204.
  - 5. A publisher who answers the ask decides it, on the rule in MKT-25201.
  - 6. The app never tells the reader the refund is certain before the publisher answers, on the rule in MKT-25200.
  - 7. A reader who asks after the window closed sees the ask with the window's own date, on the rule in MKT-22600.
- **Data:** the reader's own ask and the purchase.
- **API and events:** none.
- **UI:** the listing; states: refund asked.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-22600.
- **Acceptance:**
  - [ ] Ask recorded.
  - [ ] Break named.
  - [ ] No refund by the app.
  - [ ] Publisher decides.
  - [ ] Window date shown.
- **Test plan:** unit (ask stored), manual script (ask for a refund on a broken item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a reader's own record at commit 37105ab and no rule covers a refund ask.
- **Arabic and RTL:** Direction independent.

### MKT-25201 A publisher who answers a refund ask

- **Parent / sub-features:** child of MKT-25200, children MKT-25201.1 (the answer), MKT-25201.2 (the reader), MKT-25201.3 (limits)
- **What it does:** Lets a publisher grant or refuse a refund ask in their own words, and never leaves the reader without a state.
- **Rules and edge cases:**
  - 1. A publisher answers a refund ask with a grant or a refusal, on the rule in MKT-25200.
  - 2. The app never shows an unanswered ask as refused, on the rule in MKT-25204.
  - 3. A reader whose ask was granted sees the money back on their own record, on the rule in MKT-9300.
  - 4. The app never keeps a granted refund from reaching the reader, on the rule in MKT-25201.
  - 5. A publisher who refuses writes their own reason and the app never adds one, on the rule in MKT-25201.
  - 6. The app never counts a refusal as a report against the publisher, on the rule in MKT-11200.
  - 7. A reader whose ask was refused keeps the item working, on the rule in MKT-9300.
- **Data:** the reader's own ask and the publisher's own answer.
- **API and events:** none.
- **UI:** the listing; states: answered.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25200.
- **Acceptance:**
  - [ ] Grant or refusal.
  - [ ] Unanswered not refused.
  - [ ] Money back on grant.
  - [ ] Reason is the publisher's.
  - [ ] Item kept on refusal.
- **Test plan:** unit (answer path), manual script (answer a refund ask both ways).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers a refund ask at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25202 A refund ask on an item that never broke

- **Parent / sub-features:** child of MKT-25200, children MKT-25202.1 (the no break), MKT-25202.2 (the reader), MKT-25202.3 (limits)
- **What it does:** Lets a reader ask anyway and never words their ask as a fault in the item.
- **Rules and edge cases:**
  - 1. A reader asks for a refund on an item that works, on the rule in MKT-25200.
  - 2. The app never words the ask as a claim that the item is broken, on the rule in MKT-25204.
  - 3. A publisher who answers such an ask does so under their own refund window, on the rule in MKT-22600.
  - 4. The app never refuses the ask for the reader before the publisher sees it, on the rule in MKT-25200.
  - 5. A reader who asks twice on one purchase has one ask, on the rule in MKT-25201.
  - 6. The app never counts such an ask as a report about the item, on the rule in MKT-11200.
  - 7. A reader whose ask was refused keeps the item and its licence, on the rule in MKT-9100.
- **Data:** the reader's own ask.
- **API and events:** none.
- **UI:** the listing; states: ask without a break.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25200.
- **Acceptance:**
  - [ ] Ask accepted.
  - [ ] No fault claimed.
  - [ ] Publisher decides.
  - [ ] One ask.
  - [ ] Licence kept.
- **Test plan:** unit (no break path), manual script (ask for a refund on a working item).
- **Sources:** our design.
- **Baseline:** no rule covers a refund ask on an item that never broke at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25203 A refund ask the reader withdraws

- **Parent / sub-features:** child of MKT-25200, children MKT-25203.1 (the withdraw), MKT-25203.2 (the reader), MKT-25203.3 (limits)
- **What it does:** Lets a reader take back an ask before it is answered and never leaves the publisher answering a closed one.
- **Rules and edge cases:**
  - 1. A withdrawn ask shows as closed to the reader at once, on the rule in MKT-25200.
  - 2. The app never lets a publisher answer an ask the reader withdrew, on the rule in MKT-25201.
  - 3. A reader who withdraws after the publisher answered keeps the answer, on the rule in MKT-25201.
  - 4. The app never takes money back on a withdrawal, on the rule in MKT-25204.
  - 5. A reader who withdraws and asks again on the same purchase has one ask, on the rule in MKT-25200.
  - 6. The app never tells the publisher why the ask was withdrawn.
  - 7. A withdrawn ask leaves the item working as it was, on the rule in MKT-9300.
- **Data:** the reader's own ask.
- **API and events:** none.
- **UI:** the listing; states: withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25200.
- **Acceptance:**
  - [ ] Closed at once.
  - [ ] No answer after.
  - [ ] Answer kept if given.
  - [ ] No money moved.
  - [ ] One ask.
- **Test plan:** unit (withdraw path), manual script (withdraw a refund ask).
- **Sources:** our design.
- **Baseline:** no rule covers a refund ask the reader withdraws at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25204 What a refund ask never changes

- **Parent / sub-features:** child of MKT-25200, children MKT-25204.1 (the limits), MKT-25204.2 (the reader), MKT-25204.3 (limits)
- **What it does:** Keeps a refund ask a request to the publisher, and never a change to the item, its reviews, or another reader's own view.
- **Rules and edge cases:**
  - 1. A refund ask never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 2. A refund ask never changes an item's own price or version, on the rule in MKT-11000.
  - 3. A refund ask never changes another reader's own purchase, on the rule in MKT-9300.
  - 4. A refund ask never changes the publisher's own mark, on the rule in MKT-24100.
  - 5. A refund ask never changes an item's own count of installs, on the rule in MKT-13200.
  - 6. A refund ask never changes what a search finds, on the rule in MKT-19900.
  - 7. A refund ask never changes a licence a reader already accepted, on the rule in MKT-9100.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any ask.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25200.
- **Acceptance:**
  - [ ] Reviews untouched.
  - [ ] Item untouched.
  - [ ] Others' purchases untouched.
  - [ ] Mark untouched.
  - [ ] Licence kept.
- **Test plan:** unit (ask has no other effect), manual script (ask for a refund and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a refund ask never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
