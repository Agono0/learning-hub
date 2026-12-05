# 07.77 Design marketplace: the order of the installed list

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the installed list. Everything below is our design unless a Sources line says otherwise. The installed list is MKT-5600 and install is MKT-5500s; this covers how its rows are ordered.

### MKT-7700 The default order

- **Parent / sub-features:** child of MKT-5600, children MKT-7700.1 (default), MKT-7700.2 (changes), MKT-7700.3 (limits)
- **What it does:** Gives the list one order a reader can predict, since a list that moves on its own is hard to use.
- **Rules and edge cases:**
  - 1. The list is ordered by when each item was installed, newest first.
  - 2. Installing an item puts it at the top, and nothing else moves.
  - 3. Removing an item does not reorder the rest.
  - 4. The list never reorders itself for a reason other than an install or the reader's own choice.
  - 5. A test asserts a new install goes to the top.
  - 6. A test asserts a removal keeps the order.
  - 7. A test asserts no automatic reorder path exists.
- **Data:** install time.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** installed list.
- **Dependencies:** MKT-5600.
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Install goes to the top.
  - [ ] Removal keeps order.
  - [ ] No automatic reorder.
- **Test plan:** unit (order), integration (install).
- **Sources:** our design.
- **Baseline:** `[ ]` default order unstated.
- **Arabic and RTL:** Times use locale format.

### MKT-7701 The orders a reader can choose

- **Parent / sub-features:** child of MKT-7700, children MKT-7701.1 (choices), MKT-7701.2 (kept), MKT-7701.3 (limits)
- **What it does:** Offers a small set of orders rather than a sort builder.
- **Rules and edge cases:**
  - 1. The reader can order by install time, by name and by publisher name, each in either direction.
  - 2. The chosen order is kept between visits and across restarts.
  - 3. A reader's choice of order is the only thing the app remembers about the list.
  - 4. The app never adds a recommended order or a smart order.
  - 5. A test asserts the three orders and both directions.
  - 6. A test asserts the choice survives a restart.
  - 7. A test asserts no smart order exists.
- **Data:** order setting.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** installed list, settings.
- **Dependencies:** MKT-7700.
- **Acceptance:**
  - [ ] Three orders, both directions.
  - [ ] Choice kept.
  - [ ] Nothing else remembered.
  - [ ] No smart order.
- **Test plan:** unit (each order), integration (restart).
- **Sources:** our design.
- **Baseline:** `[ ]` no order choice.
- **Arabic and RTL:** Names sort by the locale's rules.

### MKT-7702 Sorting names in another script

- **Parent / sub-features:** child of MKT-7700, children MKT-7702.1 (collation), MKT-7702.2 (mixed), MKT-7702.3 (limits)
- **What it does:** Keeps names in Arabic and Latin from sorting in a way a reader cannot follow.
- **Rules and edge cases:**
  - 1. Names sort by the reader's locale rules, so Arabic names sort as Arabic names.
  - 2. A list holding both scripts sorts each group by its own rules and puts one group after the other, with no interleaving.
  - 3. The app never sorts by code point and never moves a name to the end of the group it belongs to.
  - 4. The order is the same on every visit for the same set of names.
  - 5. A test asserts locale collation for Arabic names.
  - 6. A test asserts the two groups do not interleave.
  - 7. A test asserts a stable order across visits.
- **Data:** item name.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** installed list.
- **Dependencies:** MKT-7700.
- **Acceptance:**
  - [ ] Locale collation.
  - [ ] Groups not interleaved.
  - [ ] Never by code point.
  - [ ] Stable across visits.
- **Test plan:** unit (collation), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` collation unstated.
- **Arabic and RTL:** Sorting follows the locale.

### MKT-7703 Ordering and the item that needs an update

- **Parent / sub-features:** child of MKT-7700, children MKT-7703.1 (mark), MKT-7703.2 (no float), MKT-7703.3 (limits)
- **What it does:** Keeps an update from moving an item to the top of a list the reader ordered.
- **Rules and edge cases:**
  - 1. An item with an update keeps its place in the chosen order and carries the mark.
  - 2. The list never floats items with updates to the top, in any order.
  - 3. The mark is the only thing an update changes on a row.
  - 4. The app never reorders the list when an update is installed.
  - 5. A test asserts the place is kept.
  - 6. A test asserts no float path exists.
  - 7. A test asserts no reorder on update.
- **Data:** item version, order setting.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** installed list.
- **Dependencies:** MKT-7700, MKT-7400.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] No floating.
  - [ ] Only the mark changes.
  - [ ] No reorder on update.
- **Test plan:** unit (order with marks), integration (update).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for updates in the list.
- **Arabic and RTL:** Not applicable.

### MKT-7704 What the order does not promise

- **Parent / sub-features:** child of MKT-7700, children MKT-7704.1 (no grouping), MKT-7704.2 (wording), MKT-7704.3 (limits)
- **What it does:** Keeps the list from growing folders, groups or tags it does not have.
- **Rules and edge cases:**
  - 1. The list has no folders, groups, tags or pinning.
  - 2. The app never creates a group of its own, such as a favourites or a recently used group.
  - 3. No copy calls the list a library, a collection or a shelf.
  - 4. The help states the three orders and that the choice is remembered, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no grouping field exists.
  - 7. A test asserts no pinned state exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7700.
- **Acceptance:**
  - [ ] No folders or tags.
  - [ ] No automatic groups.
  - [ ] No library wording.
  - [ ] Orders stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
