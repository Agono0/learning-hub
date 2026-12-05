# 07.168 Design marketplace: a publisher's name change

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Who published an item is MKT-9000 and a publisher who left is MKT-13000. Publishers are read through `packages/db/src/repos/online.ts`.

### MKT-16800 A publisher's name change

- **Parent / sub-features:** child of MKT-9000, children MKT-16800.1 (the name), MKT-16800.2 (the items), MKT-16800.3 (limits)
- **What it does:** Shows a publisher's new name on their items without changing the items themselves.
- **Rules and edge cases:**
  - 1. A publisher who changes their name shows the new one on every item they published and the app never keeps the old one, on the rule in MKT-9000.
  - 2. The app keeps each item's own name and its install count and the app never changes them.
  - 3. The app never moves an item's place in search for a publisher's name, on the rule in MKT-9400.
  - 4. The app keeps the reader's follows on the publisher and the app never drops them, on the rule in MKT-14000.
  - 5. The app never shows a line about a name change on an item's page.
  - 6. The app never counts a name change as a new publisher.
  - 7. The app keeps the publisher's own address and the app never changes a link to their items.
- **Data:** publishers.name changed for one row.
- **API and events:** PATCH `/api/marketplace/publishers/:id` with `name`.
- **UI:** the item page and the publisher's list; states: old name, new name.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9000, MKT-14000, MKT-9400.
- **Acceptance:**
  - [ ] New name everywhere.
  - [ ] Items unchanged.
  - [ ] Search places kept.
  - [ ] Follows kept.
  - [ ] No line shown.
- **Test plan:** unit (publisher rename), manual script (rename a publisher and open their item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds publishers at commit 37105ab and no rule covers renaming one.
- **Arabic and RTL:** The new name follows the page's direction and the app never reorders a list for a name in another script.

### MKT-16801 A publisher's name that another publisher already uses

- **Parent / sub-features:** child of MKT-16800, children MKT-16801.1 (the name), MKT-16801.2 (the items), MKT-16801.3 (limits)
- **What it does:** Keeps two publishers from sharing one name, so a reader can tell their items apart.
- **Rules and edge cases:**
  - 1. A publisher cannot take a name another publisher already uses and the app never saves the change.
  - 2. The app says in one line that the name is taken and the app never shows an error screen.
  - 3. The app keeps the publisher's old name and their items while the change is refused.
  - 4. The app never merges two publishers to settle a name.
  - 5. The app never renames the other publisher to make room.
  - 6. The app never shows a line suggesting another name.
  - 7. The app never counts a refused change.
- **Data:** publishers.name unique.
- **API and events:** the rename endpoint refuses a taken name.
- **UI:** the publisher's own screen; states: saved, refused.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16800, MKT-9000.
- **Acceptance:**
  - [ ] Change refused.
  - [ ] One line shown.
  - [ ] Old name kept.
  - [ ] Publishers not merged.
  - [ ] Other publisher unchanged.
- **Test plan:** unit (duplicate name), manual script (rename a publisher to an existing name).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a duplicate publisher name at commit 37105ab.
- **Arabic and RTL:** The refusal line is translated.

### MKT-16802 A name change after a reader saved the item

- **Parent / sub-features:** child of MKT-16800, children MKT-16802.1 (the saved item), MKT-16802.2 (the list), MKT-16802.3 (limits)
- **What it does:** Keeps a reader's saved item and note right when its publisher renames.
- **Rules and edge cases:**
  - 1. A saved item whose publisher renamed stays saved with the new name and the app never removes it, on the rule in MKT-9500.
  - 2. The app keeps the reader's own note word for word and the app never rewrites a name inside it, on the rule in MKT-14200.
  - 3. The app keeps the item's place in the saved order, on the rule in MKT-16600.
  - 4. The app never shows the old and the new name together.
  - 5. The app never tells the reader that a publisher renamed.
  - 6. The app never counts a name change as an item update.
  - 7. The app keeps the item's install state as it was, on the rule in MKT-14400.
- **Data:** none.
- **API and events:** none.
- **UI:** the saved list; states: saved, renamed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16800, MKT-9500, MKT-14200.
- **Acceptance:**
  - [ ] Item still saved.
  - [ ] Note unchanged.
  - [ ] Place kept.
  - [ ] Not both names.
  - [ ] Install state kept.
- **Test plan:** unit (rename after a save), manual script (save an item, rename its publisher, open the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename after a save at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16803 A name change on a listing someone else copied

- **Parent / sub-features:** child of MKT-16800, children MKT-16803.1 (the copy), MKT-16803.2 (the words), MKT-16803.3 (limits)
- **What it does:** Keeps a copied listing's own credit to the publisher it copied from, after a rename.
- **Rules and edge cases:**
  - 1. A listing copied from another publisher keeps its credit to that publisher and the app never drops it for a rename, on the rule in MKT-10500.
  - 2. The app shows the new name in the credit and the app never keeps the old one there.
  - 3. The app never adds a credit where the copy had none.
  - 4. The app never changes the copied listing's own name for a rename.
  - 5. The app never counts a rename as a new copy.
  - 6. The app never tells the copied publisher that their name changed in someone's listing.
  - 7. The app keeps the licence line's own wording as the publisher wrote it, on the rule in MKT-9100.
- **Data:** listing credit by publisher id.
- **API and events:** none.
- **UI:** the item page; states: credit shown.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16800, MKT-10500, MKT-9100.
- **Acceptance:**
  - [ ] Credit kept.
  - [ ] New name shown.
  - [ ] No credit added.
  - [ ] Listing name kept.
  - [ ] No line shown.
- **Test plan:** unit (rename with a copy), manual script (copy a listing, rename the original publisher, open the copy).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename and a copied listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16804 What a name change never does

- **Parent / sub-features:** child of MKT-16800, children MKT-16804.1 (no item change), MKT-16804.2 (no report), MKT-16804.3 (limits)
- **What it does:** Keeps a name change from editing items, moving a publisher or telling readers.
- **Rules and edge cases:**
  - 1. A name change never edits an item, its screenshots or its licence, on the rule in MKT-2500.
  - 2. The app never changes a publisher's own address or their items' addresses.
  - 3. The app never reports a name change and never counts renames.
  - 4. The app never tells a reader or a follower that a publisher renamed.
  - 5. The app never keeps the old name as a second name a reader can search, on the rule in MKT-11300.
  - 6. The app never shows a line asking a publisher to keep their name.
  - 7. The help states in one sentence that a publisher's name shows on all their items.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16800, MKT-2500, MKT-11300.
- **Acceptance:**
  - [ ] Items unchanged.
  - [ ] Addresses unchanged.
  - [ ] Nothing reported.
  - [ ] Followers not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (rename a publisher and search for the old name).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a name change may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
