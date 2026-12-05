# 07.147 Design marketplace: a category with nothing in it

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The categories a reader browses are MKT-8300 and a listing with no category is MKT-11500. Items are read through `packages/db/src/repos/online.ts`.

### MKT-14700 A category a reader opens with nothing in it

- **Parent / sub-features:** child of MKT-8300, children MKT-14700.1 (the page), MKT-14700.2 (the words), MKT-14700.3 (limits)
- **What it does:** Keeps an empty category a plain page rather than an error or a place to put filler.
- **Rules and edge cases:**
  - 1. A category with nothing in it opens and shows one plain sentence and the app never shows an error.
  - 2. The app never fills the page with items from another category.
  - 3. The app never shows a line about a mistake or a broken page.
  - 4. The app keeps the category's name and its place in the list and the app never hides the category itself.
  - 5. The app never shows a count of items in the sentence.
  - 6. The app never shows a suggested item in an empty category.
  - 7. The app never counts an empty category's visits.
- **Data:** none beyond items and their categories.
- **API and events:** GET `/api/marketplace/categories/:id` returns an empty list.
- **UI:** the category page; states: empty, filled.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for categories (path unknown at 37105ab).
- **Dependencies:** MKT-8300, MKT-11500.
- **Acceptance:**
  - [ ] Page opens.
  - [ ] One plain sentence.
  - [ ] No filler items.
  - [ ] Category still listed.
  - [ ] No count shown.
- **Test plan:** unit (empty category), copy review, manual script (open a category with nothing in it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no rule covers a category with nothing in it.
- **Arabic and RTL:** The category's name follows the page's direction and the sentence is translated.

### MKT-14701 A category that empties after a reader saved its items

- **Parent / sub-features:** child of MKT-14700, children MKT-14701.1 (the saved items), MKT-14701.2 (the page), MKT-14701.3 (limits)
- **What it does:** Keeps a reader's saved items when every item in a category is withdrawn.
- **Rules and edge cases:**
  - 1. A category that empties leaves the reader's saved items saved and the app never removes them, on the rule in MKT-9500.
  - 2. The app never shows a withdrawn item in the category and never shows it greyed out there.
  - 3. The app never removes an installed item because its category emptied.
  - 4. The app never shows a line to the reader about the category.
  - 5. A saved item whose publisher withdrew it stays in the saved list until the reader removes it, on the rule in MKT-12800.
  - 6. The app never moves a saved item to another category.
  - 7. The app never counts the items a category lost.
- **Data:** none.
- **API and events:** none.
- **UI:** the category page and the saved list; states: category empty, saved items kept.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14700, MKT-9500, MKT-12800.
- **Acceptance:**
  - [ ] Saved items kept.
  - [ ] Withdrawn items not shown.
  - [ ] Installed items kept.
  - [ ] No line shown.
  - [ ] Nothing counted.
- **Test plan:** unit (withdraw the last item of a category), manual script (save an item, withdraw it, open the category).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a category that empties at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14702 A category the app has just created

- **Parent / sub-features:** child of MKT-14700, children MKT-14702.1 (the new category), MKT-14702.2 (the list), MKT-14702.3 (limits)
- **What it does:** Keeps a new category from showing as broken before any publisher has used it.
- **Rules and edge cases:**
  - 1. A category the app has just created opens with the same plain sentence as any empty category and the app never shows a different page.
  - 2. The app never puts an item in a new category on its own.
  - 3. The app shows the new category in the list of categories at once and the app never waits for its first item.
  - 4. The app never marks a new category as new.
  - 5. The app never orders categories with nothing in them at the end of the list, on the rule in MKT-8300.
  - 6. The app never shows a line about a new category.
  - 7. The app never removes a category that stays empty.
- **Data:** categories (id, name, created_at), migration 040.
- **API and events:** POST `/api/marketplace/categories`; emits `marketplace.category.created`.
- **UI:** the category page and the list; states: new and empty, first item added.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14700, MKT-8300.
- **Acceptance:**
  - [ ] Same empty page.
  - [ ] No item added automatically.
  - [ ] Listed at once.
  - [ ] No new mark.
  - [ ] Never removed for being empty.
- **Test plan:** unit (new category), handler test (create a category), manual script (open a new category).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a new category at commit 37105ab.
- **Arabic and RTL:** The name follows the page's direction and the app never reorders the list for a new name.

### MKT-14703 A reader who hides an empty category

- **Parent / sub-features:** child of MKT-14700, children MKT-14703.1 (the hide), MKT-14703.2 (the list), MKT-14703.3 (limits)
- **What it does:** Lets a reader keep a category they do not use out of the list, whether or not it has items.
- **Rules and edge cases:**
  - 1. A reader hides a category from the list and the app never shows it again in the list.
  - 2. The app never hides a category on its own and never hides one for being empty.
  - 3. A hidden category's page still opens from a link and the app never shows an error.
  - 4. The app keeps a hidden category's items in search results, on the rule in MKT-9400.
  - 5. The reader shows a hidden category again from the list's own control and the app never asks for a reason.
  - 6. The app never counts hidden categories.
  - 7. The app never shows a line after a category is hidden.
- **Data:** category_prefs.hidden per reader, migration 040.
- **API and events:** PATCH `/api/marketplace/categories/:id` with `hidden`.
- **UI:** the list of categories; states: shown, hidden.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14700, MKT-9400.
- **Acceptance:**
  - [ ] Hidden from the list.
  - [ ] Not hidden automatically.
  - [ ] Page still opens by link.
  - [ ] Items still in search.
  - [ ] No line shown.
- **Test plan:** unit (hidden flag), manual script (hide a category, open it by link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers hiding a category at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14704 What an empty category never does

- **Parent / sub-features:** child of MKT-14700, children MKT-14704.1 (no filler), MKT-14704.2 (no report), MKT-14704.3 (limits)
- **What it does:** Keeps an empty category honest and stops it being filled, ranked or reported on.
- **Rules and edge cases:**
  - 1. The app never fills an empty category with items from another category or with promoted items.
  - 2. The app never shows a publisher an empty category as an invitation.
  - 3. The app never reports an empty category and never counts it.
  - 4. The app never lowers an empty category in the list of categories.
  - 5. The app never shows a count of items beside a category name.
  - 6. The app never shows a message to a reader about a category with nothing in it.
  - 7. The help states in one sentence that a category can be empty.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14700, MKT-8300.
- **Acceptance:**
  - [ ] No filler.
  - [ ] Nothing reported.
  - [ ] Order kept.
  - [ ] No count shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no promotion path fills a category, manual script (open an empty category).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an empty category at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
