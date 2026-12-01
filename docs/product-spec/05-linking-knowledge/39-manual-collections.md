# 05.39 Manual collections of notes

Hand picked lists of notes, separate from saved queries and tags. A collection is ordered, can hold notes from many spaces the person can read, and never changes the notes.

Research: `../research/capacities-inventory-02-linking-graph-dates.md` (collections), `../research/obsidian-inventory-05-sync.md`, `../research/notion-inventory-03-templates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No collection object exists.

### KNW-520 [ ] Collection object

- **Parent / sub-features:** parent KNW-520. Children .1 name, .2 members, .3 order.
- **What it does:** A named ordered list of note ids.
- **Rules and edge cases:**
  1. A name is 1 to 80 characters and unique per owner.
  2. A collection holds up to 2000 notes.
  3. Order is stored per collection and drag to reorder.
  4. A note can be in many collections.
  5. Adding a note already present moves nothing and shows a note.
  6. Deleting a collection never deletes notes.
  7. A collection can have an icon and a description up to 300 characters.
  8. A private collection is visible to its owner only.
- **Data:** `collections(id, owner_id, name, icon, description)` and `collection_items(collection_id, note_id, position)`. New migration, number assigned at implementation.
- **API and events:** `/api/collections`.
- **UI:** a collections list.
- **Repo placement:** `packages/core/src/knowledge/collections.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Names unique per owner.
  - [ ] 2000 item cap.
  - [ ] Notes never deleted.
- **Test plan:** collection CRUD tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [x] rules 1 to 7 as built in a4/spec-05-collections: `packages/core/src/knowledge/collections.ts`, tables `page_collections` and `page_collection_items` (migration 291, named so they do not clash with share-channel collections), routes under `/api/collections`. Collections are per owner and workspace; rule 8 holds because another owner answers 404. [ ] no UI yet.
- **Arabic and RTL:** Order mirrors; names keep direction.

### KNW-521 [ ] Unreadable and removed notes

- **Parent / sub-features:** parent KNW-520. Children .1 hidden, .2 trash, .3 cleanup.
- **What it does:** Collections handle notes the person cannot read.
- **Rules and edge cases:**
  1. A note the person cannot read is hidden and counted as one line.
  2. A trashed note shows dimmed with a restore link for people who can restore it.
  3. A purged note is removed from all collections.
  4. Counts exclude hidden notes only for people without access.
  5. The owner sees a cleanup action listing removed items.
  6. Cleanup never runs automatically.
  7. A shared collection never exposes titles of notes a viewer cannot read.
  8. Item order is preserved after removals.
- **Data:** none new.
- **API and events:** `GET /api/collections/[id]`.
- **UI:** dimmed rows.
- **Repo placement:** `packages/core/src/knowledge/collection-access.ts` (new).
- **Dependencies:** KNW-520.
- **Acceptance:**
  - [ ] No title leaks.
  - [ ] Purge removes items.
  - [ ] Cleanup is manual.
- **Test plan:** access tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2, 5, 6, 7 and 8 in `viewCollection` and `GET /api/collections/[id]` (unreadable counted, never named; trashed shown with `trashed: true`; purged listed in `view.removed`; owner-only `POST .../cleanup`). [ ] rule 3 is not wired to a purge hook: a purged page shows up in `removed` and leaves on cleanup. [ ] no dimmed-row UI yet.
- **Arabic and RTL:** Dimmed text keeps contrast.

### KNW-522 [ ] Sharing a collection

- **Parent / sub-features:** parent KNW-520. Children .1 roles, .2 link, .3 revoke.
- **What it does:** A collection can be shared as a list.
- **Rules and edge cases:**
  1. Roles are view and edit the list; neither grants note access.
  2. Viewers see only notes they can already read.
  3. A link share shows the same filtered view.
  4. Revoking removes list access at once.
  5. Sharing is logged in the audit log (PGS-540).
  6. A shared collection shows its owner.
  7. Editors cannot delete the collection.
  8. Ownership transfers follow PGS-340.
- **Data:** `collection_shares`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/collections/[id]/share`.
- **UI:** a share dialog.
- **Repo placement:** `packages/core/src/knowledge/collection-share.ts` (new).
- **Dependencies:** KNW-520.
- **Acceptance:**
  - [ ] List role never grants note access.
  - [ ] Revoke is immediate.
  - [ ] Logged.
- **Test plan:** share tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

### KNW-523 [ ] Collections in the UI

- **Parent / sub-features:** parent KNW-520. Children .1 sidebar, .2 add, .3 keyboard.
- **What it does:** Where collections appear and how notes are added.
- **Rules and edge cases:**
  1. Collections list in the sidebar, in order, collapsible.
  2. Add to collection is in the note menu with a searchable picker.
  3. Drag a note onto a collection to add it.
  4. A note shows chips for its collections, up to 3 then a count.
  5. A collection page lists notes with a title, type and updated time.
  6. Keyboard: A in the picker adds, Delete removes the selected row.
  7. A collection can be a landing page.
  8. Empty collections show an empty state with one action.
- **Data:** none.
- **API and events:** none.
- **UI:** sidebar and picker.
- **Repo placement:** `apps/web/src/components/collections/*` (new).
- **Dependencies:** KNW-520.
- **Acceptance:**
  - [ ] Chips cap at 3.
  - [ ] Keyboard works.
  - [ ] Empty state is shown.
- **Test plan:** UI tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sidebar mirrors.

### KNW-524 [ ] Collections in export and graph

- **Parent / sub-features:** parent KNW-520. Children .1 export, .2 import, .3 graph.
- **What it does:** Collections survive export and are optional graph filters.
- **Rules and edge cases:**
  1. Export writes a collections file with names, order and note ids.
  2. Import recreates collections and skips missing notes with a report.
  3. Collections are not edges in the graph.
  4. The graph can filter to a collection.
  5. Plain markdown export lists a collection as an index note when chosen.
  6. Exports exclude notes the exporter cannot read.
  7. Import never merges into an existing collection of the same name without asking.
  8. Counts are in the import report.
- **Data:** none new.
- **API and events:** export routes.
- **UI:** export options.
- **Repo placement:** `packages/core/src/knowledge/collection-export.ts` (new).
- **Dependencies:** KNW-520.
- **Acceptance:**
  - [ ] No edges created.
  - [ ] Skipped notes reported.
  - [ ] No silent merge.
- **Test plan:** round trip test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Index note uses note direction.
