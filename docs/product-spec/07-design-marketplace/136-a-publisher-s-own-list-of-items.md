# 07.136 Design marketplace: a publisher's own list of items

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts` and stored through `packages/db/src/repos/online.ts`. Withdrawal is MKT-9900 and an item's page is MKT-9100.

### MKT-13600 The screen that lists a publisher's own items

- **Parent / sub-features:** child of MKT-9000, children MKT-13600.1 (the list), MKT-13600.2 (a row), MKT-13600.3 (limits)
- **What it does:** Shows a publisher the items they listed, one row each, so they can find one to change or take down.
- **Rules and edge cases:**
  - 1. A publisher's own list shows every item they listed, including one they withdrew, on the rule in MKT-9900.
  - 2. Each row shows the item's name, the day it was listed and whether it is listed now.
  - 3. The app never shows another publisher's item in that list.
  - 4. The list is ordered by the day an item was listed, newest first, and the app never reorders it by installs.
  - 5. A publisher with no items sees one plain sentence and the app never shows an empty table.
  - 6. The app never shows a count of other people's installs in a row.
  - 7. The app never shows a line about the list being long.
- **Data:** items.publisher_id, items.name, items.listed_at, items.status read for the rows.
- **API and events:** GET `/api/marketplace/mine` returns the publisher's own items.
- **UI:** the publisher's screen; states: items listed, nothing listed, one withdrawn.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for publishers (path unknown at 37105ab).
- **Dependencies:** MKT-9000, MKT-9100, MKT-9900.
- **Acceptance:**
  - [ ] Every own item shown.
  - [ ] Withdrawn item shown.
  - [ ] Name, day and state per row.
  - [ ] Newest first.
  - [ ] One sentence when empty.
- **Test plan:** unit (own items only), handler test (a publisher with two items), manual script (withdraw one item and look again).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a publisher at commit 37105ab and no screen lists a publisher's own items.
- **Arabic and RTL:** Names follow the page's direction, and the listed day uses the page's own calendar and numerals under the numbers research file.

### MKT-13601 A row a publisher opens

- **Parent / sub-features:** child of MKT-13600, children MKT-13601.1 (the open), MKT-13601.2 (the return), MKT-13601.3 (limits)
- **What it does:** Opens one of the publisher's own items for changing, and brings them back to the list when they are done.
- **Rules and edge cases:**
  - 1. A row a publisher opens shows the item's own screen and the app never opens the item as a reader sees it.
  - 2. The app keeps the list where the publisher left it and brings them back to the same row.
  - 3. The app never opens another publisher's item from a row and never opens one by a guessed address.
  - 4. A row for a withdrawn item opens and shows what the item holds and the app never offers to list it again.
  - 5. The app never shows a line about an item being withdrawn when the row opens.
  - 6. A row opened while the app is offline shows what the app holds and the app never blocks the screen.
  - 7. The app never counts opens of a row.
- **Data:** none.
- **API and events:** GET `/api/marketplace/items/:id` with the publisher's own check.
- **UI:** the publisher's screen; states: row open, offline, withdrawn item.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for publishers (path unknown).
- **Dependencies:** MKT-13600, MKT-9900.
- **Acceptance:**
  - [ ] Publisher's own screen opens.
  - [ ] List place kept on return.
  - [ ] No other publisher's item.
  - [ ] Withdrawn item opens read only.
  - [ ] Works offline.
- **Test plan:** handler test (open another publisher's item is refused), manual script (open a row, come back).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher screen exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13602 A publisher's list when an item is being checked

- **Parent / sub-features:** child of MKT-13600, children MKT-13602.1 (the state), MKT-13602.2 (the words), MKT-13602.3 (limits)
- **What it does:** Tells a publisher plainly that an item is still being checked, without promising a time it will be listed.
- **Rules and edge cases:**
  - 1. A row for an item being checked shows one word for that state and the app never shows a countdown or a date.
  - 2. The app never lets a publisher change an item while it is being checked and the app never loses what they typed.
  - 3. The app never tells a publisher why an item is still being checked.
  - 4. The app never shows another publisher's waiting time as a comparison.
  - 5. A row whose item passed the check shows it as listed the next time the publisher opens the list.
  - 6. The app never sends the publisher a message about the check, on the rule in MKT-13700.
  - 7. The app never shows a line about the check beyond the one word.
- **Data:** items.status `checking`, `listed`, `withdrawn`; migration 040.
- **API and events:** GET `/api/marketplace/mine` returns the state per row.
- **UI:** the publisher's screen; states: checking, listed, withdrawn.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13600, MKT-13603.
- **Acceptance:**
  - [ ] One word for the state.
  - [ ] No countdown.
  - [ ] Edits kept during the check.
  - [ ] Listed after the check.
  - [ ] No message sent.
- **Test plan:** unit (state per row), copy review, manual script (list an item, open the list again).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a status at commit 37105ab and no publisher list shows it.
- **Arabic and RTL:** The word is translated and the row keeps its shape in both directions.

### MKT-13603 A publisher who has listed many items

- **Parent / sub-features:** child of MKT-13600, children MKT-13603.1 (the list), MKT-13603.2 (a find), MKT-13603.3 (limits)
- **What it does:** Keeps a long list of a publisher's items usable without a search box of its own or a second page of results.
- **Rules and edge cases:**
  - 1. A long list of a publisher's items loads in the same screen and the app never splits it across pages.
  - 2. The app shows the list in the order set in MKT-13600 and the app never groups it by state.
  - 3. A publisher finds an item by the app's own find in the browser and the app never adds a second search box.
  - 4. The app never shortens a name to fit a row and never hides a row to keep the list short.
  - 5. A list of more than the app's own limit of two hundred items, proposal, stops at the limit and says in one line that it stopped.
  - 6. The app never counts a publisher's items in anything the user sees outside the list.
  - 7. The app never shows a line about a long list beyond the limit line.
- **Data:** none.
- **API and events:** GET `/api/marketplace/mine` caps at the limit and returns a flag.
- **UI:** the publisher's screen; states: short list, long list, at the limit.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13600.
- **Acceptance:**
  - [ ] One screen, no pages.
  - [ ] Order kept.
  - [ ] No second search box.
  - [ ] Names not shortened.
  - [ ] One line at the limit.
- **Test plan:** unit (limit flag), manual script (a publisher with many items), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher screen exists at commit 37105ab.
- **Arabic and RTL:** The limit line is translated and its number uses Arabic numerals under the numbers research file.

### MKT-13604 What a publisher's own list never shows

- **Parent / sub-features:** child of MKT-13600, children MKT-13604.1 (no readers), MKT-13604.2 (no money), MKT-13604.3 (limits)
- **What it does:** Keeps the publisher's list about the publisher's own items and nothing about the people who use them.
- **Rules and edge cases:**
  - 1. The app never shows a publisher who installed an item and never shows a list of people.
  - 2. The app never shows a publisher how much time other people spent with an item.
  - 3. The app never shows a price, a payout or a balance.
  - 4. The app never shows a publisher a message from a reader in the list.
  - 5. The app never shows a publisher another publisher's item count.
  - 6. The app never reports a publisher's list to anyone.
  - 7. The help states in one sentence that the list shows the publisher's own items only.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13600.
- **Acceptance:**
  - [ ] No reader list.
  - [ ] No time spent shown.
  - [ ] No price or balance.
  - [ ] No reader messages.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no route returns readers for a publisher, manual script (open the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher screen exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
