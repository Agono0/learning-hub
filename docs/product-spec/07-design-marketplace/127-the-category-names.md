# 07.127 Design marketplace: the category names

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Categories are MKT-7100, a listing with no category is MKT-11500 and the front page is MKT-11400. Nothing in the repo carries category names at this commit.

### MKT-12700 The names a category list shows

- **Parent / sub-features:** child of MKT-7100, children MKT-12700.1 (the names), MKT-12700.2 (the order), MKT-12700.3 (limits)
- **What it does:** Shows the app's own short names for categories in a fixed order.
- **Rules and edge cases:**
  - 1. Category names are the app's own and the app never shows a name a publisher wrote.
  - 2. The order is the app's own and the app never sorts categories by name.
  - 3. A name is one or two words and the app never shows a sentence as a category.
  - 4. The app never shows a category twice in the list.
  - 5. The app never shows a category's own description and never shows a subtitle.
  - 6. The app never shows a name in two languages in one row.
  - 7. The app never changes a name's words from one screen to another.
- **Data:** categories.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] App's own names.
  - [ ] App's own order.
  - [ ] Short names.
  - [ ] No duplicates.
  - [ ] Same words everywhere.
- **Test plan:** visual check of the list, copy review of the names.
- **Sources:** our design.
- **Baseline:** `[ ]` no category names exist in the repo at commit 37105ab; `communityItemSchema` in `packages/core/src/online/index.ts` carries no category field.
- **Arabic and RTL:** Names follow the device's language.

### MKT-12701 A category name in Arabic

- **Parent / sub-features:** child of MKT-12700, children MKT-12701.1 (the name), MKT-12701.2 (the row), MKT-12701.3 (limits)
- **What it does:** Keeps a category name readable and in its own direction in the app's other language.
- **Rules and edge cases:**
  - 1. A category name is the app's own in the device's language and the app never shows two languages in one list.
  - 2. An Arabic name draws right to left in its row and the app never forces it the other way.
  - 3. The app never mixes an English word into an Arabic category name.
  - 4. A name that holds a number keeps its figure where the language puts it.
  - 5. The app never adds a direction mark to a name.
  - 6. The app never transliterates a name.
  - 7. A device whose language the app does not carry shows the app's own words and the app says nothing about it.
- **Data:** categories.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12700.
- **Acceptance:**
  - [ ] Device's language.
  - [ ] Direction kept.
  - [ ] No mixed language.
  - [ ] No direction marks.
  - [ ] Fallback stated.
- **Test plan:** visual check in both languages.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no category names exist in the repo at commit 37105ab.
- **Arabic and RTL:** This entry is the direction case.

### MKT-12702 A category name that runs long

- **Parent / sub-features:** child of MKT-12700, children MKT-12702.1 (the row), MKT-12702.2 (the tap), MKT-12702.3 (limits)
- **What it does:** Keeps a long category name from pushing its row out of the list.
- **Rules and edge cases:**
  - 1. A name longer than its row is cut with a mark and the app never wraps it to a second line.
  - 2. Every row keeps the same height and the app never lets one grow for a long name.
  - 3. The app never shortens a name in its own words.
  - 4. A cut name still opens its category with one tap.
  - 5. The app never shows the full name on a press and never adds a way to read it.
  - 6. The app never widens the list for a long name.
  - 7. The app never counts a name's letters.
- **Data:** categories.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12700.
- **Acceptance:**
  - [ ] Cut with a mark.
  - [ ] Equal heights.
  - [ ] Never rewritten.
  - [ ] One tap opens it.
  - [ ] No full name on a press.
- **Test plan:** visual check with the longest name on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no category names exist in the repo at commit 37105ab.
- **Arabic and RTL:** The row follows the device's direction.

### MKT-12703 A category with no name

- **Parent / sub-features:** child of MKT-12700, children MKT-12703.1 (the row), MKT-12703.2 (the listings), MKT-12703.3 (limits)
- **What it does:** Keeps a category the app has no name for out of the list rather than showing an empty row.
- **Rules and edge cases:**
  - 1. A category the app has no name for is not shown and the app never shows an empty row.
  - 2. Its listings still open and still install, on the rule in MKT-11502.
  - 3. The app never shows a placeholder name and never shows a blank heading.
  - 4. The app never puts those listings in another category.
  - 5. The app never asks the user to name a category.
  - 6. The app never shows a line about a missing name.
  - 7. The app never counts listings in a category with no name.
- **Data:** categories, listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12700.
- **Acceptance:**
  - [ ] Not shown.
  - [ ] Listings still work.
  - [ ] No placeholder.
  - [ ] Nothing asked.
  - [ ] No counts.
- **Test plan:** unit (category with no name), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no category names exist in the repo at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12704 What a category name never does

- **Parent / sub-features:** child of MKT-12700, children MKT-12704.1 (no counts), MKT-12704.2 (no change), MKT-12704.3 (limits)
- **What it does:** Keeps a category name a label and not a thing the app counts or changes.
- **Rules and edge cases:**
  - 1. The app never shows a count of listings beside a name, on the rule in MKT-11504.
  - 2. The app never changes a name because a listing moved.
  - 3. The app never shows a name in a listing's own line, on the rule in MKT-11502.
  - 4. The app never searches category names, on the rule in MKT-11300.
  - 5. The app never shows a category name in a saved item.
  - 6. The app never counts taps on a category.
  - 7. The help states in one sentence that categories are the app's own way of grouping listings.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12700.
- **Acceptance:**
  - [ ] No counts.
  - [ ] Names never change with listings.
  - [ ] Not searched.
  - [ ] No tap counts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (name after a listing moves).
- **Sources:** our design.
- **Baseline:** `[ ]` no category names exist in the repo at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
