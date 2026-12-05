# 07.132 Design marketplace: how many people installed an item

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Items and their counts are shaped in `packages/core/src/online/index.ts` and stored through `packages/db/src/repos/online.ts`. Installing an item is MKT-9300 and the item page is MKT-9100.

### MKT-13200 An item's install count shown on its page

- **Parent / sub-features:** child of MKT-9100, children MKT-13200.1 (the number), MKT-13200.2 (the words), MKT-13200.3 (limits)
- **What it does:** Shows a rough number of installs so a user can see whether other people use a design, without the number becoming a ranking.
- **Rules and edge cases:**
  - 1. An item's page shows its install count and the app never shows the count of a user's own installs beside it.
  - 2. A count under ten shows as one word and the app never shows a number that could identify a single person.
  - 3. The number is the app's own count of installs and the app never shows a publisher's own claim.
  - 4. The app never shows the count on a page it has not loaded and never shows a zero in its place.
  - 5. The app never shows a count for an item that is not listed, on the rule in MKT-13000.
  - 6. The app never changes the count while the user is reading the page.
  - 7. The app never shows a line about how the count is made.
- **Data:** items.install_count (integer, proposal), migration 040, counted per install on the rule in MKT-13201.
- **API and events:** GET `/api/marketplace/items/:id` returns the count; emits nothing.
- **UI:** the item page; states: count shown, count under ten, item not listed.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for the item (path unknown at 37105ab).
- **Dependencies:** MKT-9100, MKT-9300, MKT-13000.
- **Acceptance:**
  - [ ] Count shown on the page.
  - [ ] Small counts shown as a word.
  - [ ] App's own count only.
  - [ ] No zero for a missing count.
  - [ ] Count steady while reading.
- **Test plan:** unit (count formatting at nine and ten), handler test (GET returns a count), manual script (install an item twice, read the count).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no install count at commit 37105ab.
- **Arabic and RTL:** The count shows Arabic numerals under the numbers research file, and the word for a small count is translated with its own plural form.

### MKT-13201 What counts as an install

- **Parent / sub-features:** child of MKT-13200, children MKT-13201.1 (the count), MKT-13201.2 (a repeat), MKT-13201.3 (limits)
- **What it does:** Sets plainly what adds one to an item's count, so two installs of one design do not read as two people.
- **Rules and edge cases:**
  - 1. An install adds one to the count and a second install by the same user adds nothing.
  - 2. The app counts an install when the item lands in a page and the app never counts a page view.
  - 3. A user who removes the item and installs it again adds nothing to the count.
  - 4. The app never takes one off the count when a user removes the item.
  - 5. The app never counts an install made while the user is offline until the item reaches the page and the app is back online.
  - 6. The app never counts the publisher's own install of their item.
  - 7. The app never shows a line about what the count means.
- **Data:** item_installs (item_id, user_id, first_installed_at) with one row per user and item, migration 040.
- **API and events:** POST `/api/pages/:id/items` writes the install row; emits `marketplace.item.installed`.
- **UI:** none; the count on the item page follows.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13200, MKT-9300.
- **Acceptance:**
  - [ ] One per user and item.
  - [ ] Page views not counted.
  - [ ] Reinstall adds nothing.
  - [ ] Removal does not subtract.
  - [ ] Publisher's own install not counted.
- **Test plan:** unit (install twice, count once), handler test (two installs by one user), manual script (remove and reinstall).
- **Sources:** our design.
- **Baseline:** `[ ]` no install record per user exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13202 A count that a publisher cannot change

- **Parent / sub-features:** child of MKT-13200, children MKT-13202.1 (the count), MKT-13202.2 (the publisher), MKT-13202.3 (limits)
- **What it does:** Keeps a publisher from raising an item's count by hand or buying a bigger one.
- **Rules and edge cases:**
  - 1. A publisher cannot set, raise or clear an item's install count and the app never offers a control for it.
  - 2. The app never takes a payment for a count, a boost or a place in the results.
  - 3. The app never lets a publisher see who installed the item.
  - 4. A publisher who asks for a change is told in one sentence that the count is the app's own.
  - 5. The app never shows a publisher a count that differs from the one users see.
  - 6. The app never resets a count when an item is renamed or its description changes.
  - 7. The app never shows a line about a count being fixed.
- **Data:** items.install_count written only by the install path.
- **API and events:** no route writes a count; PATCH on an item rejects `install_count`.
- **UI:** the publisher's item screen; states: count read only.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13200, MKT-13201.
- **Acceptance:**
  - [ ] No control for the count.
  - [ ] No paid boost.
  - [ ] No installer list.
  - [ ] Same count for publisher and users.
  - [ ] Rename keeps the count.
- **Test plan:** handler test (PATCH with a count is rejected), copy review, manual script (rename an item).
- **Sources:** our design.
- **Baseline:** `[ ]` no count and no paid promotion exist at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### MKT-13203 A count on the item in a page

- **Parent / sub-features:** child of MKT-13200, children MKT-13203.1 (the item), MKT-13203.2 (the words), MKT-13203.3 (limits)
- **What it does:** Keeps an installed item's count off the page, so a page never reads as a popularity list.
- **Rules and edge cases:**
  - 1. An installed item in a page shows no install count and the app never draws the number on the page.
  - 2. The app never shows a count in a page's export or print, on the rule in DSG-9500.
  - 3. The app never orders a page's items by their counts.
  - 4. The app never shows a count when a user opens the item from the page and returns.
  - 5. A count never changes how large an item draws in a page.
  - 6. The app never shows a line about an item's count inside a page.
  - 7. The app never keeps a count with a page's copy of the item.
- **Data:** page items carry the item id only, no count.
- **API and events:** none.
- **UI:** the page body; states: item installed, count absent.
- **Repo placement:** core marketplace module, web page canvas route (path unknown).
- **Dependencies:** MKT-13200, DSG-9500.
- **Acceptance:**
  - [ ] No count on the page.
  - [ ] No count in print or export.
  - [ ] Page order not by count.
  - [ ] Size unchanged.
  - [ ] No line about it.
- **Test plan:** unit (page item without a count), visual check of a page holding an item, manual script (print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no count exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13204 What an install count never does

- **Parent / sub-features:** child of MKT-13200, children MKT-13204.1 (no ranking), MKT-13204.2 (no report), MKT-13204.3 (limits)
- **What it does:** Keeps the count a hint on a page and not a ranking, a target or a record about people.
- **Rules and edge cases:**
  - 1. The app never ranks search results by install count, on the rule in MKT-9400.
  - 2. The app never shows a top list, a leaderboard or a badge for a count.
  - 3. The app never tells a user how their install compares with others.
  - 4. The app never reports a count to a service and never sends it to the model features.
  - 5. The app never shows a count of installs for a publisher's account as a whole.
  - 6. The app never keeps a count after an item is deleted.
  - 7. The help states in one sentence that the count is the app's own rough number.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13200, MKT-9400.
- **Acceptance:**
  - [ ] No ranking by count.
  - [ ] No top list.
  - [ ] No comparison for the user.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check search never reads the count, manual script (delete an item).
- **Sources:** our design.
- **Baseline:** `[ ]` no count exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
