# 07.279 Design marketplace: a listing a reader finds in a collection they follow

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Following a category is MKT-16700, a collection with no items is MKT-21100, and collections live in `packages/db/src/repos/canvas.ts`.

### MKT-27900 A listing a reader finds in a collection they follow

- **Parent / sub-features:** child of MKT-16700, children MKT-27900.1 (the find), MKT-27900.2 (the user), MKT-27900.3 (limits)
- **What it does:** Shows a reader the new items a collection they follow has added, and never shows an item the collection removed.
- **Rules and edge cases:**
  - 1. A reader who follows a collection sees the items it adds, on the rule in MKT-16700.
  - 2. The app never shows an item a collection removed as one it still holds, on the rule in MKT-27904.
  - 3. A reader who opens a followed collection sees its own order, on the rule in MKT-27900.
  - 4. The app never reorders a collection's own items for the reader, on the rule in MKT-27904.
  - 5. A reader who follows a collection with no items sees a plain line, on the rule in MKT-21100.
  - 6. The app never counts a follow as a saved item, on the rule in MKT-27900.
  - 7. A reader who stops following a collection keeps their own saved items, on the rule in MKT-27901.
- **Data:** the collection's own items and the follow.
- **API and events:** none.
- **UI:** the collection page; states: followed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the collection's own items.
- **Dependencies:** MKT-16700.
- **Acceptance:**
  - [ ] New items shown.
  - [ ] Removed items not shown.
  - [ ] Order kept.
  - [ ] Empty collection line.
  - [ ] Saved items kept.
- **Test plan:** unit (follow path), manual script (follow a collection and add an item to it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a collection's own items at commit 37105ab and no rule covers following one.
- **Arabic and RTL:** A collection's own order stays as its owner set it, in either direction.

### MKT-27901 A collection a reader stops following

- **Parent / sub-features:** child of MKT-27900, children MKT-27901.1 (the unfollow), MKT-27901.2 (the user), MKT-27901.3 (limits)
- **What it does:** Stops a reader's own updates from a collection when they unfollow, and never removes the items they saved from it.
- **Rules and edge cases:**
  - 1. A reader who stops following sees no new items from it, on the rule in MKT-27900.
  - 2. The app never removes items the reader saved from a collection, on the rule in MKT-27904.
  - 3. A reader who stops following sees the collection without their own follow mark, on the rule in MKT-27901.
  - 4. The app never tells the collection's own owner who stopped following, on the rule in MKT-27901.
  - 5. A reader who follows again sees the items added since, on the rule in MKT-27900.
  - 6. The app never counts an unfollow as a removal of an item, on the rule in MKT-27901.
  - 7. A reader who stops following keeps any item they installed, on the rule in MKT-27900.
- **Data:** the follow and the reader's own saved items.
- **API and events:** none.
- **UI:** the collection page; states: unfollowed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the collection's own items.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] No new items.
  - [ ] Saved items kept.
  - [ ] Mark gone.
  - [ ] Nothing told to the owner.
  - [ ] Installed items kept.
- **Test plan:** unit (unfollow path), manual script (follow a collection, save an item, then unfollow).
- **Sources:** our design.
- **Baseline:** no rule covers a collection a reader stops following at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27902 A collection whose own item is withdrawn

- **Parent / sub-features:** child of MKT-27900, children MKT-27902.1 (the withdrawn), MKT-27902.2 (the user), MKT-27902.3 (limits)
- **What it does:** Takes a withdrawn item out of a followed collection's own list, and never leaves a reader clicking into a listing that is gone.
- **Rules and edge cases:**
  - 1. A withdrawn item leaves a collection's own list, on the rule in MKT-27900.
  - 2. The app never leaves a withdrawn item in a followed collection's list, on the rule in MKT-27904.
  - 3. A reader who followed the collection sees the item gone from it, on the rule in MKT-27902.
  - 4. The app never removes the item from a reader's own installed list because it left a collection, on the rule in MKT-27902.
  - 5. A reader who saved the item keeps their own saved entry with its own mark, on the rule in MKT-27900.
  - 6. The app never tells the reader why the item left the collection, on the rule in MKT-27904.
  - 7. A collection's own owner sees the gap where the item was, on the rule in MKT-27902.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** the collection page; states: item withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the collection's own items.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] Item gone from the collection.
  - [ ] Nothing clickable that is gone.
  - [ ] Installed list kept.
  - [ ] Saved entry kept.
  - [ ] Gap shown to the owner.
- **Test plan:** unit (withdrawn path), manual script (withdraw an item that sits in a collection).
- **Sources:** our design.
- **Baseline:** no rule covers a collection whose own item is withdrawn at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27903 A collection with two items of the same design

- **Parent / sub-features:** child of MKT-27900, children MKT-27903.1 (the pair), MKT-27903.2 (the user), MKT-27903.3 (limits)
- **What it does:** Shows two listings of the same design in a collection as two entries, and never merges them.
- **Rules and edge cases:**
  - 1. Two listings of one design sit as two entries, on the rule in MKT-27900.
  - 2. The app never merges two listings in a collection, on the rule in MKT-27904.
  - 3. A reader who reads the collection sees each listing's own publisher, on the rule in MKT-27903.
  - 4. The app never hides the second listing as a duplicate, on the rule in MKT-27903.
  - 5. A reader who installs one of them sees the other still listed, on the rule in MKT-27900.
  - 6. The app never counts the pair as one install, on the rule in MKT-27903.
  - 7. A collection's own owner who removes one keeps the other, on the rule in MKT-27900.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** the collection page; states: two listings of one design.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the collection's own items.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] Two entries.
  - [ ] Nothing merged.
  - [ ] Publishers named.
  - [ ] Other listing kept.
  - [ ] Two installs counted.
- **Test plan:** unit (pair path), manual script (put two listings of one design in a collection).
- **Sources:** our design.
- **Baseline:** no rule covers a collection with two items of the same design at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27904 What following a collection never changes

- **Parent / sub-features:** child of MKT-27900, children MKT-27904.1 (the limits), MKT-27904.2 (the user), MKT-27904.3 (limits)
- **What it does:** Keeps a follow a reader's own interest, and never a change to the collection, its owner's own order, or the reader's library.
- **Rules and edge cases:**
  - 1. A follow never changes the collection's own items or their order, on the rule in MKT-27900.
  - 2. A follow never changes the reader's own installed list, on the rule in MKT-27904.
  - 3. A follow never changes another reader's own follows, on the rule in MKT-27901.
  - 4. A follow never changes the collection's own owner's view of who follows, on the rule in MKT-27904.
  - 5. A follow never changes the item's own install count, on the rule in MKT-13200.
  - 6. A follow never changes the reader's own saved items, on the rule in MKT-27903.
  - 7. A follow never changes what a search finds for an item, on the rule in MKT-27904.
- **Data:** none.
- **API and events:** none.
- **UI:** the collection page; states: any follow.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the collection's own items.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] Collection kept.
  - [ ] Library kept.
  - [ ] Others' follows kept.
  - [ ] Counts kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (follow a collection and compare it and the library).
- **Sources:** our design.
- **Baseline:** no rule covers what following a collection never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
