# 07.247 Design marketplace: a publisher a reader blocks

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a reader hides from their own results is MKT-23300, reporting a listing is MKT-11200, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24700 A publisher a reader blocks

- **Parent / sub-features:** child of MKT-23300, children MKT-24700.1 (the block), MKT-24700.2 (the reader), MKT-24700.3 (limits)
- **What it does:** Lets a reader keep one publisher out of their own results, and never touches that publisher's items for anyone else.
- **Rules and edge cases:**
  - 1. A blocked publisher's items stay out of the reader's own search results, on the rule in MKT-19900.
  - 2. The app never hides a blocked publisher's items from another reader, on the rule in MKT-24704.
  - 3. A reader who blocks a publisher sees the publisher's own name gone from their results at once, on the rule in MKT-23300.
  - 4. The app never tells the publisher that a reader blocked them, on the rule in MKT-24703.
  - 5. A reader who blocks a publisher keeps the items they already installed, on the rule in MKT-9300.
  - 6. The app never counts a block as a report against the publisher, on the rule in MKT-11200.
  - 7. A reader who blocks one publisher keeps every other publisher's items, on the rule in MKT-24701.
- **Data:** the reader's own block.
- **API and events:** none.
- **UI:** the listing; states: blocked.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Items out of results.
  - [ ] Others unaffected.
  - [ ] Gone at once.
  - [ ] Publisher not told.
  - [ ] Installs kept.
- **Test plan:** unit (block stored), manual script (block a publisher and search).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a reader's own record at commit 37105ab and no rule covers blocking a publisher.
- **Arabic and RTL:** Direction independent.

### MKT-24701 A blocked publisher's item a reader opens by link

- **Parent / sub-features:** child of MKT-24700, children MKT-24701.1 (the link), MKT-24701.2 (the reader), MKT-24701.3 (limits)
- **What it does:** Opens a blocked publisher's item when a reader follows a link they were given, and never lets the block decide for them.
- **Rules and edge cases:**
  - 1. A reader who opens a blocked publisher's item by link sees the item, on the rule in MKT-24700.
  - 2. The app never hides an item a reader asked for by its own link, on the rule in MKT-24704.
  - 3. A reader who opens such an item sees a plain line that they blocked the publisher, on the rule in MKT-24700.
  - 4. The app never installs such an item without the reader's own action, on the rule in MKT-5700.
  - 5. A reader who installs from a link keeps their block for their own results, on the rule in MKT-24700.
  - 6. The app never tells the publisher which reader followed the link, on the rule in MKT-24703.
  - 7. A reader who lifts the block sees the publisher's items in their results again, on the rule in MKT-24702.
- **Data:** the reader's own block.
- **API and events:** none.
- **UI:** the listing; states: blocked, opened by link.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-24700.
- **Acceptance:**
  - [ ] Link opens.
  - [ ] Line shown.
  - [ ] No install without action.
  - [ ] Block kept.
  - [ ] Lift restores results.
- **Test plan:** unit (link path), manual script (open a blocked publisher's link).
- **Sources:** our design.
- **Baseline:** no rule covers a blocked publisher's item opened by link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24702 A block the reader lifts

- **Parent / sub-features:** child of MKT-24700, children MKT-24702.1 (the lift), MKT-24702.2 (the reader), MKT-24702.3 (limits)
- **What it does:** Puts a publisher's items back in a reader's own results and never brings back a block the reader set on another publisher.
- **Rules and edge cases:**
  - 1. Lifting a block shows the publisher's items in the reader's own results again, on the rule in MKT-24700.
  - 2. The app never lifts another publisher's block at the same time, on the rule in MKT-24700.
  - 3. A reader who lifts a block finds the items in the order a search would give, on the rule in MKT-19900.
  - 4. The app never counts a lift as a follow of the publisher, on the rule in MKT-16700.
  - 5. A reader who lifts a block and blocks the publisher again gets the same block back, on the rule in MKT-24700.
  - 6. The app never tells the publisher that a block was lifted, on the rule in MKT-24703.
  - 7. A reader who lifts a block keeps every item they installed while it was set, on the rule in MKT-9300.
- **Data:** the reader's own block.
- **API and events:** none.
- **UI:** the listing; states: lifted.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-24700.
- **Acceptance:**
  - [ ] Items back.
  - [ ] Other blocks kept.
  - [ ] Order as search gives.
  - [ ] Not a follow.
  - [ ] Re-block works.
- **Test plan:** unit (lift path), manual script (lift a block and search).
- **Sources:** our design.
- **Baseline:** no rule covers a block the reader lifts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24703 A blocked publisher the reader bought from

- **Parent / sub-features:** child of MKT-24700, children MKT-24703.1 (the purchase), MKT-24703.2 (the reader), MKT-24703.3 (limits)
- **What it does:** Keeps a reader's own purchase working after they block the publisher, and never leaves them without the support they were promised.
- **Rules and edge cases:**
  - 1. A blocked publisher's item the reader bought keeps working, on the rule in MKT-9300.
  - 2. The app never takes a bought item away because its publisher is blocked, on the rule in MKT-24700.
  - 3. A reader who needs help with a bought item still reaches its own support channel, on the rule in MKT-2100.
  - 4. The app never lets a block stop a receipt or a licence line, on the rule in MKT-9100.
  - 5. A reader who blocks a publisher after buying sees the item in their own list, on the rule in MKT-14400.
  - 6. The app never shows the blocked publisher's other items beside it, on the rule in MKT-24700.
  - 7. A reader who lifts the block sees the publisher's own page as before, on the rule in MKT-24702.
- **Data:** the reader's own block and purchase.
- **API and events:** none.
- **UI:** the listing; states: blocked after buying.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-24700.
- **Acceptance:**
  - [ ] Item works.
  - [ ] Support reachable.
  - [ ] Licence kept.
  - [ ] Item listed.
  - [ ] No other items shown.
- **Test plan:** unit (purchase after block), manual script (block a publisher of a bought item).
- **Sources:** our design.
- **Baseline:** no rule covers a blocked publisher the reader bought from at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24704 What a block never changes

- **Parent / sub-features:** child of MKT-24700, children MKT-24704.1 (the limits), MKT-24704.2 (the reader), MKT-24704.3 (limits)
- **What it does:** Keeps a block a choice about one reader's own results, and never a change to the publisher, their items, or anyone else's view.
- **Rules and edge cases:**
  - 1. A block never changes a publisher's own record or their mark, on the rule in MKT-24100.
  - 2. A block never changes an item's own price or version, on the rule in MKT-11000.
  - 3. A block never changes what another reader sees, on the rule in MKT-24700.
  - 4. A block never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. A block never changes a publisher's own answers to readers, on the rule in MKT-2100.
  - 6. A block never changes a reader's own purchase or collection, on the rule in MKT-9300.
  - 7. A block never changes what the marketplace's own staff can see, on the rule in MKT-11200.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any block.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-24700.
- **Acceptance:**
  - [ ] Publisher untouched.
  - [ ] Item untouched.
  - [ ] Others unaffected.
  - [ ] Count unchanged.
  - [ ] Purchase kept.
- **Test plan:** unit (no stored change beyond the block), manual script (block a publisher and search as two readers).
- **Sources:** our design.
- **Baseline:** no rule covers what a block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
