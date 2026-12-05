# 07.172 Design marketplace: two listings of the same item

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A design that looks like another is MKT-10500 and copying a listing is MKT-10500. Items are declared in `packages/core/src/plugin.ts`.

### MKT-17200 Two listings of the same item

- **Parent / sub-features:** child of MKT-10500, children MKT-17200.1 (the pair), MKT-17200.2 (the reader), MKT-17200.3 (limits)
- **What it does:** Keeps a reader who finds two listings of one item from installing it twice by accident.
- **Rules and edge cases:**
  - 1. Two listings of one item stay two pages and the app never merges them on its own, on the rule in MKT-10500.
  - 2. The app shows a reader who has installed one that the other holds the same item, in one line.
  - 3. The app never blocks the reader from installing the second one.
  - 4. The app keeps each listing's own publisher name.
  - 5. The app never shows a line about a copy or a duplicate.
  - 6. The app keeps the order of results as it would be without the pair, on the rule in MKT-9400.
  - 7. A reader who installed both sees two entries in their installed list and the app never hides one.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: one installed, both installed.
- **Repo placement:** `packages/core/src/plugin.ts`, installed list (path unknown at 37105ab).
- **Dependencies:** MKT-10500, MKT-9400.
- **Acceptance:**
  - [ ] Two pages kept.
  - [ ] One line when one is installed.
  - [ ] Second install allowed.
  - [ ] Publisher names kept.
  - [ ] Two installed entries.
- **Test plan:** unit (pair detection), manual script (install one listing and open the other).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's identity at commit 37105ab and no rule covers two listings of one item.
- **Arabic and RTL:** The line follows the page's direction.

### MKT-17201 Two listings with the same name

- **Parent / sub-features:** child of MKT-17200, children MKT-17201.1 (the name), MKT-17201.2 (the results), MKT-17201.3 (limits)
- **What it does:** Keeps two items with one name apart in a list of results.
- **Rules and edge cases:**
  - 1. Two items with one name show their publisher beside the name and the app never shows the name alone, on the rule in MKT-11300.
  - 2. The app keeps both in the results and the app never drops one for the other.
  - 3. The app never renames either item.
  - 4. The app keeps each item's own icon.
  - 5. The app never shows a line about a shared name.
  - 6. The app keeps the result order by the rule in MKT-9400.
  - 7. A reader who opens one and goes back finds the other where it was.
- **Data:** none.
- **API and events:** none.
- **UI:** the results list; states: same name.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17200, MKT-11300, MKT-9400.
- **Acceptance:**
  - [ ] Publisher beside the name.
  - [ ] Both listed.
  - [ ] Names unchanged.
  - [ ] Icons kept.
  - [ ] Place kept on return.
- **Test plan:** unit (same name listing), manual script (search a name two items share).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two items with one name at commit 37105ab.
- **Arabic and RTL:** The name and the publisher keep the page's direction.

### MKT-17202 An update for one of the two listings

- **Parent / sub-features:** child of MKT-17200, children MKT-17202.1 (the update), MKT-17202.2 (the other listing), MKT-17202.3 (limits)
- **What it does:** Keeps an update to one listing from touching the other.
- **Rules and edge cases:**
  - 1. An update to one listing installs on its own item and the app never updates the other, on the rule in MKT-7400.
  - 2. The app shows the update on the listing the reader installed and the app never shows it on both.
  - 3. The app keeps the other listing's version as it was.
  - 4. The app never merges the two items after an update.
  - 5. The app never shows a line about the pair after an update.
  - 6. The app keeps the reader's own settings for each installed item apart.
  - 7. Removing one installed item leaves the other in place, on the rule in MKT-11100.
- **Data:** none.
- **API and events:** none.
- **UI:** the installed list; states: update for one.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17200, MKT-7400, MKT-11100.
- **Acceptance:**
  - [ ] Only its own item updated.
  - [ ] Update shown once.
  - [ ] Other version kept.
  - [ ] Settings apart.
  - [ ] Removing one keeps the other.
- **Test plan:** unit (per listing update), manual script (install both and update one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an update to one of two listings at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17203 One publisher's two listings

- **Parent / sub-features:** child of MKT-17200, children MKT-17203.1 (the publisher), MKT-17203.2 (the reader), MKT-17203.3 (limits)
- **What it does:** Keeps a publisher's two listings from counting as two publishers to a reader.
- **Rules and edge cases:**
  - 1. A publisher's two listings show the same publisher name and the app never shows two spellings.
  - 2. The app keeps both listings on the publisher's own page.
  - 3. The app never counts two listings as two installs for the publisher, on the rule in MKT-13201.
  - 4. The app never shows a line about a publisher having two listings.
  - 5. The app keeps a reader's saved items from both listings apart, on the rule in MKT-9500.
  - 6. The app keeps the publisher's own order of their items, on the rule in MKT-4700.
  - 7. Withdrawing one listing leaves the other published, on the rule in MKT-9900.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher page; states: two listings.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17200, MKT-13201, MKT-9500.
- **Acceptance:**
  - [ ] One publisher name.
  - [ ] Both listings on the page.
  - [ ] Installs counted per item.
  - [ ] Saved items apart.
  - [ ] Withdrawing one keeps the other.
- **Test plan:** unit (publisher grouping), manual script (open a publisher with two similar items).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a publisher's two listings at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17204 What two listings never do

- **Parent / sub-features:** child of MKT-17200, children MKT-17204.1 (no merge), MKT-17204.2 (no report), MKT-17204.3 (limits)
- **What it does:** Keeps a pair from being merged, ranked down or reported as suspicious on the app's own judgement.
- **Rules and edge cases:**
  - 1. Two listings are never merged by the app and the app never moves a reader's saved item from one to the other.
  - 2. The app never hides the second listing from results.
  - 3. The app never marks a listing as a copy on its own judgement, on the rule in MKT-10500.
  - 4. The app never reports to a publisher that a reader looked at a similar item.
  - 5. The app never tells one publisher about the other's listing.
  - 6. The app never counts a reader's install of one listing as an install of the other.
  - 7. The help states in one sentence that two listings of one item are two listings.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17200, MKT-10500.
- **Acceptance:**
  - [ ] No merge.
  - [ ] Second listing listed.
  - [ ] No copy label.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open two similar listings and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a pair of listings may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
