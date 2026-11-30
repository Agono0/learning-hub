# 06.113 Page designer: a page list with many pages

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. A page's name in the list is DSG-10603; the page picker for a copied block is DSG-9402.

### DSG-11400 A list of two hundred pages

- **Parent / sub-features:** child of DSG-6000, children DSG-11400.1 (the list), DSG-11400.2 (finding one), DSG-11400.3 (limits)
- **What it does:** Keeps a long page list quick to open and quick to search.
- **Rules and edge cases:**
  - 1. The list draws its first twenty pages before anything else and fills in the rest as the user scrolls, with no placeholder rows.
  - 2. A search matches a page's name from its first letters and narrows as the user types, and the app never searches the words inside pages.
  - 3. A list of two hundred pages opens as quickly as one of ten, since only the rows in view are drawn.
  - 4. The app never pages the list behind a control and never asks the user to load more.
  - 5. The app never shows a count of pages at the top of the list.
  - 6. A row's height is the same at every position, so the list never jumps as the user scrolls.
  - 7. The list keeps its scroll place when a page is opened and the user comes back.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Twenty rows first.
  - [ ] Search by name.
  - [ ] Same speed at any size.
  - [ ] No load more.
  - [ ] Scroll place kept.
- **Test plan:** unit (list build with two hundred pages), device check of the scroll and the return.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer's page list draws every page it has and holds no search of its own.
- **Arabic and RTL:** The list mirrors and names read right to left.

### DSG-11401 A page list with collections

- **Parent / sub-features:** child of DSG-11400, children DSG-11401.1 (the groups), DSG-11401.2 (opening one), DSG-11401.3 (limits)
- **What it does:** Keeps a long list readable where some pages sit in a collection.
- **Rules and edge cases:**
  - 1. A collection draws as one row holding its name and the number of pages inside it, and its pages draw only when it is opened.
  - 2. Opening a collection shows its pages in their own order, on the rule the collection sets, and the app never sorts them by name.
  - 3. A page in a collection does not appear twice in the list, and the app never draws a copy of it at the top level.
  - 4. The app never expands a collection on its own and never opens the first one in the list.
  - 5. A collection with one page draws as a row, and the app never draws it as the page itself.
  - 6. The app never counts pages across collections and never shows a total.
  - 7. A collection that is opened keeps its place in the list when the user comes back from a page.
- **Data:** pages, collections.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11400.
- **Acceptance:**
  - [ ] Collection as one row.
  - [ ] Pages inside on open.
  - [ ] No page drawn twice.
  - [ ] Nothing expanded on its own.
  - [ ] Place kept on return.
- **Test plan:** unit (list with collections and loose pages), device check of a return.
- **Sources:** our design.
- **Baseline:** `[ ]` no collection view exists in the designer.
- **Arabic and RTL:** The list mirrors at both levels.

### DSG-11402 A page list on a phone

- **Parent / sub-features:** child of DSG-11400, children DSG-11402.1 (the rows), DSG-11402.2 (the search), DSG-11402.3 (limits)
- **What it does:** Keeps a long list usable on a phone without the keyboard covering it.
- **Rules and edge cases:**
  - 1. The list draws one row per page with the page's name, and the app never draws a preview of the page in the row.
  - 2. The search box stays at the top of the list as the user scrolls, and the app never hides it behind a control.
  - 3. Opening the keyboard on the search shrinks the list rather than covering the rows the user is reading.
  - 4. A row is at least the size of a fingertip, and the app never packs rows closer to fit more.
  - 5. The app never opens a page while the keyboard is open on the search.
  - 6. A page opened from the list returns to the list with the search's words still in the box.
  - 7. The app never scrolls the list sideways and never puts a row's parts in two columns.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list on a phone.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11400.
- **Acceptance:**
  - [ ] One row per page.
  - [ ] Search stays at the top.
  - [ ] Keyboard shrinks the list.
  - [ ] Fingertip rows.
  - [ ] Search words kept on return.
- **Test plan:** device check of the list with the keyboard open, and of a return.
- **Sources:** our design.
- **Baseline:** `[ ]` no page list search exists.
- **Arabic and RTL:** The box takes the direction it was typed in.

### DSG-11403 A page list that changes underneath

- **Parent / sub-features:** child of DSG-11400, children DSG-11403.1 (a new page), DSG-11403.2 (a rename), DSG-11403.3 (limits)
- **What it does:** Keeps the list steady when a page is made, renamed or archived while the user looks at it.
- **Rules and edge cases:**
  - 1. A page made on another device appears in the list at its place without the list jumping to the top.
  - 2. A page renamed elsewhere shows its new name, and the list keeps the row where it stood.
  - 3. A page archived elsewhere leaves the list, and the app never asks the user about the change.
  - 4. The app never reorders the whole list when one page changes and never scrolls the user to the changed row.
  - 5. A row that leaves while the user is about to press it does nothing, and the app never opens another page in its place.
  - 6. The app never tells the user that the list changed.
  - 7. The list's order follows the page's own rule and never the order changes arrive in.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11400.
- **Acceptance:**
  - [ ] New page appears in place.
  - [ ] Rename keeps the row.
  - [ ] Archived page leaves.
  - [ ] No jump on a press.
  - [ ] No notice of changes.
- **Test plan:** unit (list with a change arriving mid view), device check of a press on a leaving row.
- **Sources:** our design.
- **Baseline:** `[ ]` no live page list exists.
- **Arabic and RTL:** Direction follows the device.

### DSG-11404 What a long page list does not get

- **Parent / sub-features:** child of DSG-11400, children DSG-11404.1 (no sorting), DSG-11404.2 (no bulk), DSG-11404.3 (limits)
- **What it does:** Keeps the list from growing sorting, filtering and bulk actions.
- **Rules and edge cases:**
  - 1. The list offers no sorting control and keeps the page's own order, and it never sorts by name or by the day a page changed.
  - 2. The list offers no filter by share, by archive or by collection.
  - 3. The list holds no selection and no bulk action, so a user archives or deletes one page at a time.
  - 4. The app never shows a page's date, its block count or its owner in a row, on the rule in DSG-10603.
  - 5. The app never hides an archived page from the list's search, since archived pages live in their own list, on the rule in DSG-9603.
  - 6. No copy calls the list a library, a workspace or a dashboard.
  - 7. The help states in one sentence that the list shows pages in their order and searches their names.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11400.
- **Acceptance:**
  - [ ] No sorting.
  - [ ] No filters.
  - [ ] No bulk actions.
  - [ ] No dates or counts in a row.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the list's controls.
- **Sources:** our design.
- **Baseline:** `[ ]` no page list search exists.
- **Arabic and RTL:** The sentence is translated.
