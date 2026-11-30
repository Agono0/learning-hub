# 07.149 Design marketplace: an item whose category changed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The categories a publisher picks are MKT-9700 and a saved item is MKT-9500. An item in more than one category is MKT-14100.

### MKT-14900 An item whose category changed after the user saved it

- **Parent / sub-features:** child of MKT-9700, children MKT-14900.1 (the saved item), MKT-14900.2 (the page), MKT-14900.3 (limits)
- **What it does:** Keeps a saved item where it is when its publisher moves it to another category.
- **Rules and edge cases:**
  - 1. An item whose category changed stays saved and the app never removes it from the saved list.
  - 2. The app never moves the saved item to the new category's place in the list and keeps the order the list had.
  - 3. The app shows the item's new category on its own page and the app never shows the old one.
  - 4. The app never shows a line about a category change.
  - 5. The app never asks the user to confirm the change.
  - 6. The app never changes the item's install on a page because its category changed.
  - 7. The app never counts a category change.
- **Data:** items.category_id read at the item's page.
- **API and events:** none.
- **UI:** the saved list and the item's page; states: saved item, new category shown.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9700, MKT-9500, MKT-14100.
- **Acceptance:**
  - [ ] Item stays saved.
  - [ ] List order kept.
  - [ ] New category shown.
  - [ ] No confirmation asked.
  - [ ] Installs untouched.
- **Test plan:** unit (category change), manual script (save an item, change its category, open the saved list).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries one category at commit 37105ab and no rule covers a change to it.
- **Arabic and RTL:** Category names follow the page's direction and the app never reorders the saved list for a new name.

### MKT-14901 An item whose category was removed

- **Parent / sub-features:** child of MKT-14900, children MKT-14901.1 (the item), MKT-14901.2 (the words), MKT-14901.3 (limits)
- **What it does:** Keeps an item listed when the category it was in goes away.
- **Rules and edge cases:**
  - 1. An item whose category was removed stays listed and the app never takes it out of the marketplace, on the rule in MKT-14102.
  - 2. The app never puts the item in a category the publisher did not pick.
  - 3. The app shows the item in search results and on the front page as usual, on the rule in MKT-9400.
  - 4. The app never shows a line to the reader about a removed category.
  - 5. The app never asks the publisher to pick a new category in a message.
  - 6. The app keeps the item's installs and its saved rows.
  - 7. The app never shows a line about an item with no category, on the rule in MKT-11500.
- **Data:** items.category_id null after a removal.
- **API and events:** none.
- **UI:** the item's page; states: no category, category set.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14900, MKT-14102, MKT-11500.
- **Acceptance:**
  - [ ] Item still listed.
  - [ ] No category picked.
  - [ ] Still in search.
  - [ ] Installs and saves kept.
  - [ ] No line shown.
- **Test plan:** unit (category removal), manual script (remove a category with one item in it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removed category at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14902 An item whose category changed while the user was browsing it

- **Parent / sub-features:** child of MKT-14900, children MKT-14902.1 (the list), MKT-14902.2 (the return), MKT-14902.3 (limits)
- **What it does:** Keeps a reader's place right when an item leaves the category they are browsing.
- **Rules and edge cases:**
  - 1. An item whose category changed while a reader browsed leaves that category's list and the app never shows it there again.
  - 2. The app never moves the reader's place in the list when an item leaves and keeps them at the row they were on.
  - 3. A reader who opens the item sees its new category and the app never shows the old one.
  - 4. The app never shows a line about the item moving.
  - 5. The app never reorders the remaining rows to fill the gap.
  - 6. A reader who goes back from the item returns to the category list, on the rule in MKT-13900.
  - 7. The app never adds the item to the new category's list in the reader's other window on its own.
- **Data:** none.
- **API and events:** none.
- **UI:** the category page; states: item gone, reader place kept.
- **Repo placement:** core marketplace module, web page for categories (path unknown).
- **Dependencies:** MKT-14900, MKT-13900.
- **Acceptance:**
  - [ ] Item leaves the list.
  - [ ] Reader place kept.
  - [ ] New category on the item's page.
  - [ ] No gap filled.
  - [ ] Back returns to the list.
- **Test plan:** UI (browse a category while an item moves), manual script (move an item in another window).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a category change during browsing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14903 A category change on two devices

- **Parent / sub-features:** child of MKT-14900, children MKT-14903.1 (the change), MKT-14903.2 (the words), MKT-14903.3 (limits)
- **What it does:** Keeps one category change whole when a publisher edits on two devices.
- **Rules and edge cases:**
  - 1. A category change made on one device shows on the other and the app never keeps the old category there.
  - 2. A change made while offline is sent when the device is back online.
  - 3. Two changes on two devices leave the last write and the app never keeps both categories, on the rule in MKT-14100.
  - 4. The app never shows a conflict screen to the publisher.
  - 5. The app never loses a change when a device is replaced.
  - 6. The app never shows a line about another device.
  - 7. The app never counts a change twice when two devices send the same one.
- **Data:** items.category_id with items.updated_at for the last write.
- **API and events:** PATCH `/api/marketplace/items/:id`; the last write wins.
- **UI:** the publisher's item screen; states: changed, waiting to send.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14900, MKT-14100.
- **Acceptance:**
  - [ ] Same category on both devices.
  - [ ] Offline change sent later.
  - [ ] Last write wins.
  - [ ] No conflict screen.
  - [ ] No line about devices.
- **Test plan:** unit (last write wins), manual script (change a category on two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a category change across devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14904 What a category change never does

- **Parent / sub-features:** child of MKT-14900, children MKT-14904.1 (no reach), MKT-14904.2 (no report), MKT-14904.3 (limits)
- **What it does:** Keeps a category change from reaching a user's page, a saved list or another publisher.
- **Rules and edge cases:**
  - 1. A category change never changes an installed item on a page.
  - 2. The app never removes a saved item because its category changed, on the rule in MKT-14900.
  - 3. The app never moves an item into another publisher's category.
  - 4. The app never reports a category change and never counts changes.
  - 5. The app never tells a reader that an item moved.
  - 6. The app never changes an item's place in a search because its category changed, on the rule in MKT-9400.
  - 7. The help states in one sentence that a category change only changes where an item is found.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14900, MKT-9400.
- **Acceptance:**
  - [ ] Installs untouched.
  - [ ] Saves untouched.
  - [ ] Nothing reported.
  - [ ] Search place unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (change a category, open a page holding the item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a category change at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
