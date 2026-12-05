# 04.74 Error and state detail for inline databases, linked views and row pages

Per state and per error detail that deepens PGS-126, PGS-127, PGS-128 and PGS-129. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/anytype-inventory-02-queries-collections-views-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-126, 127, 128 and 129 give the main rules; conversion, refusal and orphan states are not written out.

### PGS-880 [ ] Inline and full page conversion

- **Parent / sub-features:** deepens PGS-126. Children .1 rules, .2 states, .3 errors.
- **What it does:** Inline to full page moves the database to a new child page and replaces the block with a link in one transaction, per PGS-126 rule 2.
- **Rules and edge cases:**
  1. Inline to full page moves the database to a new child page and replaces the block with a link in one transaction, per PGS-126 rule 2.
  2. Full page to inline needs a parent page and a root database is refused with the reason, per rule 3.
  3. A failed conversion leaves exactly one live copy and an error toast.
  4. Conversion is one undo entry.
  5. The new child page takes the database title.
  6. A title collision with a sibling is allowed.
  7. Links to the database keep working after conversion.
  8. A conversion on a locked page is refused with the locked notice.
- **Data:** none new.
- **API and events:** conversion endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/db-convert.ts` (new).
- **Dependencies:** PGS-126
- **Acceptance:**
  - [ ] One live copy always.
  - [ ] Root inline refused.
  - [ ] Failure keeps one copy.
- **Test plan:** conversion tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-881 [ ] Inline database limits and trash

- **Parent / sub-features:** deepens PGS-126. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page holds at most 20 inline databases and the 21st is refused with the count, per PGS-126 rule 6.
- **Rules and edge cases:**
  1. A page holds at most 20 inline databases and the 21st is refused with the count, per PGS-126 rule 6.
  2. Deleting a page with an inline database trashes the rows with it and restore brings both back, per rule 5.
  3. The outline lists an inline database as one entry with its title, per rule 7.
  4. A database page in the tree is a child of the page it was created in, per rule 1.
  5. Moving the page moves its inline databases.
  6. Duplicating the page copies the databases per PGS-005 rule 2.
  7. Purging the page purges the databases after the trash window.
  8. A restore when the parent is gone restores to Inbox.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/db-limits.ts` (new).
- **Dependencies:** PGS-126
- **Acceptance:**
  - [ ] 21st refused.
  - [ ] Restore brings rows back.
  - [ ] Outline one entry.
- **Test plan:** limit tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-882 [ ] Creation defaults

- **Parent / sub-features:** deepens PGS-127. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default properties are Name plus three empty ones the user names with a default table view, per PGS-127 rule 1.
- **Rules and edge cases:**
  1. The default properties are Name plus three empty ones the user names with a default table view, per PGS-127 rule 1.
  2. The database is placed at the caret block and the title is focused, per rule 2.
  3. The default view has empty sort and filter and says no rows yet with a row action, per rule 7.
  4. A same title in one page is allowed, per rule 6.
  5. Creation is one undo step that removes database and views together, per rule 5.
  6. An empty title becomes Untitled database.
  7. The three empty properties are text typed until renamed.
  8. Creation emits one event.
- **Data:** none new.
- **API and events:** database create.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/inline-db-create.ts` (new).
- **Dependencies:** PGS-127
- **Acceptance:**
  - [ ] Four columns by default.
  - [ ] Undo removes all.
  - [ ] Duplicate title allowed.
- **Test plan:** creation tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-883 [ ] Creation refusals and templates

- **Parent / sub-features:** deepens PGS-127. Children .1 rules, .2 states, .3 errors.
- **What it does:** Creating in a locked page is refused with the locked notice, per PGS-127 rule 3.
- **Rules and edge cases:**
  1. Creating in a locked page is refused with the locked notice, per PGS-127 rule 3.
  2. A template database carries its properties and views and a linked view in it is created with the link removed and a notice, per rule 4.
  3. Creation in a page the user cannot edit is refused.
  4. A creation failure leaves no database and keeps the caret.
  5. Creation offline queues and shows pending.
  6. A page at the 20 database limit refuses with the count.
  7. The slash command and the block menu use the same function.
  8. The notice for a removed link names the view.
- **Data:** none new.
- **API and events:** database create.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/inline-db-template.ts` (new).
- **Dependencies:** PGS-127
- **Acceptance:**
  - [ ] Locked refused.
  - [ ] Link removed with notice.
  - [ ] Same function both paths.
- **Test plan:** refusal tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-884 [ ] Linked view rules

- **Parent / sub-features:** deepens PGS-128. Children .1 rules, .2 states, .3 errors.
- **What it does:** A linked view stores the source id, view config and an optional relation filter and never copies rows, per PGS-128 rule 1.
- **Rules and edge cases:**
  1. A linked view stores the source id, view config and an optional relation filter and never copies rows, per PGS-128 rule 1.
  2. The relation filter option is named after the page, per rule 2.
  3. A cell edit writes to the source with the source permission check, per rule 3.
  4. A linked view cannot convert to inline and the action explains why, per rule 6.
  5. A source property deleted drops its filter with a warning chip.
  6. The view config is limited to 64 KB.
  7. A linked view of a source in another workspace is refused at insertion.
  8. The outline entry shows a link marker, per rule 7.
- **Data:** none new.
- **API and events:** linked view endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/linked-view.ts` (new).
- **Dependencies:** PGS-128
- **Acceptance:**
  - [ ] No rows copied.
  - [ ] Source permission applies.
  - [ ] Convert refused with reason.
- **Test plan:** linked tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-885 [ ] Linked view access and orphan states

- **Parent / sub-features:** deepens PGS-128. Children .1 rules, .2 states, .3 errors.
- **What it does:** A viewer who can read the host but not the source sees a locked block with no row data, per PGS-128 rule 4.
- **Rules and edge cases:**
  1. A viewer who can read the host but not the source sees a locked block with no row data, per PGS-128 rule 4.
  2. A deleted source shows source deleted with a remove action, per rule 5.
  3. A source in trash shows a trash state with restore for editors.
  4. A write denied by the source shows the reason and reverts the cell.
  5. A load failure shows retry and keeps the frame.
  6. The locked block never shows the source title.
  7. Restoring the source returns the view to normal on next open.
  8. The remove action deletes only the block.
- **Data:** none new.
- **API and events:** linked view endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/LinkedViewBlock.tsx` (new).
- **Dependencies:** PGS-128
- **Acceptance:**
  - [ ] Locked shows no rows.
  - [ ] Source deleted state.
  - [ ] Denied write reverts.
- **Test plan:** access tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-886 [ ] Row page rules

- **Parent / sub-features:** deepens PGS-129. Children .1 rules, .2 states, .3 errors.
- **What it does:** A row page has the database as parent and shows properties in configured order, per PGS-129 rule 1.
- **Rules and edge cases:**
  1. A row page has the database as parent and shows properties in configured order, per PGS-129 rule 1.
  2. The body is a normal block document with no row specific code, per rule 2.
  3. A row page renders when a property value is invalid with the property in error state, per rule 6.
  4. No icon or cover shows unless the database enables them, per rule 5.
  5. The title comes from the title property, per rule 3.
  6. A row with an empty title shows Untitled.
  7. Properties above the body use PGS-010 panel behavior.
  8. A row page never shows a property the viewer cannot read.
- **Data:** none new.
- **API and events:** row page endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/RowPage.tsx` (new).
- **Dependencies:** PGS-129
- **Acceptance:**
  - [ ] Invalid value does not fail page.
  - [ ] No cover by default.
  - [ ] Order follows database.
- **Test plan:** row tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-887 [ ] Row page search, delete and history

- **Parent / sub-features:** deepens PGS-129. Children .1 rules, .2 states, .3 errors.
- **What it does:** A row page appears in search, graph and backlinks only when the viewer can read the database, per PGS-129 rule 3.
- **Rules and edge cases:**
  1. A row page appears in search, graph and backlinks only when the viewer can read the database, per PGS-129 rule 3.
  2. Deleting from the page surface is the same action as deleting the row with the same restore path, per rule 4.
  3. History covers properties and body in one timeline, per rule 7.
  4. A history restore of a row restores both parts together.
  5. A row deleted while open shows the deleted state with restore.
  6. A row moved to another database keeps its body and maps properties by name.
  7. Search results show the database name as context.
  8. Trash lists the row with its database name.
- **Data:** none new.
- **API and events:** row page endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/row-history.ts` (new).
- **Dependencies:** PGS-129
- **Acceptance:**
  - [ ] One timeline.
  - [ ] Delete same as row delete.
  - [ ] Hidden when unreadable.
- **Test plan:** history tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
