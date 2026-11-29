# 07.72 Design marketplace: an item published with no screenshots

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the publish form. Everything below is our design unless a Sources line says otherwise. The publish form is MKT-3400s and the item page is MKT-3500; this covers an item with no pictures.

### MKT-7200 Publishing with no screenshots

- **Parent / sub-features:** child of MKT-3405, children MKT-7200.1 (allowed), MKT-7200.2 (card), MKT-7200.3 (limits)
- **What it does:** Lets an item publish without screenshots, since a required picture would keep a working item out.
- **Rules and edge cases:**
  - 1. Screenshots are optional, and an item with none publishes as any other.
  - 2. The publish form states that screenshots are optional and what they are used for, in one line.
  - 3. An item with no screenshots is never held for review, marked incomplete or hidden from search.
  - 4. The publisher can add screenshots later, and the item updates in place.
  - 5. A test asserts an item with no screenshots publishes.
  - 6. A test asserts it appears in search.
  - 7. A test asserts screenshots can be added later.
- **Data:** item, screenshots.
- **API and events:** none.
- **UI:** the publish form.
- **Repo placement:** publish, item page.
- **Dependencies:** MKT-3405.
- **Acceptance:**
  - [ ] Optional.
  - [ ] Publishes.
  - [ ] Searchable.
  - [ ] Addable later.
- **Test plan:** unit (publish), integration (search).
- **Sources:** our design.
- **Baseline:** `[ ]` screenshot rule unstated.
- **Arabic and RTL:** The line is translated.

### MKT-7201 What the page shows instead

- **Parent / sub-features:** child of MKT-7200, children MKT-7201.1 (space), MKT-7201.2 (no filler), MKT-7201.3 (limits)
- **What it does:** Keeps the page from filling the gap with a picture that is not the item.
- **Rules and edge cases:**
  - 1. The screenshot area is absent when there are no screenshots, and the page does not reserve its space.
  - 2. The page shows no stock image, no icon and no generated picture in its place.
  - 3. The description and the publisher name move up, so the page has no empty block.
  - 4. The page never states that screenshots are missing or coming soon.
  - 5. A test asserts no placeholder image is rendered.
  - 6. A test asserts no reserved space.
  - 7. A test asserts no coming soon string exists.
- **Data:** item page.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-7200.
- **Acceptance:**
  - [ ] No reserved space.
  - [ ] No filler image.
  - [ ] Content moves up.
  - [ ] No coming soon.
- **Test plan:** unit (render), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the gap.
- **Arabic and RTL:** The page mirrors.

### MKT-7202 What a list row shows

- **Parent / sub-features:** child of MKT-7200, children MKT-7202.1 (row), MKT-7202.2 (alignment), MKT-7202.3 (limits)
- **What it does:** Keeps rows the same height whether or not an item has a picture.
- **Rules and edge cases:**
  - 1. A row for an item with no screenshot holds the name, publisher and version, and its height matches a row with one.
  - 2. No row shows a generic tile, an initial letter tile or a coloured square in place of a picture.
  - 3. Rows stay aligned in a list that mixes items with and without screenshots.
  - 4. A test asserts equal row heights in a mixed list.
  - 5. A test asserts no tile is rendered.
  - 6. A test asserts alignment holds in both text directions.
  - 7. A test asserts the name and publisher still appear.
- **Data:** item name, publisher.
- **API and events:** none.
- **UI:** the marketplace list.
- **Repo placement:** marketplace list.
- **Dependencies:** MKT-7200.
- **Acceptance:**
  - [ ] Equal heights.
  - [ ] No tile.
  - [ ] Aligned in both directions.
  - [ ] Name and publisher shown.
- **Test plan:** unit (row), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` row rule unstated.
- **Arabic and RTL:** Rows mirror.

### MKT-7203 Screenshots the publisher adds

- **Parent / sub-features:** child of MKT-7200, children MKT-7203.1 (limits), MKT-7203.2 (order), MKT-7203.3 (limits)
- **What it does:** Sets what a publisher may upload, since pictures are files and files have rules.
- **Rules and edge cases:**
  - 1. A publisher may add up to 6 screenshots, each an image file, and the form states the count.
  - 2. The publisher sets the order, and the first one is the one shown on the row.
  - 3. A screenshot is stored with the item and is removed when the publisher removes it, with no copy kept.
  - 4. The form accepts images only and refuses any other file with one line naming the accepted kinds.
  - 5. A test asserts the seventh screenshot is refused.
  - 6. A test asserts the order is kept.
  - 7. A test asserts a non image file is refused.
- **Data:** screenshots.
- **API and events:** none.
- **UI:** the publish form.
- **Repo placement:** publish.
- **Dependencies:** MKT-7200.
- **Acceptance:**
  - [ ] Six at most.
  - [ ] Order kept.
  - [ ] No copy after removal.
  - [ ] Images only.
- **Test plan:** unit (limits), integration (order).
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot limits.
- **Arabic and RTL:** Counts use locale digits.

### MKT-7204 What a missing screenshot does not mean

- **Parent / sub-features:** child of MKT-7200, children MKT-7204.1 (no signal), MKT-7204.2 (wording), MKT-7204.3 (limits)
- **What it does:** Keeps the marketplace from treating a missing picture as a warning about the item.
- **Rules and edge cases:**
  - 1. No copy says an item has no screenshots, is unverified, is new or needs a closer look.
  - 2. Search never ranks an item with screenshots above one without.
  - 3. No badge marks an item as checked because it has pictures.
  - 4. The help states that screenshots are optional, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts ranking ignores screenshots.
  - 7. A test asserts no badge depends on screenshots.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7200.
- **Acceptance:**
  - [ ] No warning wording.
  - [ ] No ranking effect.
  - [ ] No badge.
  - [ ] Optional, stated.
- **Test plan:** unit (ranking), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
