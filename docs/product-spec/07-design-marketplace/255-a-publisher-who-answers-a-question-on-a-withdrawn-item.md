# 07.255 Design marketplace: a publisher who answers a question on an item they withdrew

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a publisher withdraws is MKT-24500, a support channel that names its owner is MKT-2100, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25500 A publisher who answers a question on a withdrawn item

- **Parent / sub-features:** child of MKT-24500, children MKT-25500.1 (the answer), MKT-25500.2 (the publisher), MKT-25500.3 (limits)
- **What it does:** Lets a publisher answer a reader's question about an item they took down, and never puts the item back to answer it.
- **Rules and edge cases:**
  - 1. A publisher answers a question on a withdrawn item, on the rule in MKT-24500.
  - 2. The app never puts a withdrawn item back so it can be answered, on the rule in MKT-25504.
  - 3. A publisher who answers sees the question's own words beside their own, on the rule in MKT-2100.
  - 4. The app never shows a withdrawn item in a search because it was answered, on the rule in MKT-19900.
  - 5. A publisher who answers a question on an item they withdrew keeps the item withdrawn, on the rule in MKT-25503.
  - 6. The app never counts the answer as a new listing, on the rule in MKT-24500.
  - 7. A publisher who answers twice on one question has both answers, on the rule in MKT-25500.
- **Data:** the withdrawn item's own record and the answer.
- **API and events:** none.
- **UI:** the listing; states: answered while withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24500.
- **Acceptance:**
  - [ ] Answer accepted.
  - [ ] Item stays down.
  - [ ] Question shown.
  - [ ] Not in search.
  - [ ] Both answers kept.
- **Test plan:** unit (answer path), manual script (answer a question on a withdrawn item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a withdrawn item's own record at commit 37105ab and no rule covers answering on it.
- **Arabic and RTL:** The answer follows the page's own direction.

### MKT-25501 A reader who asks about a withdrawn item

- **Parent / sub-features:** child of MKT-25500, children MKT-25501.1 (the ask), MKT-25501.2 (the reader), MKT-25501.3 (limits)
- **What it does:** Lets a reader who already bought a withdrawn item ask its publisher a question, and never leaves them with no way to reach anyone.
- **Rules and edge cases:**
  - 1. A reader who bought a withdrawn item still reaches its support channel, on the rule in MKT-2100.
  - 2. The app never closes a bought item's own support because the item went, on the rule in MKT-25504.
  - 3. A reader who asks sees their own question on the item's own record, on the rule in MKT-25500.
  - 4. The app never shows a reader who did not buy a way to ask about a withdrawn item, on the rule in MKT-24500.
  - 5. A reader who asks and gets an answer keeps it after the item stays down, on the rule in MKT-25502.
  - 6. The app never tells the reader the item is coming back.
  - 7. A reader who asks about a withdrawn item keeps the item working, on the rule in MKT-9300.
- **Data:** the withdrawn item's own record and the reader's own ask.
- **API and events:** none.
- **UI:** the listing; states: asking about a withdrawn item.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-25500.
- **Acceptance:**
  - [ ] Support reachable.
  - [ ] Question recorded.
  - [ ] Others cannot ask.
  - [ ] Answer kept.
  - [ ] Item works.
- **Test plan:** unit (ask path), manual script (ask about a withdrawn item as a buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who asks about a withdrawn item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25502 An answer a reader sees on a withdrawn item

- **Parent / sub-features:** child of MKT-25500, children MKT-25502.1 (the view), MKT-25502.2 (the reader), MKT-25502.3 (limits)
- **What it does:** Shows the answer to the reader who asked and never to anyone browsing the marketplace.
- **Rules and edge cases:**
  - 1. An answer on a withdrawn item shows to the reader who asked, on the rule in MKT-25500.
  - 2. The app never shows that answer to a reader who did not ask, on the rule in MKT-25504.
  - 3. A reader who reads the answer sees the item's own withdrawn line beside it, on the rule in MKT-24500.
  - 4. The app never keeps the answer off the reader's own record, on the rule in MKT-9300.
  - 5. A reader who reads an answer on a phone keeps the item's own place there, on the rule in MKT-25502.
  - 6. The app never sends the answer to another reader who bought the item, on the rule in MKT-25501.
  - 7. A reader who reads an answer after the item came back sees it on the listing, on the rule in MKT-25503.
- **Data:** the withdrawn item's own record and the answer.
- **API and events:** none.
- **UI:** the listing; states: answer read.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-25500.
- **Acceptance:**
  - [ ] Shown to the asker.
  - [ ] Hidden from others.
  - [ ] Withdrawn line shown.
  - [ ] On the reader's record.
  - [ ] Visible after return.
- **Test plan:** unit (view path), manual script (read an answer on a withdrawn item).
- **Sources:** our design.
- **Baseline:** no rule covers an answer a reader sees on a withdrawn item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25503 A withdrawn item the publisher brings back

- **Parent / sub-features:** child of MKT-25500, children MKT-25503.1 (the return), MKT-25503.2 (the publisher), MKT-25503.3 (limits)
- **What it does:** Brings a withdrawn item back with its own past answers and never with the answers as new ones.
- **Rules and edge cases:**
  - 1. A returned item shows the answers it had while it was down, on the rule in MKT-25500.
  - 2. The app never shows a past answer as a new one, on the rule in MKT-25504.
  - 3. A publisher who brings an item back sees its own past answers where they were, on the rule in MKT-24500.
  - 4. The app never changes an item's own price or version through a return, on the rule in MKT-11000.
  - 5. A reader who bought the item before it went finds it listed again, on the rule in MKT-9300.
  - 6. The app never counts a return as a new listing in a search, on the rule in MKT-19900.
  - 7. A publisher who brings an item back and withdraws it again keeps the same answers, on the rule in MKT-25503.
- **Data:** the withdrawn item's own record and its answers.
- **API and events:** none.
- **UI:** the listing; states: brought back.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-25500.
- **Acceptance:**
  - [ ] Answers kept.
  - [ ] None called new.
  - [ ] Price and version kept.
  - [ ] Buyers see it.
  - [ ] Not a new listing.
- **Test plan:** unit (return path), manual script (withdraw and bring back an item with answers).
- **Sources:** our design.
- **Baseline:** no rule covers a withdrawn item the publisher brings back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25504 What an answer on a withdrawn item never changes

- **Parent / sub-features:** child of MKT-25500, children MKT-25504.1 (the limits), MKT-25504.2 (the publisher), MKT-25504.3 (limits)
- **What it does:** Keeps an answer a publisher's own words, and never a change to the item's own state, a reader's own purchase, or the marketplace's own record.
- **Rules and edge cases:**
  - 1. An answer never changes the item's own withdrawn state, on the rule in MKT-24500.
  - 2. An answer never changes a reader's own purchase or its licence, on the rule in MKT-9300.
  - 3. An answer never changes the item's own price or version, on the rule in MKT-11000.
  - 4. An answer never changes what a search finds, on the rule in MKT-19900.
  - 5. An answer never changes another reader's own question, on the rule in MKT-25501.
  - 6. An answer never changes the publisher's own mark, on the rule in MKT-24100.
  - 7. An answer never changes an item's own reviews or rating, on the rule in MKT-17600.
- **Data:** the publisher's own answer.
- **API and events:** none.
- **UI:** the listing; states: any answer.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-25500.
- **Acceptance:**
  - [ ] State untouched.
  - [ ] Purchase kept.
  - [ ] Price untouched.
  - [ ] Search unchanged.
  - [ ] Mark untouched.
- **Test plan:** unit (answer has no other effect), manual script (answer on a withdrawn item and read it).
- **Sources:** our design.
- **Baseline:** no rule covers what an answer on a withdrawn item never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
