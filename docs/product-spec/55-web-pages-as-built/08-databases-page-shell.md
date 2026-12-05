# 55.8 The databases page shell

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/databases/page.tsx` (4 lines, read in full), `apps/web/src/components/databases/DatabaseWorkspace.tsx` (867 lines, read at lines 1 to 780 and 780 to 867), `apps/web/src/lib/databases-api.ts` (read at lines 1 to 60), `apps/web/src/lib/database-view-drafts.ts` (83 lines) and `apps/web/src/lib/database-selection.ts` (43 lines) by their exports, plus the route header of `apps/web/src/server/handlers/databases/route.ts` and `workspaces/route.ts`.

Scope: this file is the page shell only. Folder 03 owns the database model, the view config, the query engine, the import and export contracts and every DBS id; those are cross-referenced, not restated. `DatabaseWorkspace` had zero mentions anywhere in the spec before this file.

Everything here comes from reading the code, not from a run. Statements that only a run can settle carry `[unverified]`.

### DBW-101 The shell, the workspace and collection resolution

- **Parent / sub-features:** area 55 as-built web pages. Children DBW-102 (views and layouts), DBW-103 (rows, paging, bulk and properties).
- **What it does:** `/databases` is the typed-collection workspace. It picks a workspace, then a collection, then a view, and renders rows through the view's layout. The page states its own scope: "Local workspace", "Typed collections and row pages. Local only, not shared or synced."
- **Rules and edge cases:**
  1. The page component is four lines that render `<DatabaseWorkspace />`; every rule below lives in that component.
  2. Workspaces come from `GET /api/workspaces`, which answers `{ workspaces }` from `listPageWorkspaces`. The initial scope is the workspace named in `localStorage` under `databases-active-workspace` when it still exists, else the first workspace, else empty.
  3. Choosing a workspace writes `databases-active-workspace`, clears the database, the collection list, the selected collection, the view, the offset and the search, then reads `GET /api/databases?workspaceId=` and selects the first collection.
  4. Both selects are inside one `fieldset disabled={busy}`, so any in-flight action freezes the whole header. Their labels are visible text ("Workspace", "Collection") and they also carry `aria-label` ("Database workspace", "Collection").
  5. New workspace and New collection both open a native `window.prompt` and post on a non-empty answer: `POST /api/workspaces` with `{ action: 'create', name }` and `POST /api/databases?workspaceId=` with `{ title }`. A cancelled prompt does nothing.
  6. The page state is not in the URL: the workspace, collection and view are component state plus the one localStorage key, so a collection cannot be linked to or reloaded from a URL. The one exception is the "Open collection page" link to `/p?pageId=`.
  7. Following that link carries the scope: a click capture on the `<main>` writes `pages-active-workspace` when the target anchor starts with `/p?pageId=`, so the pages surface opens in the same workspace. The page never changes the databases scope when following it.
  8. A load failure at any level sets one error string, rendered as a `role="alert"` paragraph at the top of the page; the page keeps rendering whatever it had, so a failed collection list leaves the previous list visible.
  9. With no collection selected the page shows one panel: "Choose or create a collection to begin."
  10. Several strings are translated through `createTranslator(locale)` (list layout name, timeline, chart and calendar titles, the bulk strings), while the header, the select labels, the buttons and the property panel are English literals.
- **Data:** `workspaces: { id, name }[]`, `collections: { id, title, pageId }[]`, `scope`, `id`.
- **API and events:** `GET /api/workspaces`, `POST /api/workspaces`, `GET /api/databases`, `POST /api/databases`. No events.
- **UI:** the header block, the error line, the workspace and collection fieldset, the import entry (`DatabaseImportNew`, folder 03's contract), and the collection section or the empty panel.
- **Repo placement:** `apps/web/app/databases/page.tsx`; `apps/web/src/components/databases/DatabaseWorkspace.tsx` (the two resolution effects, `carryPageScope`); `apps/web/src/server/handlers/workspaces/route.ts` and `databases/route.ts`.
- **Dependencies:** folder 03 for every DBS contract, `listPageWorkspaces`, `createPageWorkspace`, `listStoredDatabases`, `createStoredDatabase`.
- **Acceptance:**
  - [ ] A stored workspace id that still exists is restored; otherwise the first workspace is used.
  - [ ] Switching workspace resets the collection, the view, the offset and the search.
  - [ ] A cancelled prompt creates nothing.
  - [ ] Following "Open collection page" keeps the workspace.
- **Test plan:** component test with a mocked transport for the stored, missing and empty workspace cases and for a cancelled prompt; a click test for `carryPageScope`.
- **Sources:** repo verified at ada9df66: `apps/web/app/databases/page.tsx` (read in full), `apps/web/src/components/databases/DatabaseWorkspace.tsx` (lines 40 to 150, 240 to 340), `apps/web/src/server/handlers/workspaces/route.ts` (header and `GET`), `apps/web/src/server/handlers/databases/route.ts` (header).
- **Baseline:** `[x]` implemented: the shell, the resolution and the local-only statement ship. `[ ]` for any URL state or deep link into a collection.
- **Arabic and RTL:** the workspace name and the collection title render with `dir="auto"` where they are shown as a heading; the selects and buttons are English literals; the header and the fieldsets mirror through logical flow, and the page uses no physical left or right offset.

### DBW-102 Views, layouts and the unsaved view draft

- **Parent / sub-features:** DBW-101. Children: none.
- **What it does:** Each collection has named views; a view has a layout (table, board, list, timeline, chart, calendar) and a config the learner edits. Edits are kept as a local draft until they are saved or reset.
- **Rules and edge cases:**
  1. Selecting a collection reads `GET /api/databases/<id>?workspaceId=` for `{ database }`, then keeps the current view when it still exists and falls back to `defaultViewId`. A sequence counter drops a response for a superseded request.
  2. Rows for the view come from `POST /api/databases/<id>/query` with `{ viewId, config, offset, limit: 100, search, locale }`, where `locale` is `'ar'` when the interface locale starts with `ar` and `'en'` otherwise, and `config` is the draft's config when a draft exists, else the saved view's.
  3. The view bar is a `role="tablist"` labelled "Database views" with one `role="tab"` button per view and `aria-selected` on the current one. The buttons do not declare `aria-controls` and there is no `tabpanel` role on the content. `[unverified]` as an assistive-technology problem until tested.
  4. View actions post to `/api/databases/<id>/views`: add (prompted name, layout table), duplicate, rename (prompted, prefilled), update and delete. Update sends `databaseViewPayload`, which strips storage metadata to `{ id, name, layout, position, config }`.
  5. Delete view asks through `useConfirm` with "Delete this view?" and "Rows are kept.", and the button is disabled when the collection has only one view.
  6. The layout select converts the current view and, for a board, fills `groupBy` with the first live property whose type is select, checkbox or title. The six layouts are table, board, list, timeline, chart and calendar; list, timeline, chart and calendar labels come from the catalog.
  7. Editing a view config goes through `updateDraft`: the candidate is validated by `validateView`, then compared with the saved config by `sameConfig`. Equal configs delete the draft key and clear the draft; different configs store `{ version: 1, base, config, savedAt }` under `viewDraftKey(scope, id, viewId)` and mark the view modified.
  8. The draft is re-read on every load through `readViewDraft`, and `draftConflict` tells the settings panel whether the saved view moved underneath the draft. Saving posts the update and deletes the key; resetting deletes the key and clears the draft.
  9. The draft is per device and per view, so the same view edited on two devices keeps two independent drafts and neither is merged. `[unverified]` for the two-device case because there is no sync path for drafts.
  10. Timeline, chart and calendar render their own components with the effective config, the search term and a revision counter; timeline and calendar edits go through the bulk preview-then-commit path in DBW-103.
  11. Every successful action bumps `revision`, which is in the load effect's dependencies, so the view and the rows refetch after each write.
- **Data:** `database: DatabaseState | null`, `viewId`, `draft: ViewDraft | null`, `revision`, `result: QueryResult`.
- **API and events:** `GET /api/databases/<id>`, `POST /api/databases/<id>/query`, `POST /api/databases/<id>/views`. No events.
- **UI:** the view tablist, the view action fieldset, the layout select, `DatabaseViewSettings` with its modified and conflict flags, and the layout components.
- **Repo placement:** `apps/web/src/components/databases/DatabaseWorkspace.tsx` (the load effect, `viewAction`, `updateDraft`, the view bar); `apps/web/src/lib/database-view-drafts.ts`; `apps/web/src/lib/databases-api.ts` (`queryDatabaseDraft`, `databaseViewPayload`); `apps/web/src/components/databases/{DatabaseViewSettings,DatabaseTable,DatabaseTimeline,DatabaseChart,DatabaseCalendar}.tsx`.
- **Dependencies:** DBW-101, folder 03 (DBS view config, `validateView`, `sameConfig`), `readViewDraft`, `draftConflict`.
- **Acceptance:**
  - [ ] The current view survives a reload of the collection and falls back to the default when it is gone.
  - [ ] An edited config shows as modified and survives a reload until it is saved or reset.
  - [ ] Saving the draft clears the key and the modified flag.
  - [ ] Deleting the last view is impossible.
  - [ ] The tabs declare the panel they control. (Not implemented.)
- **Test plan:** component test with a mocked transport for the fallback view, a draft round trip and a conflict; a draft unit test for `sameConfig` and `draftConflict`.
- **Sources:** repo verified at ada9df66: `apps/web/src/components/databases/DatabaseWorkspace.tsx` (lines 120 to 190, 195 to 245, 340 to 470), `apps/web/src/lib/database-view-drafts.ts`, `apps/web/src/lib/databases-api.ts` (lines 1 to 60).
- **Baseline:** `[x]` implemented: views, the six layouts, the draft and the conflict flag ship. `[ ]` for `aria-controls` and for merging drafts across devices.
- **Arabic and RTL:** the query passes the interface locale so row text sorting and folding follow it; the view name input is not `dir="auto"`; the tab strip scrolls horizontally and mirrors with the container.

### DBW-103 Rows, the 100 row window, bulk actions, trash and properties

- **Parent / sub-features:** DBW-101, DBW-102. Children: none.
- **What it does:** The collection's rows render in the chosen layout with a search box, a 100 row window, selection, bulk actions, a trash panel and a properties panel.
- **Rules and edge cases:**
  1. Search is one input labelled "Search this collection" with `dir="auto"`; every keystroke resets the offset to 0 and refetches through the load effect.
  2. New row prompts for a title and posts `POST /api/databases/<id>/rows` with `{ title }`; a cancelled prompt creates nothing, and an empty string still posts because the check is `title !== null`.
  3. Paging is offset based with `limit: 100`: Previous rows steps back by 100 and is disabled at 0, Next rows uses `result.nextOffset` and is disabled when it is null, and the counter reads "<from> to <to> of <total>" with `dir="ltr"` so the numbers keep their order in a right-to-left layout.
  4. Row selection is a `RowSelection { ids, anchor }`; a plain toggle adds or removes one id, a range toggle extends from the anchor, and Select all in the table takes the visible rows only. `hiddenSelectedCount` reports how many selected rows are outside the current window, and a selection error shows the translated `database.bulk.limit` message.
  5. Selection is cleared when the scope, the collection or the view changes, and by Escape through a window keydown listener.
  6. Cell edits patch `POST /api/databases/<id>/rows/<rowId>` with `{ action: 'cell', propertyId, value }`; row trash calls `DELETE` on the same path and then reloads.
  7. Timeline and calendar writes use a two step plan: a preview `POST /api/databases/<id>/bulk` returns a fingerprint and the refused messages, the page asks for confirmation through `useConfirm` with the translated confirm label, and the commit repeats the request with the fingerprint. A refusal throws with the joined messages, and an `undoToken` comes back for the component's own undo.
  8. The bulk and trash panels (`DatabaseBulkActions`, `DatabaseTrash`) and the import and transfer panels (`DatabaseImportNew`, `DatabaseTransfer`) are their own components over the same routes; their contracts belong to folder 03, and the import undo run id is the one `DBS-314` names.
  9. Properties live in a collapsed `details` block: an add form (name up to 4096 characters, type from `PROPERTY_TYPES` without title) posting `{ action: 'add', name, type }`, and per property Rename, Trash or Restore, and Configure for select, multi select and number, which prompts for raw config JSON and posts it.
  10. Configure takes JSON typed by hand and parses it without a schema check in the page, so an invalid shape reaches the route and comes back as an error string in the page's alert line. `[unverified]` for how the route reports a bad config.
  11. The properties panel has no reorder control, no delete confirmation and no per-property visibility; visibility lives in the view settings, owned by folder 03.
- **Data:** `result: QueryResult`, `offset`, `search`, `selection`, `propertyName`, `propertyType`.
- **API and events:** `POST /api/databases/<id>/rows`, `PATCH` and `DELETE` on `/rows/<rowId>`, `POST /api/databases/<id>/bulk`, `POST /api/databases/<id>/properties`.
- **UI:** the search row, the bulk count line and clear-selection button, the table, the paging nav labelled "Row windows", the properties details block.
- **Repo placement:** `apps/web/src/components/databases/DatabaseWorkspace.tsx` (the search and row controls, the paging nav, the properties block); `apps/web/src/lib/database-selection.ts`; the row and bulk components.
- **Dependencies:** DBW-101, DBW-102, folder 03 (DBS rows, bulk plan, properties, `DBS-314` for import undo), `toggleRowSelection`, `selectVisibleRows`, `hiddenSelectedCount`.
- **Acceptance:**
  - [ ] Paging moves by 100 and the counter matches the window.
  - [ ] A range toggle extends from the anchor and Escape clears the selection.
  - [ ] The hidden-selection count is right when rows leave the window.
  - [ ] A timeline write shows its plan before committing and returns an undo token.
  - [ ] An empty row title is refused before the request. (Not implemented.)
- **Test plan:** component test with a mocked transport for paging, selection and the two step bulk commit; unit tests for `database-selection.ts` already cover the range and the hidden count; a properties round trip test.
- **Sources:** repo verified at ada9df66: `apps/web/src/components/databases/DatabaseWorkspace.tsx` (lines 470 to 560, 660 to 780, 780 to 867), `apps/web/src/lib/database-selection.ts`, `apps/web/src/lib/databases-api.ts`.
- **Baseline:** `[x]` implemented: rows, paging, selection, bulk, trash and properties ship. `[ ]` for property reorder and for refusing an empty title.
- **Arabic and RTL:** the search input and the collection heading are `dir="auto"`; the paging counter is forced `dir="ltr"`; bulk counts go through `Intl.NumberFormat(locale)`; the property names are rendered with `dir="auto"` and `break-all`.
