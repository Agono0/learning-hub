# 07.97 Design marketplace: the categories a publisher picks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Browsing categories is MKT-8300; the order of results is MKT-9400.

### MKT-9700 Choosing a category when publishing

- **Parent / sub-features:** child of MKT-8300, children MKT-9700.1 (the choice), MKT-9700.2 (the list), MKT-9700.3 (limits)
- **What it does:** Lets a publisher put an item in one or two of the app's own categories, and no more.
- **Rules and edge cases:**
  - 1. A publisher picks one or two categories from the app's fixed list, and the app refuses a third in one line.
  - 2. A publisher cannot make a category and cannot rename one, and the app never accepts a word typed into the category control.
  - 3. The list shows the app's categories in their own order, and the app never sorts them by how many items they hold.
  - 4. A publisher's choice is saved with the listing and shows on the listing as words, never as a badge.
  - 5. The app never picks a category for a publisher and never suggests one from the item's words.
  - 6. A listing with no category stands in the marketplace's own browse as an item without a home, and the app does not refuse the publish.
  - 7. Changing an item's categories after publishing shows at once and leaves the item where it was in a browse list.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's editor.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] One or two categories.
  - [ ] No new or renamed category.
  - [ ] App's own order.
  - [ ] Shown as words.
  - [ ] No category picked for the publisher.
- **Test plan:** unit (third category refused, no category case), copy review of the listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no categories and no publisher editor exist; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** Category names are translated and the list mirrors.

### MKT-9701 An item that fits no category

- **Parent / sub-features:** child of MKT-9700, children MKT-9701.1 (browse), MKT-9701.2 (search), MKT-9701.3 (limits)
- **What it does:** Keeps an uncategorised item findable without inventing a category for it.
- **Rules and edge cases:**
  - 1. An uncategorised item never appears in a category's browse and appears in the marketplace's own list of everything.
  - 2. Search finds an uncategorised item as it finds any other, on the rule in MKT-9400.
  - 3. The app never creates an other or a misc category, and it never places an uncategorised item in the nearest category.
  - 4. A listing never says an item has no category, and the app draws no gap where a category would stand.
  - 5. A publisher may add a category later, and the item then appears in that category's browse.
  - 6. The app never counts uncategorised items and never reports them.
  - 7. A browse of everything shows an uncategorised item in the order results take, as MKT-9400 sets out.
- **Data:** listing.
- **API and events:** none.
- **UI:** the marketplace browse.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9700.
- **Acceptance:**
  - [ ] Not in a category's browse.
  - [ ] Found by search.
  - [ ] No catch all category.
  - [ ] No gap or note on the listing.
  - [ ] Adding a category later works.
- **Test plan:** unit (browse and search with an uncategorised item), check the listing's words.
- **Sources:** our design.
- **Baseline:** `[ ]` no categories exist.
- **Arabic and RTL:** Direction follows the reader's language.

### MKT-9702 A category with many items

- **Parent / sub-features:** child of MKT-9700, children MKT-9702.1 (the list), MKT-9702.2 (age), MKT-9702.3 (limits)
- **What it does:** Keeps a category's browse list readable when it holds hundreds of items.
- **Rules and edge cases:**
  - 1. A category's browse shows the newest twenty items and one control to show the next twenty, on the rule in MKT-9401.
  - 2. The app never orders a category by installs, saves or views, and offers no sorting control.
  - 3. An item in two categories appears in both, and the app never counts it twice in a total.
  - 4. The app never shows a count of items in a category.
  - 5. A category with no items shows one line saying so, and the app keeps the category in the list.
  - 6. An item published long ago keeps its place by its publish day and is never pushed up by an edit.
  - 7. The browse never shows an item the reader cannot install, on the rule in MKT-8901, except to say why it cannot be installed.
- **Data:** listings, categories.
- **API and events:** none.
- **UI:** the marketplace browse.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9700.
- **Acceptance:**
  - [ ] Twenty at a time.
  - [ ] No sorting control.
  - [ ] Item in two categories listed twice.
  - [ ] No counts.
  - [ ] Publish day fixes the place.
- **Test plan:** unit (category order across an edit), check an empty category.
- **Sources:** our design.
- **Baseline:** `[ ]` no categories exist.
- **Arabic and RTL:** The list mirrors.

### MKT-9703 A category that stops making sense

- **Parent / sub-features:** child of MKT-9700, children MKT-9703.1 (the app's own list), MKT-9703.2 (retiring one), MKT-9703.3 (limits)
- **What it does:** Decides what happens to items in a category the app retires.
- **Rules and edge cases:**
  - 1. The app's category list changes only with a new entry here, and no category is added or removed quietly.
  - 2. Where a category is retired, its items stay published and become uncategorised, on the rule in MKT-9701.
  - 3. The app never moves a retired category's items into another category on its own.
  - 4. A publisher is told in one line on their item that its category was retired, once.
  - 5. A reader browsing a retired category's address sees the marketplace's own list rather than an error.
  - 6. The app never keeps a retired category in the browse list as an empty shelf.
  - 7. A retired category's name is never reused for a new category.
- **Data:** categories, listings.
- **API and events:** none.
- **UI:** the marketplace browse, the publisher's editor.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-9700.
- **Acceptance:**
  - [ ] List changes only by entry.
  - [ ] Items become uncategorised.
  - [ ] No automatic move.
  - [ ] One line to the publisher.
  - [ ] Name never reused.
- **Test plan:** unit (retire a category with items), check the publisher's line and the browse.
- **Sources:** our design.
- **Baseline:** `[ ]` no categories exist.
- **Arabic and RTL:** The line is translated.

### MKT-9704 What categories do not do

- **Parent / sub-features:** child of MKT-9700, children MKT-9704.1 (no tags), MKT-9704.2 (no hierarchy), MKT-9704.3 (limits)
- **What it does:** Keeps the marketplace from growing tags, subtrees or a taxonomy a publisher writes.
- **Rules and edge cases:**
  - 1. An item carries categories and never tags, and the app accepts no word of a publisher's own as a category.
  - 2. Categories stand side by side and never nest, so no category holds another.
  - 3. The app never infers a category from an item's name or its blocks.
  - 4. The app never shows a category's path on a listing and never shows a breadcrumb.
  - 5. No copy calls the categories a taxonomy, a tree or a system of tags.
  - 6. The app never lets a reader follow a category or get a notice about one.
  - 7. The help states in one sentence that an item sits in one or two of the app's own categories.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9700.
- **Acceptance:**
  - [ ] No tags.
  - [ ] No nesting.
  - [ ] No inferred category.
  - [ ] No breadcrumb.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no tag field and no category parent field.
- **Sources:** our design.
- **Baseline:** `[ ]` no categories exist.
- **Arabic and RTL:** The sentence is translated.
