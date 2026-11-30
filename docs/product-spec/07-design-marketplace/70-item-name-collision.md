# 07.70 Design marketplace: two items with the same name

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page. Everything below is our design unless a Sources line says otherwise. Item naming on publish is MKT-3405 and search is MKT-5400s; this covers two items that read the same.

### MKT-7000 Two items with one name

- **Parent / sub-features:** child of MKT-3405, children MKT-7000.1 (allowed), MKT-7000.2 (list), MKT-7000.3 (limits)
- **What it does:** Lets two items share a name, since a name is not a claim on a word.
- **Rules and edge cases:**
  - 1. Two items may carry the same name, and the app does not refuse the second one.
  - 2. Each item keeps its own identifier, its own page and its own publisher.
  - 3. The list shows both, and the publisher name appears on every row.
  - 4. The app never appends a number or a publisher name to a name to make it unique.
  - 5. A test asserts both items publish and load.
  - 6. A test asserts the publisher name appears on each row.
  - 7. A test asserts no automatic rename path exists.
- **Data:** item name, publisher.
- **API and events:** none.
- **UI:** the marketplace list.
- **Repo placement:** marketplace list, publish.
- **Dependencies:** MKT-3405.
- **Acceptance:**
  - [ ] Same name allowed.
  - [ ] Separate pages.
  - [ ] Publisher on each row.
  - [ ] Never auto renamed.
- **Test plan:** unit (publish two), integration (list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a duplicate name.
- **Arabic and RTL:** Names render in their own direction.

### MKT-7001 Telling two same named items apart

- **Parent / sub-features:** child of MKT-7000, children MKT-7001.1 (publisher), MKT-7001.2 (extra facts), MKT-7001.3 (limits)
- **What it does:** Gives a reader enough on the row to pick the right item without opening both.
- **Rules and edge cases:**
  - 1. Every row states the publisher name, the item version and when it was last updated.
  - 2. No row shows a badge, a verified mark or a featured mark that would make one of two same named items look official.
  - 3. The row never shows a download count, since the app does not keep one.
  - 4. Two rows for same named items are never merged into one row with a choice inside it.
  - 5. A test asserts the three facts on every row.
  - 6. A test asserts no badge or count field exists.
  - 7. A test asserts no merged row.
- **Data:** item name, publisher, version, update time.
- **API and events:** none.
- **UI:** the marketplace list.
- **Repo placement:** marketplace list.
- **Dependencies:** MKT-7000.
- **Acceptance:**
  - [ ] Publisher, version, update time.
  - [ ] No badges.
  - [ ] No download count.
  - [ ] No merged rows.
- **Test plan:** unit (row fields), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` row fields unstated.
- **Arabic and RTL:** Times use locale format and digits.

### MKT-7002 Searching a name that matches twice

- **Parent / sub-features:** child of MKT-7000, children MKT-7002.1 (both), MKT-7002.2 (order), MKT-7002.3 (limits)
- **What it does:** Returns both items rather than one result that hides the other.
- **Rules and edge cases:**
  - 1. Search returns every item whose name matches, including both of two with the same name.
  - 2. Results are ordered by name and then by publisher name, so the order is the same on every search.
  - 3. Search never ranks by downloads, ratings or a promoted position, since none of those exist here.
  - 4. A search that matches two same named items states the count of results.
  - 5. A test asserts both items appear.
  - 6. A test asserts the order is stable across two runs.
  - 7. A test asserts no ranking field is used.
- **Data:** item name, publisher.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** search.
- **Dependencies:** MKT-7000.
- **Acceptance:**
  - [ ] Both returned.
  - [ ] Stable order.
  - [ ] No ranking.
  - [ ] Count stated.
- **Test plan:** unit (result set), integration (repeat search).
- **Sources:** our design.
- **Baseline:** `[ ]` search order unstated.
- **Arabic and RTL:** Count uses locale digits.

### MKT-7003 A publisher name that matches another

- **Parent / sub-features:** child of MKT-7000, children MKT-7003.1 (allowed), MKT-7003.2 (page), MKT-7003.3 (limits)
- **What it does:** Handles the same collision one level up, since a reader uses the publisher name to tell items apart.
- **Rules and edge cases:**
  - 1. Two publishers may use the same display name, and the app does not refuse the second.
  - 2. Each publisher page lists only that account's items, and the two pages are separate addresses.
  - 3. The publisher page states the number of items it holds, so two same named pages can be told apart by size.
  - 4. The app never shows a verified mark, a founding date or an official badge on a publisher page.
  - 5. A test asserts two same named publishers get separate pages.
  - 6. A test asserts each page lists only its own items.
  - 7. A test asserts no badge field exists.
- **Data:** publisher name.
- **API and events:** none.
- **UI:** the publisher page.
- **Repo placement:** publisher view.
- **Dependencies:** MKT-7000.
- **Acceptance:**
  - [ ] Same name allowed.
  - [ ] Separate pages.
  - [ ] Item count shown.
  - [ ] No badges.
- **Test plan:** unit (two accounts), integration (page contents).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for publisher names.
- **Arabic and RTL:** Names render in their own direction.

### MKT-7004 What a name does not promise

- **Parent / sub-features:** child of MKT-7000, children MKT-7004.1 (no claim), MKT-7004.2 (wording), MKT-7004.3 (limits)
- **What it does:** Keeps the marketplace from implying that a name belongs to whoever used it first.
- **Rules and edge cases:**
  - 1. No copy says a name is taken, reserved, claimed or protected.
  - 2. No copy offers to report an item for using a name.
  - 3. Nothing in the app resolves an item by name from a link, and every link carries the item's identifier.
  - 4. The help states that two items can share a name and that the publisher is shown on each, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no claim string exists.
  - 7. A test asserts no name lookup path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7000.
- **Acceptance:**
  - [ ] No claim wording.
  - [ ] No report path.
  - [ ] Links use identifiers.
  - [ ] Help states it.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
