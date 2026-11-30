# 07.141 Design marketplace: an item in more than one category

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The categories a publisher picks are MKT-9700 and the order in a category is MKT-5400. Items are stored through `packages/db/src/repos/online.ts`.

### MKT-14100 An item a publisher puts in two categories

- **Parent / sub-features:** child of MKT-9700, children MKT-14100.1 (the pick), MKT-14100.2 (the item), MKT-14100.3 (limits)
- **What it does:** Lets a publisher pick a second category so a design that fits two places can be found in both.
- **Rules and edge cases:**
  - 1. A publisher puts an item in a second category and the app never asks them to choose one instead.
  - 2. The app keeps both categories with the item and the app never keeps only the last one picked.
  - 3. The app never puts an item in more than the app's own three categories, proposal.
  - 4. The app never picks a second category for the publisher.
  - 5. The app shows the item in both categories and the app never shows it twice in one category.
  - 6. The app never renames a category because an item fits it.
  - 7. The app never shows a line after a second category is picked.
- **Data:** item_categories (item_id, category_id), migration 040.
- **API and events:** PATCH `/api/marketplace/items/:id` with `categories`; emits `marketplace.item.updated`.
- **UI:** the publisher's item screen; states: one category, two categories, at the limit.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9700, MKT-5400.
- **Acceptance:**
  - [ ] Second category kept.
  - [ ] Both shown.
  - [ ] Limit respected.
  - [ ] No category picked for the publisher.
  - [ ] No line shown.
- **Test plan:** unit (two categories round trip), handler test (PATCH past the limit), manual script (list an item in two categories).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries one category at commit 37105ab and no second category is stored.
- **Arabic and RTL:** Category names follow the page's direction and a Latin name keeps its own direction inside an Arabic list.

### MKT-14101 A category a user browses

- **Parent / sub-features:** child of MKT-14100, children MKT-14101.1 (the list), MKT-14101.2 (the order), MKT-14101.3 (limits)
- **What it does:** Shows an item once in each category it belongs to, in the order that category uses.
- **Rules and edge cases:**
  - 1. A category a user browses shows every item in it once and the app never shows one item twice.
  - 2. The order follows the rule in MKT-5400 and the app never changes it because an item is in two categories.
  - 3. The app never marks an item as being in more than one category.
  - 4. A user who opens an item from one category and goes back returns to that category and the app never sends them to the other, on the rule in MKT-13900.
  - 5. The app never shows the other category's name on the item's page.
  - 6. The app never counts an item twice in a total across categories.
  - 7. The app never shows a line about an item being in two places.
- **Data:** item_categories read for the list.
- **API and events:** GET `/api/marketplace/categories/:id` returns the items once each.
- **UI:** the category page; states: one item, item in two categories.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14100, MKT-5400, MKT-13900.
- **Acceptance:**
  - [ ] Each item once.
  - [ ] Order per the category rule.
  - [ ] No mark for two categories.
  - [ ] Back returns to the category.
  - [ ] No double count.
- **Test plan:** unit (list with no duplicates), UI (open from a category and go back), manual script (browse both categories).
- **Sources:** our design.
- **Baseline:** `[ ]` no second category exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14102 An item whose second category is removed

- **Parent / sub-features:** child of MKT-14100, children MKT-14102.1 (the removal), MKT-14102.2 (the item), MKT-14102.3 (limits)
- **What it does:** Keeps an item listed when a category it was in goes away, without dropping it from the marketplace.
- **Rules and edge cases:**
  - 1. An item whose second category is removed stays in its first category and the app never takes it out of the marketplace.
  - 2. The app never moves the item to a category it was not in.
  - 3. The app never shows a line to the publisher about the removed category.
  - 4. An item that was only in the removed category stays listed and shows in no category until the publisher picks one.
  - 5. The app never picks a category for that item.
  - 6. The app never drops the item's installs when a category goes away.
  - 7. The app never shows a line about an item with no category, on the rule in MKT-11500.
- **Data:** item_categories rows removed with the category.
- **API and events:** none; the category removal path removes the rows.
- **UI:** the publisher's item screen; states: first category kept, no category.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14100, MKT-11500.
- **Acceptance:**
  - [ ] Item stays listed.
  - [ ] No category moved.
  - [ ] Installs kept.
  - [ ] No line shown.
  - [ ] No category picked for the item.
- **Test plan:** unit (category removal), manual script (remove a category with two items in it).
- **Sources:** our design.
- **Baseline:** `[ ]` no second category exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14103 A category that holds the same item twice by mistake

- **Parent / sub-features:** child of MKT-14100, children MKT-14103.1 (the row), MKT-14103.2 (the words), MKT-14103.3 (limits)
- **What it does:** Keeps a category honest when the same item is written into it twice.
- **Rules and edge cases:**
  - 1. A category that holds the same item twice shows it once and the app never shows a repeated row.
  - 2. The app keeps one row for an item and a category and the app never writes a second.
  - 3. The app never drops the item when it removes a repeated row.
  - 4. The app never shows a line about a repeated row.
  - 5. A publisher who picks a category the item is already in sees nothing change.
  - 6. The app never counts a repeated row as a second item in a total.
  - 7. The app never reports a repeated row to anyone.
- **Data:** item_categories with a key on (item_id, category_id), migration 040.
- **API and events:** PATCH on an item with a category it already has changes nothing.
- **UI:** the category page; states: one row, repeat removed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14100, MKT-14101.
- **Acceptance:**
  - [ ] One row shown.
  - [ ] One row stored.
  - [ ] Item kept.
  - [ ] No line shown.
  - [ ] No double count.
- **Test plan:** unit (repeat insert), handler test (pick the same category twice), manual script (pick a category twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no second category exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14104 What a second category never does

- **Parent / sub-features:** child of MKT-14100, children MKT-14104.1 (no boost), MKT-14104.2 (no report), MKT-14104.3 (limits)
- **What it does:** Keeps a second category from being a way to climb the results or to reach more people than the design earns.
- **Rules and edge cases:**
  - 1. A second category never raises an item in a search and never changes its place in a category, on the rule in MKT-5400.
  - 2. The app never lets a publisher use a category that does not fit the design to reach more people, on the rule in MKT-9700.
  - 3. The app never charges for a second category.
  - 4. The app never reports an item's categories to a service beyond the listing itself.
  - 5. The app never counts how many categories an item is in for the user.
  - 6. The app never shows a badge for an item in many categories.
  - 7. The help states in one sentence that an item can sit in more than one category.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14100, MKT-5400, MKT-9700.
- **Acceptance:**
  - [ ] No boost.
  - [ ] No charge.
  - [ ] Nothing reported.
  - [ ] No badge.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the search order ignores category count, manual script (list an item in three categories).
- **Sources:** our design.
- **Baseline:** `[ ]` no second category exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
