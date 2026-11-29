# 07.159 Design marketplace: how many items a category holds

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A category with nothing in it is MKT-14700 and the block count on a listing is MKT-10200. Items are counted through `packages/db/src/repos/online.ts`.

### MKT-15900 How many items a category holds

- **Parent / sub-features:** child of MKT-14700, children MKT-15900.1 (the count), MKT-15900.2 (the list), MKT-15900.3 (limits)
- **What it does:** Shows a reader how many items a category holds, and keeps the number honest.
- **Rules and edge cases:**
  - 1. The count covers the items a reader can open in that category and the app never counts a withdrawn one, on the rule in MKT-9900.
  - 2. The app never shows a count for a category with nothing in it, on the rule in MKT-14700.
  - 3. The app updates the count when an item is published or withdrawn and the app never leaves a stale number.
  - 4. The app shows the number in the app's own number setting and never in another script, on the rule in MKT-15700.
  - 5. The app never shows the count beside an item's own name, on the rule in MKT-10200.
  - 6. The app never shows a count of items a reader has hidden, on the rule in MKT-15802.
  - 7. The app never rounds the count and never shows it as a rough figure.
- **Data:** none stored; the count is computed from items.
- **API and events:** GET `/api/marketplace/categories` returns a count per category.
- **UI:** the category list; states: count shown, no count.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14700, MKT-9900, MKT-10200.
- **Acceptance:**
  - [ ] Count matches openable items.
  - [ ] No count for an empty category.
  - [ ] Updated on publish and withdraw.
  - [ ] Own number setting.
  - [ ] No rounding.
- **Test plan:** unit (count per category), manual script (withdraw an item and read the category's count).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds categories and items at commit 37105ab and no rule covers counting items per category.
- **Arabic and RTL:** The number reads left to right inside a right to left row and the app never mirrors its digits.

### MKT-15901 A count that changes while the reader looks at it

- **Parent / sub-features:** child of MKT-15900, children MKT-15901.1 (the change), MKT-15901.2 (the reader), MKT-15901.3 (limits)
- **What it does:** Keeps a reader's place when a category's count changes under them.
- **Rules and edge cases:**
  - 1. A count that changes while a reader looks at the list shows its new value on their next load and the app never animates the number.
  - 2. The app keeps the reader's place in the list and the app never reorders categories for a count change.
  - 3. The app never moves a category up because its count grew, on the rule in MKT-5400.
  - 4. The app never tells the reader that a count changed.
  - 5. The app never shows two numbers for one category.
  - 6. The app never counts a reader's own publish twice, on the rule in MKT-13201.
  - 7. The app never shows a line about a changing count.
- **Data:** none.
- **API and events:** the category read returns the current count.
- **UI:** the category list; states: count before, count after.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15900, MKT-5400, MKT-13201.
- **Acceptance:**
  - [ ] New count on next load.
  - [ ] Place kept.
  - [ ] Order unchanged.
  - [ ] One number.
  - [ ] No line shown.
- **Test plan:** unit (count change), manual script (publish an item in another tab).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a changing count at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15902 A count a reader compares between two categories

- **Parent / sub-features:** child of MKT-15900, children MKT-15902.1 (the two), MKT-15902.2 (the reader), MKT-15902.3 (limits)
- **What it does:** Keeps two categories' counts comparable without ranking the categories by size.
- **Rules and edge cases:**
  - 1. Two categories' counts are shown the same way and the app never shows one as a percentage of the other.
  - 2. The app never ranks categories by their counts, on the rule in MKT-5400.
  - 3. The app never shows a category as more important for holding more items.
  - 4. The app never compares a count with another reader's view of the same category, on the rule in MKT-15802.
  - 5. The app never shows a total across categories.
  - 6. The app never shows a line about a category's size.
  - 7. The app keeps each count in its own row and the app never lines them up as a chart.
- **Data:** none.
- **API and events:** none.
- **UI:** the category list; states: two counts shown.
- **Repo placement:** core marketplace module.
- **Dependencies:** MKT-15900, MKT-5400.
- **Acceptance:**
  - [ ] Same format for both.
  - [ ] No ranking.
  - [ ] No total.
  - [ ] No chart.
  - [ ] No line shown.
- **Test plan:** copy review, manual script (open the category list and read two counts).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers comparing two counts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15903 A count on a category page a guest reads

- **Parent / sub-features:** child of MKT-15900, children MKT-15903.1 (the guest), MKT-15903.2 (the count), MKT-15903.3 (limits)
- **What it does:** Keeps a guest's view of a category count the same as a reader's.
- **Rules and edge cases:**
  - 1. A guest sees the same count as a signed-in reader and the app never hides the number from them.
  - 2. The app never shows a guest a count that includes items they cannot open.
  - 3. The app keeps the count out of a page's print or export where the list itself is not printed.
  - 4. The app never tells a guest that more items exist behind a sign-in.
  - 5. The app never shows a line about a count to a guest.
  - 6. The app keeps the count's number setting from the guest's own app and never from the owner's, on the rule in MKT-15700.
  - 7. The app never counts a guest's visit as an item view.
- **Data:** none.
- **API and events:** the category read returns the same count to a guest.
- **UI:** the category page; states: guest, reader.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15900, MKT-8600.
- **Acceptance:**
  - [ ] Same count for a guest.
  - [ ] Only openable items counted.
  - [ ] Number setting from the guest's app.
  - [ ] No line shown.
  - [ ] Visit not counted.
- **Test plan:** unit (guest count), manual script (open a category as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a count for a guest at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15904 What a count never does

- **Parent / sub-features:** child of MKT-15900, children MKT-15904.1 (no pressure), MKT-15904.2 (no report), MKT-15904.3 (limits)
- **What it does:** Keeps a count from becoming a target, a ranking or a report about readers.
- **Rules and edge cases:**
  - 1. A count never shows a publisher how many items they should add.
  - 2. The app never shows a count as a goal or with a progress bar.
  - 3. The app never reports a category's count and never counts readers by the categories they open.
  - 4. The app never tells a publisher that their category is growing or shrinking.
  - 5. The app never keeps a history of a category's counts.
  - 6. The app never counts an item twice when it sits in two categories, on the rule in MKT-14100.
  - 7. The help states in one sentence that a category's count covers the items a reader can open.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15900, MKT-14100.
- **Acceptance:**
  - [ ] No target shown.
  - [ ] No progress bar.
  - [ ] Nothing reported.
  - [ ] No history kept.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open the category list and the settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a count may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
