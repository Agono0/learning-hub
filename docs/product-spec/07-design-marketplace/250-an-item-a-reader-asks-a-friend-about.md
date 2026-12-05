# 07.250 Design marketplace: an item a reader asks a friend about before buying

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader gifts to another person is MKT-22800, the price on an item page is MKT-6000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25000 An item a reader asks a friend about before buying

- **Parent / sub-features:** child of MKT-6000, children MKT-25000.1 (the ask), MKT-25000.2 (the reader), MKT-25000.3 (limits)
- **What it does:** Lets a reader send one person a question about an item, and never sends them the reader's own purchase or browsing.
- **Rules and edge cases:**
  - 1. A reader sends a friend a question about one item, on the rule in MKT-6000.
  - 2. The app never sends the friend anything about the reader's other items, on the rule in MKT-25004.
  - 3. A reader who asks sees the question they sent on the item's own page, on the rule in MKT-25000.
  - 4. The app never sends a question to a person the reader did not pick, on the rule in MKT-25004.
  - 5. A friend who answers writes to the reader alone, on the rule in MKT-25001.
  - 6. The app never tells the publisher that a reader asked a friend, on the rule in MKT-2100.
  - 7. A reader who asks about an item that went away sees the question marked gone, on the rule in MKT-24500.
- **Data:** the reader's own question.
- **API and events:** none.
- **UI:** the listing; states: asked a friend.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] One item asked about.
  - [ ] Nothing else sent.
  - [ ] Question shown.
  - [ ] Answer private.
  - [ ] Publisher not told.
- **Test plan:** unit (ask stored), manual script (ask a friend about an item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a reader's own record at commit 37105ab and no rule covers asking a friend.
- **Arabic and RTL:** The question follows the page's own direction.

### MKT-25001 A friend's own answer

- **Parent / sub-features:** child of MKT-25000, children MKT-25001.1 (the answer), MKT-25001.2 (the reader), MKT-25001.3 (limits)
- **What it does:** Shows a reader their friend's own words about the item and never shows them as a review on the listing.
- **Rules and edge cases:**
  - 1. A friend's own answer reaches the reader who asked, on the rule in MKT-25000.
  - 2. The app never shows a friend's answer as a review on the listing, on the rule in MKT-17600.
  - 3. A reader who reads an answer sees it beside their own question, on the rule in MKT-25000.
  - 4. The app never counts a friend's answer as an item's own rating, on the rule in MKT-17600.
  - 5. A friend who answers twice has both answers for the reader, on the rule in MKT-25001.
  - 6. The app never shows the answer to another reader, on the rule in MKT-25004.
  - 7. A reader who answers their own friend's question keeps the answer out of the listing, on the rule in MKT-25001.
- **Data:** the reader's own question and the friend's own answer.
- **API and events:** none.
- **UI:** the listing; states: answered by a friend.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25000.
- **Acceptance:**
  - [ ] Answer reaches the asker.
  - [ ] Not a review.
  - [ ] Beside the question.
  - [ ] Not a rating.
  - [ ] Private.
- **Test plan:** unit (answer path), manual script (answer a friend's question).
- **Sources:** our design.
- **Baseline:** no rule covers a friend's own answer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25002 An ask about an item that went away

- **Parent / sub-features:** child of MKT-25000, children MKT-25002.1 (the gone), MKT-25002.2 (the reader), MKT-25002.3 (limits)
- **What it does:** Tells a reader when the item they asked about is gone, and never leaves the friend's own link working as if it were there.
- **Rules and edge cases:**
  - 1. An item that went away shows the reader's own question marked gone, on the rule in MKT-24500.
  - 2. The app never keeps the friend's own link to the item working, on the rule in MKT-25004.
  - 3. A reader whose item went away keeps the friend's own answer, on the rule in MKT-25001.
  - 4. The app never tells the friend that the item went away unless they open the link, on the rule in MKT-25001.
  - 5. A reader who asks about the same item again after it comes back gets a new question, on the rule in MKT-25000.
  - 6. The app never counts a gone item as a purchase the reader made, on the rule in MKT-9300.
  - 7. A gone item's own price stays out of the reader's own question, on the rule in MKT-6000.
- **Data:** the reader's own question.
- **API and events:** none.
- **UI:** the listing; states: item gone.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25000.
- **Acceptance:**
  - [ ] Marked gone.
  - [ ] Link stops.
  - [ ] Answer kept.
  - [ ] Nothing purchased.
  - [ ] New question later.
- **Test plan:** unit (gone path), manual script (withdraw an item a reader asked about).
- **Sources:** our design.
- **Baseline:** no rule covers an ask about an item that went away at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25003 An ask the reader cancels

- **Parent / sub-features:** child of MKT-25000, children MKT-25003.1 (the cancel), MKT-25003.2 (the reader), MKT-25003.3 (limits)
- **What it does:** Stops a question before the friend answers and never leaves the friend with a link that still opens.
- **Rules and edge cases:**
  - 1. A cancelled question stops opening for the friend at once, on the rule in MKT-25000.
  - 2. The app never keeps a cancelled question on the item's own page, on the rule in MKT-25004.
  - 3. A reader who cancels after the friend answered keeps the answer, on the rule in MKT-25001.
  - 4. The app never tells the friend that the question was cancelled.
  - 5. A reader who cancels and asks again gets a new question, on the rule in MKT-25000.
  - 6. The app never counts a cancelled question as an answer the reader ignored, on the rule in MKT-25001.
  - 7. A cancelled question leaves the reader's own record with no open asks, on the rule in MKT-25000.
- **Data:** the reader's own question.
- **API and events:** none.
- **UI:** the listing; states: cancelled.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25000.
- **Acceptance:**
  - [ ] Stops opening.
  - [ ] Gone from the page.
  - [ ] Answer kept.
  - [ ] No notice.
  - [ ] No open asks.
- **Test plan:** unit (cancel path), manual script (cancel a question and open its link).
- **Sources:** our design.
- **Baseline:** no rule covers an ask the reader cancels at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25004 What an ask never changes

- **Parent / sub-features:** child of MKT-25000, children MKT-25004.1 (the limits), MKT-25004.2 (the reader), MKT-25004.3 (limits)
- **What it does:** Keeps an ask a question between two people, and never a change to the item, its price, or the reader's own record of what they bought.
- **Rules and edge cases:**
  - 1. An ask never changes an item's own price or version, on the rule in MKT-11000.
  - 2. An ask never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 3. An ask never changes the reader's own purchase or collection, on the rule in MKT-9300.
  - 4. An ask never changes what another reader sees on the listing, on the rule in MKT-25001.
  - 5. An ask never changes the publisher's own record, on the rule in MKT-9000.
  - 6. An ask never changes what a search finds, on the rule in MKT-19900.
  - 7. An ask never changes a licence line, on the rule in MKT-9100.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any ask.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25000.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Reviews untouched.
  - [ ] Purchase kept.
  - [ ] Others unaffected.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the question), manual script (ask a friend and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what an ask never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
