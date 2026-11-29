# 07.83 Design marketplace: the categories a reader browses

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace route. Everything below is our design unless a Sources line says otherwise. The marketplace list is MKT-3500 and search is MKT-5400s; this covers browsing by category.

### MKT-8300 The set of categories

- **Parent / sub-features:** child of MKT-3500, children MKT-8300.1 (set), MKT-8300.2 (choice), MKT-8300.3 (limits)
- **What it does:** Keeps categories a short fixed list, so browsing has an end and a publisher cannot invent a shelf.
- **Rules and edge cases:**
  - 1. The marketplace holds a fixed set of categories, listed on the front page with the number of items in each.
  - 2. A publisher picks one category from the set and cannot add one.
  - 3. The app never creates a category from a publisher's words and never shows an uncategorised pile as a category.
  - 4. An item belongs to one category and never to two.
  - 5. A test asserts the fixed set and the counts.
  - 6. A test asserts one category per item.
  - 7. A test asserts no new category can be made.
- **Data:** item category.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace route, publish.
- **Dependencies:** MKT-3500.
- **Acceptance:**
  - [ ] Fixed set with counts.
  - [ ] One category per item.
  - [ ] Publisher cannot add one.
  - [ ] No uncategorised pile.
- **Test plan:** unit (counts), integration (publish).
- **Sources:** our design.
- **Baseline:** `[ ]` no categories.
- **Arabic and RTL:** Counts use locale digits; the list mirrors.

### MKT-8301 What a category page shows

- **Parent / sub-features:** child of MKT-8300, children MKT-8301.1 (rows), MKT-8301.2 (order), MKT-8301.3 (limits)
- **What it does:** Keeps a category page to the items in it, in an order a reader can follow.
- **Rules and edge cases:**
  - 1. A category page lists the items in that category, with the same facts as any row: name, publisher, version and update time.
  - 2. Items are ordered by name and then by publisher name, so the order is the same on every visit.
  - 3. The page shows no promoted item, no featured row and no editor's pick.
  - 4. The page never shows an item that is withdrawn.
  - 5. A test asserts the row facts.
  - 6. A test asserts a stable order.
  - 7. A test asserts no promoted row.
- **Data:** item name, category.
- **API and events:** none.
- **UI:** the category page.
- **Repo placement:** marketplace route.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Items in the category only.
  - [ ] Stable order.
  - [ ] No promotion.
  - [ ] Withdrawn items absent.
- **Test plan:** unit (page set), integration (visit twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no category page.
- **Arabic and RTL:** Rows mirror.

### MKT-8302 A category with nothing in it

- **Parent / sub-features:** child of MKT-8300, children MKT-8302.1 (state), MKT-8302.2 (count), MKT-8302.3 (limits)
- **What it does:** Says a category is empty rather than showing a blank page.
- **Rules and edge cases:**
  - 1. An empty category page states that it holds no items yet and offers the other categories.
  - 2. The count on the front page states zero for that category.
  - 3. The page never hides an empty category from the front page.
  - 4. The app never fills an empty category with items from another one.
  - 5. A test asserts the empty message.
  - 6. A test asserts the zero count.
  - 7. A test asserts no cross category fill.
- **Data:** item category.
- **API and events:** none.
- **UI:** the category page.
- **Repo placement:** marketplace route.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Empty message.
  - [ ] Zero count.
  - [ ] Category still listed.
  - [ ] No fill from elsewhere.
- **Test plan:** unit (empty), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no empty state.
- **Arabic and RTL:** The message is translated.

### MKT-8303 Changing an item's category

- **Parent / sub-features:** child of MKT-8300, children MKT-8303.1 (change), MKT-8303.2 (version), MKT-8303.3 (limits)
- **What it does:** Lets a publisher correct a category without it looking like a new item.
- **Rules and edge cases:**
  - 1. A publisher can change an item's category at any time, and the item keeps its identifier, its installs and its reviews.
  - 2. The change raises the item's version, with the change time.
  - 3. The counts on the front page change at once, and no cached count is shown.
  - 4. The app never moves an item between categories on its own.
  - 5. A test asserts the identifier and installs are unchanged.
  - 6. A test asserts the counts change.
  - 7. A test asserts no automatic move.
- **Data:** item category, version.
- **API and events:** none.
- **UI:** the publish form.
- **Repo placement:** publish.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Category changeable.
  - [ ] Identity kept.
  - [ ] Counts update.
  - [ ] Never automatic.
- **Test plan:** unit (version), integration (counts).
- **Sources:** our design.
- **Baseline:** `[ ]` no category change rule.
- **Arabic and RTL:** Not applicable.

### MKT-8304 What categories do not promise

- **Parent / sub-features:** child of MKT-8300, children MKT-8304.1 (no ranking), MKT-8304.2 (wording), MKT-8304.3 (limits)
- **What it does:** Keeps categories from becoming a way to rank or recommend items.
- **Rules and edge cases:**
  - 1. No category is marked popular, trending, new or recommended.
  - 2. The order of categories on the front page is fixed and is not changed by how many items each holds.
  - 3. No copy calls a category a collection, a shelf or a curated list.
  - 4. The help states that a publisher picks one category and a reader browses by it, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no trending or popular mark exists.
  - 7. A test asserts the category order is fixed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] No ranking marks.
  - [ ] Fixed order.
  - [ ] No curated wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (order).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
