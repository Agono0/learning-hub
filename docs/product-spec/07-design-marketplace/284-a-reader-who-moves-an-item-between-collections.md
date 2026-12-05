# 07.284 Design marketplace: a reader who moves an item between collections

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing found in a collection the reader follows is MKT-27900, collections and bundles are MKT-1500, and saved collections live in `packages/db/src/repos/canvas.ts`.

### MKT-28400 A reader who moves an item between collections

- **Parent / sub-features:** child of MKT-27900, children MKT-28400.1 (the move), MKT-28400.2 (the reader), MKT-28400.3 (limits)
- **What it does:** Moves a saved item from one of the reader's own collections to another, and never unsaves it on the way.
- **Rules and edge cases:**
  - 1. A moved item leaves the first collection and joins the second in one step, on the rule in MKT-1500.
  - 2. The app never unsaves an item through a move between collections, on the rule in MKT-28404.
  - 3. A reader who moves an item sees both collections with the change at once, on the rule in MKT-28400.
  - 4. The app never leaves the item in both collections after a move, on the rule in MKT-28404.
  - 5. A reader who moves an item the publisher withdrew sees it move as any other, on the rule in MKT-28400.
  - 6. The app never changes the item's own order in the second collection beyond its place, on the rule in MKT-28401.
  - 7. A reader who moves the item back sees it in its old place, on the rule in MKT-28400.
- **Data:** the reader's own collections.
- **API and events:** none.
- **UI:** the collection; states: item moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own collections.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] Leaves the first.
  - [ ] Joins the second.
  - [ ] Still saved.
  - [ ] Not in both.
  - [ ] Old place on move back.
- **Test plan:** unit (move path), manual script (move an item between two collections and check both).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the reader's own collections at commit 37105ab and no rule covers moving an item between them.
- **Arabic and RTL:** Collection names read in the reader's own direction, and item names in their own.

### MKT-28401 A move into a collection that is full

- **Parent / sub-features:** child of MKT-28400, children MKT-28401.1 (the full collection), MKT-28401.2 (the reader), MKT-28401.3 (limits)
- **What it does:** Says a collection is full before an item leaves the one it is in, and never leaves the item in neither.
- **Rules and edge cases:**
  - 1. A move into a full collection is refused before the item leaves its own, on the rule in MKT-28400.
  - 2. The app never leaves an item in no collection through a refused move, on the rule in MKT-28404.
  - 3. A reader who sees the refusal keeps the item where it was, on the rule in MKT-28401.
  - 4. The app never makes room by dropping another item, on the rule in MKT-28401.
  - 5. A reader who makes room and moves again sees the item arrive, on the rule in MKT-28400.
  - 6. The app never counts a refused move as a removal, on the rule in MKT-28404.
  - 7. A reader whose collection is nearly full sees how many places are left, on the rule in MKT-28401.
- **Data:** the reader's own collections.
- **API and events:** none.
- **UI:** the collection; states: collection full.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own collections.
- **Dependencies:** MKT-28400.
- **Acceptance:**
  - [ ] Refused before leaving.
  - [ ] Item still in its own.
  - [ ] Nothing dropped for room.
  - [ ] Move works after room.
  - [ ] Places left shown.
- **Test plan:** unit (full path), manual script (move an item into a collection at its limit).
- **Sources:** our design.
- **Baseline:** no rule covers a move into a collection that is full at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28402 A collection the reader shares after a move

- **Parent / sub-features:** child of MKT-28400, children MKT-28402.1 (the shared collection), MKT-28402.2 (the reader), MKT-28402.3 (limits)
- **What it does:** Shows people the reader shares a collection with the items that are in it now, and never shows them a moved item twice.
- **Rules and edge cases:**
  - 1. A shared collection shows the items in it now, on the rule in MKT-28400.
  - 2. The app never shows a moved item in both shared collections, on the rule in MKT-28404.
  - 3. A reader who moves an item into a shared collection sees it appear for the people there, on the rule in MKT-28402.
  - 4. The app never tells the people a collection was shared with about a move, on the rule in MKT-28402.
  - 5. A person looking at a shared collection sees the item's own name as the publisher wrote it, on the rule in MKT-9000.
  - 6. The app never shares a collection the reader has not shared, on the rule in MKT-28404.
  - 7. A reader who moves an item out of a shared collection sees it go for them too, on the rule in MKT-28400.
- **Data:** the reader's own collections and who they are shared with.
- **API and events:** none.
- **UI:** the shared collection; states: item moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own collections.
- **Dependencies:** MKT-28400.
- **Acceptance:**
  - [ ] Current items shown.
  - [ ] Not in both.
  - [ ] Appears for others.
  - [ ] No notice sent.
  - [ ] Leaves shared collections too.
- **Test plan:** unit (shared path), manual script (share two collections and move an item between them).
- **Sources:** our design.
- **Baseline:** no rule covers a collection the reader shares after a move at commit 37105ab.
- **Arabic and RTL:** Direction follows each name's own text.

### MKT-28403 A move of several items at once

- **Parent / sub-features:** child of MKT-28400, children MKT-28403.1 (the many), MKT-28403.2 (the reader), MKT-28403.3 (limits)
- **What it does:** Moves several picked items together, and never leaves half of them behind when one cannot move.
- **Rules and edge cases:**
  - 1. Several picked items move together in the order they sat, on the rule in MKT-28400.
  - 2. The app never moves half of a picked set when one item cannot move, on the rule in MKT-28404.
  - 3. A reader who moves several sees which ones could not move and why, on the rule in MKT-28403.
  - 4. The app never drops a picked item from the reader's own saved list through a move, on the rule in MKT-28403.
  - 5. A reader who moves ten items sees them in the second collection in their own order, on the rule in MKT-28400.
  - 6. The app never counts a many move as many separate moves in the reader's own history, on the rule in MKT-28404.
  - 7. A reader who undoes a many move sees all of them back, on the rule in MKT-28400.
- **Data:** the reader's own collections.
- **API and events:** none.
- **UI:** the collection; states: several picked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own collections.
- **Dependencies:** MKT-28400.
- **Acceptance:**
  - [ ] All move together.
  - [ ] Nothing half moved.
  - [ ] Refusals named.
  - [ ] Order kept.
  - [ ] One undo restores all.
- **Test plan:** unit (many path), manual script (pick ten items and move them into a collection near its limit).
- **Sources:** our design.
- **Baseline:** no rule covers a move of several items at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28404 What a move never changes

- **Parent / sub-features:** child of MKT-28400, children MKT-28404.1 (the limits), MKT-28404.2 (the reader), MKT-28404.3 (limits)
- **What it does:** Keeps a move a matter of which collection holds an item, and never a change to the item, its licence, or the reader's own account.
- **Rules and edge cases:**
  - 1. A move never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A move never changes the reader's own licence, on the rule in MKT-16200.
  - 3. A move never changes the item's own price, on the rule in MKT-6000.
  - 4. A move never changes the reader's own saved items, on the rule in MKT-28404.
  - 5. A move never changes another reader's own collections, on the rule in MKT-28404.
  - 6. A move never changes the publisher's own install count, on the rule in MKT-13200.
  - 7. A move never changes what a search finds for the item, on the rule in MKT-28404.
- **Data:** none.
- **API and events:** none.
- **UI:** the collection; states: any move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own collections.
- **Dependencies:** MKT-28400.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Price kept.
  - [ ] Other readers untouched.
  - [ ] Counts kept.
- **Test plan:** unit (no stored change beyond the collections), manual script (move an item and compare it and the reader's account).
- **Sources:** our design.
- **Baseline:** no rule covers what a move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
