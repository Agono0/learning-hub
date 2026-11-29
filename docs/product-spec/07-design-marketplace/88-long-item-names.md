# 07.88 Design marketplace: an item with a very long name

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace list. Everything below is our design unless a Sources line says otherwise. The marketplace list is MKT-3500 and search is MKT-5400s; this covers names that do not fit a row.

### MKT-8800 A long name in a list row

- **Parent / sub-features:** child of MKT-3500, children MKT-8800.1 (row), MKT-8800.2 (wrap), MKT-8800.3 (limits)
- **What it does:** Keeps a long name readable in a row without breaking the list.
- **Rules and edge cases:**
  - 1. A name longer than a row wraps onto a second line, and the row grows to hold it.
  - 2. A name longer than two lines is cut with an ellipsis, and the full name is on the item page.
  - 3. The app never shrinks a name's text size to fit and never scrolls a row sideways.
  - 4. The publisher name and version stay on the row and never move off it.
  - 5. A test asserts a two line wrap.
  - 6. A test asserts the ellipsis past two lines.
  - 7. A test asserts no sideways scroll.
- **Data:** item name.
- **API and events:** none.
- **UI:** the marketplace list.
- **Repo placement:** marketplace list.
- **Dependencies:** MKT-3500
- **Acceptance:**
  - [ ] Wraps to two lines.
  - [ ] Ellipsis past that.
  - [ ] No shrinking.
  - [ ] Row facts stay.
- **Test plan:** unit (row), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` long name rules unstated.
- **Arabic and RTL:** Names wrap in their own direction.

### MKT-8801 A long name on the item page

- **Parent / sub-features:** child of MKT-8800, children MKT-8801.1 (full), MKT-8801.2 (heading), MKT-8801.3 (limits)
- **What it does:** Shows the whole name where there is room, since the page is where a reader decides.
- **Rules and edge cases:**
  - 1. The item page shows the whole name, wrapped over as many lines as it needs.
  - 2. The name is the page's heading and is exposed to a screen reader as one heading.
  - 3. The app never cuts a name on the item page and never adds an ellipsis there.
  - 4. A long name never pushes the publisher name or the install action off the first screen.
  - 5. A test asserts the full name appears.
  - 6. A test asserts one heading.
  - 7. A test asserts the install action stays visible.
- **Data:** item name.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-8800
- **Acceptance:**
  - [ ] Full name shown.
  - [ ] One heading.
  - [ ] No ellipsis.
  - [ ] Install action visible.
- **Test plan:** unit (page), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` page rule unstated.
- **Arabic and RTL:** The name renders in its own direction.

### MKT-8802 A long name in search results

- **Parent / sub-features:** child of MKT-8800, children MKT-8802.1 (match), MKT-8802.2 (shown), MKT-8802.3 (limits)
- **What it does:** Keeps search working on the whole name even where only part of it is shown.
- **Rules and edge cases:**
  - 1. Search matches the whole name, including the part a row cuts off.
  - 2. A result row shows the name as a list row does, with two lines and an ellipsis.
  - 3. The app never shows a result with no name and never shows only the publisher.
  - 4. The order of results is not changed by name length (MKT-7002).
  - 5. A test asserts a match on a word past the cut.
  - 6. A test asserts the row shows the name.
  - 7. A test asserts length does not change order.
- **Data:** item name.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** search.
- **Dependencies:** MKT-8800
- **Acceptance:**
  - [ ] Whole name searched.
  - [ ] Row shows the name.
  - [ ] No nameless result.
  - [ ] Length does not reorder.
- **Test plan:** unit (match), integration (search).
- **Sources:** our design.
- **Baseline:** `[ ]` search rule unstated.
- **Arabic and RTL:** Rows mirror.

### MKT-8803 A name with no spaces

- **Parent / sub-features:** child of MKT-8800, children MKT-8803.1 (break), MKT-8803.2 (page), MKT-8803.3 (limits)
- **What it does:** Keeps a long unbroken word from pushing the layout sideways.
- **Rules and edge cases:**
  - 1. A name with no spaces breaks at the row's edge rather than widening the row.
  - 2. The item page breaks the same way, and the page never scrolls sideways.
  - 3. The app never inserts a hyphen into a name and never shortens it to fit.
  - 4. The stored name is exactly what the publisher typed.
  - 5. A test asserts the break at the edge.
  - 6. A test asserts no hyphen is inserted.
  - 7. A test asserts the stored name is unchanged.
- **Data:** item name.
- **API and events:** none.
- **UI:** the marketplace list and item page.
- **Repo placement:** marketplace list, item page.
- **Dependencies:** MKT-8800
- **Acceptance:**
  - [ ] Breaks at the edge.
  - [ ] No sideways scroll.
  - [ ] No hyphen.
  - [ ] Name stored as typed.
- **Test plan:** unit (break), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` break rule unstated.
- **Arabic and RTL:** Breaking follows the text direction.

### MKT-8804 What a long name does not do

- **Parent / sub-features:** child of MKT-8800, children MKT-8804.1 (no limit), MKT-8804.2 (wording), MKT-8804.3 (limits)
- **What it does:** Keeps the app from refusing or trimming a name to suit a layout.
- **Rules and edge cases:**
  - 1. A publisher may use a long name, and the app never refuses one for length and never trims one.
  - 2. No copy warns that a name is long or suggests a shorter one.
  - 3. The app never shortens a name in a share link or an export.
  - 4. The help states that a long name wraps and that the full name is on the item page, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts a long name publishes unchanged.
  - 7. A test asserts no length warning exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8800
- **Acceptance:**
  - [ ] Long names allowed.
  - [ ] Never trimmed.
  - [ ] No warning.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (publish).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
