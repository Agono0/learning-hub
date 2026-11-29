# 07.156 Design marketplace: a category renamed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The category names are MKT-12700 and an item whose category changed is MKT-14900. Categories are read through `packages/db/src/repos/online.ts`.

### MKT-15600 A category renamed

- **Parent / sub-features:** child of MKT-12700, children MKT-15600.1 (the name), MKT-15600.2 (the items), MKT-15600.3 (limits)
- **What it does:** Changes a category's name without moving its items or its place in the list.
- **Rules and edge cases:**
  - 1. A renamed category keeps every item in it and the app never moves an item to another category.
  - 2. The app keeps the category's place in the list and the app never sorts it by its new name, on the rule in MKT-5400.
  - 3. The app shows the new name on every item page in that category and the app never keeps the old one.
  - 4. The app never counts a rename as a change to an item.
  - 5. The app keeps the category's address and the app never changes a saved link to it, on the rule in MKT-8600.
  - 6. The app never shows a line about a renamed category.
  - 7. The app never asks a publisher to pick the category again.
- **Data:** categories.name changed for one row.
- **API and events:** PATCH `/api/marketplace/categories/:id` with `name`.
- **UI:** the category list and item pages; states: old name, new name.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-12700, MKT-5400, MKT-8600.
- **Acceptance:**
  - [ ] Items stay.
  - [ ] Place kept.
  - [ ] New name everywhere.
  - [ ] Address unchanged.
  - [ ] No line shown.
- **Test plan:** unit (rename a category), manual script (rename a category and open an item in it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds categories at commit 37105ab and no rule covers renaming one.
- **Arabic and RTL:** The new name follows the list's direction and the app never reorders the list for a name in another direction.

### MKT-15601 A category renamed while a reader browses it

- **Parent / sub-features:** child of MKT-15600, children MKT-15601.1 (the reader), MKT-15601.2 (the list), MKT-15601.3 (limits)
- **What it does:** Keeps a reader's place when a category is renamed under them.
- **Rules and edge cases:**
  - 1. A category renamed while a reader browses shows the new name on their next load and the app never shows both names.
  - 2. The app keeps the reader's place in the item list and the app never sends them back to the top.
  - 3. The app never reloads the reader's page on its own for a rename.
  - 4. The app never moves the category to another place in the list while the reader looks at it.
  - 5. The app never tells the reader that a category was renamed.
  - 6. The app keeps the reader's saved items in that category saved, on the rule in MKT-9500.
  - 7. The app never shows a line about a category's name on the category page.
- **Data:** none.
- **API and events:** the category read returns the current name.
- **UI:** the category page; states: old name, new name.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15600, MKT-9500, MKT-13900.
- **Acceptance:**
  - [ ] New name on next load.
  - [ ] Reader's place kept.
  - [ ] No reload on its own.
  - [ ] Saved items kept.
  - [ ] No line shown.
- **Test plan:** unit (rename during a browse), manual script (rename a category in another tab).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename during a browse at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15602 A category renamed to a name another category uses

- **Parent / sub-features:** child of MKT-15600, children MKT-15602.1 (the name), MKT-15602.2 (the list), MKT-15602.3 (limits)
- **What it does:** Keeps two categories from sharing one name.
- **Rules and edge cases:**
  - 1. A category cannot take a name another category already has and the app never saves the rename.
  - 2. The app says in one line that the name is taken and the app never shows an error screen.
  - 3. The app keeps the category's old name and its items while the rename is refused.
  - 4. The app never merges the two categories to settle a name.
  - 5. The app never renames the other category to make room.
  - 6. The app never shows a line suggesting a different name.
  - 7. The app never counts a refused rename.
- **Data:** categories.name unique per app.
- **API and events:** the rename endpoint refuses a taken name.
- **UI:** the publisher's category screen; states: saved, refused.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15600, MKT-12700.
- **Acceptance:**
  - [ ] Rename refused.
  - [ ] One line shown.
  - [ ] Old name kept.
  - [ ] Categories not merged.
  - [ ] Other category unchanged.
- **Test plan:** unit (duplicate name), manual script (rename a category to an existing name).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a duplicate category name at commit 37105ab.
- **Arabic and RTL:** The refusal line is translated and the app never compares names by their direction.

### MKT-15603 A category renamed in two places at once

- **Parent / sub-features:** child of MKT-15600, children MKT-15603.1 (the two names), MKT-15603.2 (the items), MKT-15603.3 (limits)
- **What it does:** Keeps one name when two people rename a category at the same moment.
- **Rules and edge cases:**
  - 1. Two renames at the same moment leave one name and the app never keeps both.
  - 2. The app keeps the later write and the app never shows a conflict screen.
  - 3. The app shows the name that won to both people on their next load.
  - 4. The app never renames the category twice in one save.
  - 5. The app keeps the category's items and their places through both renames.
  - 6. The app never tells either person that someone else renamed the category.
  - 7. The app never shows the category under two names in the list.
- **Data:** categories.name with categories.updated_at for the later write.
- **API and events:** PATCH `/api/marketplace/categories/:id`; the later write wins.
- **UI:** the category list; states: one name.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15600, MKT-15602.
- **Acceptance:**
  - [ ] One name kept.
  - [ ] Later write wins.
  - [ ] No conflict screen.
  - [ ] Items unchanged.
  - [ ] One row in the list.
- **Test plan:** unit (two renames), manual script (rename the same category in two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two renames of a category at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15604 What a category rename never does

- **Parent / sub-features:** child of MKT-15600, children MKT-15604.1 (no move), MKT-15604.2 (no report), MKT-15604.3 (limits)
- **What it does:** Keeps a rename from moving items, changing a listing or reaching a reader as a message.
- **Rules and edge cases:**
  - 1. A rename never moves an item to another category and the app never changes an item's page.
  - 2. The app never changes an item's place in search for a rename, on the rule in MKT-9400.
  - 3. The app never removes a saved item because its category was renamed, on the rule in MKT-9500.
  - 4. The app never reports a rename and never counts renames.
  - 5. The app never tells a reader that a category's name changed.
  - 6. The app never changes a category's own description or its place in the list for a rename, on the rule in MKT-5400.
  - 7. The help states in one sentence that renaming a category keeps its items.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15600, MKT-9400, MKT-9500.
- **Acceptance:**
  - [ ] Items not moved.
  - [ ] Search place unchanged.
  - [ ] Saved items kept.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (rename a category, check an item's page and the search).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a category rename may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
