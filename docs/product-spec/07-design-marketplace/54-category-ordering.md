# 07.54 Design marketplace: the order items appear in a category

Repo checked at commit 528aca0f. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the category page code. Everything below is our design unless a Sources line says otherwise. Category pages and empty states are MKT-1200s; this covers ordering inside a category.

### MKT-5400 The order choices a reader has

- **Parent / sub-features:** child of MKT-1200, children MKT-5400.1 (choices), MKT-5400.2 (default), MKT-5400.3 (limits)
- **What it does:** Gives a reader three orders that are all visible facts, and nothing that ranks items by popularity.
- **Rules and edge cases:**
  - 1. A category can be ordered by name, by newest first, or by price from low to high.
  - 2. The default is by name, since it is stable and needs no explanation.
  - 3. There is no relevance order, no recommended order and no featured position anywhere in a category.
  - 4. The chosen order is kept for the session and is not stored on the account.
  - 5. Each order is stated in words on the control, not by an icon alone.
  - 6. A test asserts the three orders exist and that the default is by name.
  - 7. A test asserts no featured or recommended slot appears in a category.
- **Data:** ordering setting.
- **API and events:** none.
- **UI:** an order control above the list.
- **Repo placement:** marketplace pages, categories.
- **Dependencies:** MKT-1200.
- **Acceptance:**
  - [ ] Three orders.
  - [ ] Name default.
  - [ ] No relevance or featured.
  - [ ] Kept for the session only.
- **Test plan:** unit (order functions), integration (switch orders).
- **Sources:** our design.
- **Baseline:** `[ ]` no ordering rule.
- **Arabic and RTL:** Names use locale collation (MKT-404 rule 3).

### MKT-5401 Ordering by name in two scripts

- **Parent / sub-features:** child of MKT-5400, children MKT-5401.1 (collation), MKT-5401.2 (mixed), MKT-5401.3 (limits)
- **What it does:** Keeps a name order that reads correctly in Arabic and in a mixed list.
- **Rules and edge cases:**
  - 1. Name order uses locale collation, so Arabic names sort in Arabic order rather than by code point.
  - 2. A mixed list groups by script, with the reading language's script first and the other after, and each group ordered inside itself.
  - 3. Names are compared after the same normalisation search uses (MKT-3602 rule 2), so two spellings of one name sit together.
  - 4. A name that begins with a digit or a symbol is ordered before letters, not dropped to the end.
  - 5. The order never changes between two visits with the same items.
  - 6. A test asserts Arabic names sort in Arabic order and that a mixed list groups by script.
  - 7. A test asserts a digit-leading name is not dropped.
- **Data:** item names.
- **API and events:** none.
- **UI:** the list.
- **Repo placement:** marketplace pages, categories.
- **Dependencies:** MKT-5400, MKT-3602.
- **Acceptance:**
  - [ ] Locale collation.
  - [ ] Grouped by script.
  - [ ] Normalised comparison.
  - [ ] Stable across visits.
- **Test plan:** unit (collation fixtures), visual check in Arabic.
- **Sources:** our design.
- **Baseline:** `[ ]` no collation rule for categories.
- **Arabic and RTL:** Covered by rules 1 and 2.

### MKT-5402 Ordering by newest and by price

- **Parent / sub-features:** child of MKT-5400, children MKT-5402.1 (newest), MKT-5402.2 (price), MKT-5402.3 (limits)
- **What it does:** Defines what newest and cheapest mean, since both can be gamed by a single misleading field.
- **Rules and edge cases:**
  - 1. Newest means the time the item became available in the marketplace, not when its publisher last edited it, so editing an old item does not move it to the top.
  - 2. An update to an item never changes its position in the newest order.
  - 3. Price order uses the price a reader would pay now, including any discount currently shown on the item page.
  - 4. A free item sorts before a paid one, and two items at the same price are ordered by name.
  - 5. Where a price is not shown for a reader's region, that item sorts after priced items, in name order among themselves, with the price field stating it is unavailable.
  - 6. A test asserts an edit does not move an item in newest order.
  - 7. A test asserts free items sort first and unpriced items sort last.
- **Data:** availability time, price.
- **API and events:** none.
- **UI:** the list.
- **Repo placement:** marketplace pages, categories.
- **Dependencies:** MKT-5400.
- **Acceptance:**
  - [ ] Newest by availability time.
  - [ ] Edits do not reorder.
  - [ ] Price includes current discount.
  - [ ] Unpriced items last and labelled.
- **Test plan:** unit (order fixtures), integration (edit then reorder).
- **Sources:** our design.
- **Baseline:** `[ ]` no definitions.
- **Arabic and RTL:** Price figures use locale digits, as elsewhere in this folder.

### MKT-5403 What ordering never uses

- **Parent / sub-features:** child of MKT-5400, children MKT-5403.1 (no popularity), MKT-5403.2 (no paid position), MKT-5403.3 (limits)
- **What it does:** Keeps publishers from being able to buy or earn a better position in a category.
- **Rules and edge cases:**
  - 1. Install counts, ratings, reviews and publisher size are never used in any order, since none of them exist in the app.
  - 2. No position in a category is sold, sponsored or traded, and there is no promoted slot.
  - 3. A publisher cannot pay for a category listing, a badge or a higher position, and the publishing terms say so in one line.
  - 4. The app never personalises a category order from a reader's history, installs or language beyond the script grouping.
  - 5. No copy calls an order popular, top, trending or best.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no order function reads an install or review count.
- **Data:** terms text.
- **API and events:** none.
- **UI:** one line in the publishing terms.
- **Repo placement:** strings.
- **Dependencies:** MKT-5400.
- **Acceptance:**
  - [ ] No popularity inputs.
  - [ ] No sold position.
  - [ ] No personalisation.
  - [ ] No top or trending wording.
- **Test plan:** copy review, unit (order inputs).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.

### MKT-5404 A category with many items

- **Parent / sub-features:** child of MKT-5400, children MKT-5404.1 (paging), MKT-5404.2 (stability), MKT-5404.3 (limits)
- **What it does:** Keeps a long category list usable and its order honest while the reader pages through it.
- **Rules and edge cases:**
  - 1. A category list loads in pages of 50 items and states the total at the top.
  - 2. Changing the order returns to the first page rather than keeping a position that means something else.
  - 3. Where an item is withdrawn between two pages, the reader may see one fewer item and the total is corrected on the next load.
  - 4. The list never reorders itself while the reader is scrolling, and a new item appears on the next load.
  - 5. The total is a count of items available to that reader, so a region-restricted item is not counted.
  - 6. A test asserts changing the order resets to the first page.
  - 7. A test asserts the list does not reorder during a scroll.
- **Data:** category list pages.
- **API and events:** none.
- **UI:** a paged list with a total.
- **Repo placement:** marketplace pages, categories.
- **Dependencies:** MKT-5400.
- **Acceptance:**
  - [ ] 50 per page with a total.
  - [ ] Order change resets paging.
  - [ ] No reorder during scroll.
  - [ ] Total counts available items only.
- **Test plan:** unit (paging), integration (withdraw between pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no paging rule.
- **Arabic and RTL:** Totals use the same digits rule.
