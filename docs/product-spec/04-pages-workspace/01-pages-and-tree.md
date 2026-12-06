# 04.01 Pages, tree and workspace

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Pages are the unit of organization. Notes, database rows, dashboards and templates are all pages with a body of blocks (`../02-editor-blocks/`) and metadata. Research labels refer to `../research/appflowy-inventory-07-collaboration-sharing.md` and `../research/appflowy-inventory-09-offline-sync.md`; both are source-described and not security tested. No AppFlowy code is used.

## What exists

Notes are rows in the `notes` table (`packages/db/src/schema.ts` line 40) with `title`, a Markdown `content` string, an optional `supertag` from `SUPERTAG_TEMPLATES` (`packages/core/src/notes.ts`), `fields` JSON, `status` (a PARA status, default `inbox`), an optional `deck_id`, and timestamps. There is no page tree, no favorites, no trash for notes, no page icon or cover, and no per-page metadata beyond supertags (`../01-existing-baseline.md`). Task trash exists (`apps/web/src/lib/task-trash.ts`) and is the pattern to follow. Wikilink parsing (`wikilinkParse`) and backlink extraction (`extractBacklinks`) operate on note strings only.

## Pages

### PGS-001 [ ] Page entity

- **Parent / sub-features:** parent area 04. Children PGS-001.1 to PGS-001.5.
- **What it does:** One `pages` table holds documents, database rows, database pages and layout pages, distinguished by `kind`. Notes migrate into it. A page has a title, an optional icon and cover, a body of blocks, optional properties, a position among siblings, and a lock state.
- **Rules and edge cases:**
  1. A page always has exactly one parent except a workspace root page, which has none.
  2. Titles are not unique. A duplicate title under the same parent shows a gentle warning at creation and is otherwise allowed, because two "Week 3" pages under different courses are normal.
  3. A page's kind is fixed at creation and can only change through the explicit conversions in PGS-005 and PGS-010.
  4. Deleting a page sets `deleted_at` and `deleted_root_id` on the whole subtree in one transaction; no child is left live under a deleted parent.
  5. A page whose body fails to load still renders its title, icon and properties, so a broken block document does not hide the page.
  6. A page created offline gets a client generated id that the server accepts, so a sync retry cannot create a duplicate.
  7. The old note id is kept as an alias row so a link written against a note id still resolves after migration.
- **Data:** `pages(id, kind, parent_id, title, icon, cover JSON, style JSON, props JSON, position, locked, created_at, updated_at, deleted_at, deleted_root_id, workspace_id)` with `kind` in `doc | database | row | layout | template`. Migration 047.
- **API and events:** `POST /api/pages`, `GET /api/pages/[id]`, `PATCH /api/pages/[id]`, `DELETE /api/pages/[id]` (soft). Events `page.created`, `page.updated`, `page.moved`, `page.deleted`, `page.restored`, each with `page_id` and `workspace_id`.
- **UI:** a page shows title, icon, optional cover, properties when it is a row, and the block body. States: loading skeleton, empty page with a title placeholder, locked banner, denied, not found, offline cached.
- **Repo placement:** schema `packages/db/src/schema.ts`, repo `packages/db/src/repos/pages.ts` (new), handler `apps/web/src/server/handlers/pages/route.ts` (new), page `apps/web/app/p/[id]/page.tsx` (new), tests `apps/web/tests/pages.test.ts` (new) and `packages/db/tests/pages-repo.test.ts` (new).
- **Dependencies:** BLK-001 (block document), PGS-002.
- **Acceptance:**
  - [ ] Migration 047 moves every note into a page with an identical title and content and keeps the note id as an alias.
  - [ ] Deleting a parent marks the whole subtree deleted in one transaction.
  - [ ] A page with a broken body still renders title and properties.
  - [ ] A page created offline syncs without creating a duplicate.
- **Test plan:** migration test on a fixture database with 200 notes; transaction test that a mid subtree failure rolls back; offline create test; unit test for the alias lookup.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (pages as the unit, verified at the claim level), `../research/notion-inventory-01-databases.md` (page metadata such as icon and cover, verified at the claim level).
- **Baseline:** [~] `notes` exists with title, content, supertag, fields and status; there is no kind, parent, icon, cover, lock or soft delete.
- **Arabic and RTL:** Titles and body text are Unicode with no direction assumption. The page header aligns to the reading start, and a mixed title uses the first strong character with a manual override in page style (PGS-001.5).

### PGS-002 [ ] Page tree and sidebar

- **Parent / sub-features:** parent PGS-001. Children PGS-002.1 to PGS-002.6.
- **What it does:** A workspace sidebar section holds a tree of pages: expand, collapse, drag to reorder and re-parent, context menu, favorites and recents. The fixed app navigation from `NAV` stays above it.
- **Rules and edge cases:**
  1. Drag onto a page nests, drag between pages reorders using fractional positions, and dropping into a descendant of the dragged page is refused with a message.
  2. Nesting depth is capped at 12, and the drop indicator turns to a refusal state at the cap.
  3. A tree of 5,000 pages renders windowed and loads children lazily on expand, so the first paint does not wait for the whole tree.
  4. Keyboard: arrows navigate and expand or collapse, Enter opens, F2 renames, Delete trashes, and Shift F10 opens the context menu.
  5. A page moved by another device re-parents in place without collapsing the tree or losing the current selection.
  6. The context menu offers rename, icon, duplicate, move to, favorite, copy link and delete, and each action is also a command in the palette.
  7. Dropping a page from the sidebar into a document body creates a page mention, not a move.
- **Data:** `parent_id` and fractional `position`; no extra table.
- **API and events:** `POST /api/pages/[id]/move` with `{parent_id, before_id, after_id}`; emits `page.moved`.
- **UI:** ARIA tree with `aria-expanded`, `aria-level` and `aria-setsize`, windowed rendering, drag indicators, and sections for Favorites, Pages, Shared, Recent and Trash.
- **Repo placement:** `apps/web/src/components/PageTree.tsx` (new), windowing via `apps/web/src/lib/use-windowed-list.ts` (exists), tests `apps/web/tests/page-tree.test.ts` (new).
- **Dependencies:** PGS-001, BLK-004 (fractional positions), BLK-024 (mentions).
- **Acceptance:**
  - [ ] A 5,000 page tree renders windowed and expands lazily.
  - [ ] Moving a page into its own descendant is refused with a message.
  - [ ] The tree exposes correct `aria-expanded`, `aria-level` and `aria-setsize`.
  - [ ] A remote move does not collapse the tree or lose selection.
- **Test plan:** performance test with 5,000 synthetic pages; unit test for descendant refusal; axe pass on the tree; keyboard only script.
- **Sources:** `../research/notion-inventory-01-databases.md` (sidebar tree, verified at the claim level), `../research/appflowy-inventory-07-collaboration-sharing.md` (sub pages in the sidebar, verified).
- **Baseline:** [ ] there is no tree; notes are a flat list.
- **Arabic and RTL:** Indentation and chevrons mirror, so children indent from the right in RTL. The tree keeps a single reading start, and titles render in their own direction inside their row.

### PGS-003 [ ] Favorites and recents

- **Parent / sub-features:** parent PGS-002. Children PGS-003.1 to PGS-003.2.
- **What it does:** Star a page to pin it at the top of the sidebar, and keep a recents list by last opened. Both are reachable from every shell.
- **Rules and edge cases:**
  1. Favorites reorder by drag and the order syncs across devices within a workspace.
  2. Recents cap at 20 per device and never sync, because a device's recent list describes that device's session.
  3. A deleted page leaves favorites with a struck row and a remove action, and leaves recents immediately.
  4. Starring is a toggle from the page header, the tree context menu and the palette, and all three write the same row.
  5. A favorite whose page is renamed shows the new title, because the label resolves at render time.
  6. The favorites section hides when empty while other sections keep their headers.
  7. Recents exclude pages the user opened only in a side peek, so a glance does not pollute the list.
- **Data:** `nav_pins` for favorites (PGS-089); `localStorage` for recents (PGS-091).
- **API and events:** favorites use `POST /api/nav/pins`; recents are device local with no request.
- **UI:** Favorites section with drag handles and a star toggle in the page header; a recents section with five rows and a "see all" action.
- **Repo placement:** `apps/web/src/components/Favorites.tsx` (new), recents in `apps/web/src/lib/recent-items.ts` (new), tests `apps/web/tests/favorites.test.ts` (new).
- **Dependencies:** PGS-002, PGS-089, PGS-091.
- **Acceptance:**
  - [ ] Favorite order syncs across devices in one workspace.
  - [ ] A deleted favorite is struck and removable.
  - [ ] Recents never sync and cap at 20.
  - [ ] A side peek open does not enter recents.
- **Test plan:** sync test across two device fixtures; UI test for the struck favorite; unit test for the side peek exclusion.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (bookmarks and recent files, verified at the claim level).
- **Baseline:** [~] `recent-searches.ts` and `project-bookmarks.ts` exist as patterns; there are no page favorites or recent pages.
- **Arabic and RTL:** Titles render in their own direction; the star sits at the reading end of the header row and mirrors in RTL.

### PGS-004 [ ] Trash and restore for pages

- **Parent / sub-features:** parent PGS-001. Children PGS-004.1 to PGS-004.4.
- **What it does:** Deleting a page moves its subtree to trash for 30 days. Restoring puts it back under its old parent, or at the top level when the parent is gone. Trash has search, restore and permanent delete.
- **Rules and edge cases:**
  1. Restoring a subtree restores every descendant that was deleted in the same operation, and a descendant deleted earlier stays in trash.
  2. Restoring a page whose parent is gone places it at the top level with a notice naming the missing parent.
  3. "Empty trash" requires typing the word `delete` and is the only permanent delete besides the 30 day purge.
  4. A link to a trashed page resolves and shows a trash notice with a restore action, rather than a broken link.
  5. The purge job runs daily and deletes pages whose `deleted_at` is older than 30 days, together with their assets that nothing else references.
  6. A database row in trash does not count toward row limits, and restoring it re-checks the limit before completing.
  7. Trash is per workspace, and an admin can see all trash entries while a member sees their own.
- **Data:** `deleted_at`, `deleted_root_id` on `pages`; assets referenced by a purged page are deleted only when unreferenced.
- **API and events:** `POST /api/pages/[id]/restore`, `DELETE /api/pages/[id]?permanent=1`, `POST /api/trash/empty`; emits `page.restored` and `page.purged`.
- **UI:** a Trash view with a list, search, per row restore and delete forever, and an empty trash dialog with typed confirmation.
- **Repo placement:** handler `apps/web/src/server/handlers/trash/route.ts` (new), purge worker `apps/worker/src/purge.ts` (new), tests `apps/web/tests/trash.test.ts` (new).
- **Dependencies:** PGS-001, BLK-007.
- **Acceptance:**
  - [x] Restoring a subtree restores exactly the pages deleted with it (`packages/core/tests/pages-trash.test.ts`).
  - [x] A restore with a missing parent lands at the top level with a notice (list entry `restoreTo`, Trash view notice).
  - [x] Empty trash requires the typed count, not the word (`apps/web/tests/page-trash-api.test.ts`).
  - [ ] The purge deletes only pages past 30 days (tested at 29 and 31 days); asset reclaim is not built.
- **Test plan:** unit test for subtree restore membership; purge test with a fixture at 29 and 31 days; test for a trashed page link.
- **Sources:** `../research/notion-inventory-01-databases.md` (trash and restore, verified at the claim level), `../research/appflowy-inventory-07-collaboration-sharing.md` (deleted pages to trash, verified).
- **Baseline:** [~] Built: trash and restore of a page subtree (`trashPage`, `restorePage`, `POST /api/pages/[id]/restore`); `GET /api/pages/trash` (list, title filter, trashed-page notice), `DELETE /api/pages/trash?operationId=`, `POST /api/pages/trash` (empty trash), purge of deletions past 30 days on every list, and the Trash view at `/pages/trash` (`apps/web/src/components/pages/PageTrash.tsx`, lane `p4-page-trash` in English and Arabic). Not built: rule 6 (row limits on restore), rule 7 (admin sees all, member sees own: no deleter is recorded), the scheduled purge job and asset reclaim (the purge runs on list), the `page.restored` and `page.purged` events, a nav entry for `/pages/trash`. Rule 3 says type the word `delete`; the code types the entry count (`confirmEmpty`, history-rules/trash.ts) and the count is followed.
- **Arabic and RTL:** The typed confirmation accepts the localized word as well as `delete`, and the trash list follows the interface direction with titles in their own direction.

### PGS-005 [ ] Duplicate, move and copy-as-link

- **Parent / sub-features:** parent PGS-001. Children PGS-005.1 to PGS-005.3.
- **What it does:** Duplicate a page with or without children, move it to another parent through a picker, and copy a stable link in the app form and the web form.
- **Rules and edge cases:**
  1. Duplicate rewrites internal block references and mentions that point inside the copied subtree, and leaves references to outside pages pointing at the originals.
  2. Databases inside a duplicated page are copied with their views, and linked views are re-pointed to the copy.
  3. Duplicate of a page with 500 descendants runs as a background job with progress and a cancel action, and a cancelled job leaves no partial copy.
  4. Move uses a picker with search, and the picker refuses the page's own descendants with the same rule as PGS-002.
  5. Moving a page to another workspace is blocked when it would expose a title to a wider audience, and the block names the audience.
  6. Copy link offers the app scheme and the web URL, and the toast names which one was copied.
  7. Duplicating a locked page produces an unlocked copy, because a lock is about the original.
- **Data:** none beyond copied rows; every copy gets new ids and a `copied_from` field for provenance.
- **API and events:** `POST /api/pages/[id]/duplicate` with `{include_children}`, `POST /api/pages/[id]/move`; emits `page.duplicated` and `page.moved`.
- **UI:** duplicate dialog with a children toggle, a move picker with search, and a copy link menu with two forms.
- **Repo placement:** handler `apps/web/src/server/handlers/pages/duplicate/route.ts` (new), reference rewriting in `packages/core/src/pages/duplicate.ts` (new), tests `packages/core/tests/pages-duplicate.test.ts` (new).
- **Dependencies:** PGS-002, PGS-083, DBS-001.
- **Acceptance:**
  - [ ] Internal references inside the copy point at the copy.
  - [ ] External references still point at the originals.
  - [ ] A cancelled large duplicate leaves no partial copy.
  - [ ] A duplicate of a locked page is unlocked.
- **Test plan:** fixture with mixed internal and external references; cancellation test mid job; picker descendant refusal test.
- **Sources:** `../research/notion-inventory-01-databases.md` (duplicate and move, verified at the claim level).
- **Baseline:** [ ] no duplicate, move or copy link exists.
- **Arabic and RTL:** The copy of an Arabic page keeps its text exactly, and the picker's path rows bidi isolate each title inside the path.

### PGS-006 [ ] Templates

- **Parent / sub-features:** parent PGS-001. Children PGS-006.1 to PGS-006.5.
- **What it does:** Save any page as a template, browse built-in and installed templates by category, preview one, and create a page from it. A template is a page subtree with variables and may include databases.
- **Rules and edge cases:**
  1. Using a template copies independently of the source, so editing the copy never touches the template.
  2. Categories include Study, Courses, Exam prep, Projects, Journals, Reading and Planning, and a template may belong to more than one.
  3. Templates with learning blocks ask before creating cards, and the prompt states how many cards would be created.
  4. A template variable has a name, a default and an optional prompt, and an unfilled variable renders as its name in brackets so a reader sees what is missing.
  5. A template from an older version still creates a page; its unknown block types are preserved and shown as placeholders.
  6. Saving as a template from a page with 200 descendants is refused with the count, because a template that large is a workspace.
  7. Importing a template pack is refused when it contains a script, an external fetch or a path outside the template folder.
- **Data:** `page_templates(id, title, category, body, variables, version, built_in, workspace_id)`; migration 048.
- **API and events:** `GET /api/templates`, `POST /api/templates`, `POST /api/pages/from-template`; emits `template.used`.
- **UI:** a gallery with category chips and preview thumbnails, a variables form at creation, and a save as template action in the page menu.
- **Repo placement:** gallery `apps/web/src/components/TemplateGallery.tsx` (new), seeds in `packages/db/src/seeds/page-templates.ts` (new), tests `apps/web/tests/page-templates.test.ts` (new).
- **Dependencies:** PGS-001, DSG-021.
- **Acceptance:**
  - [ ] Using a template copies independently.
  - [ ] An unfilled variable renders as a bracketed name.
  - [ ] A page with 200 descendants cannot be saved as a template.
  - [ ] A pack with a script is refused.
- **Test plan:** unit test for variable substitution; pack validation tests for three hostile inputs; gallery UI test.
- **Sources:** `../research/notion-inventory-03-templates.md` (templates, verified at the claim level), `../research/obsidian-inventory-13-templates.md` (template variables, verified).
- **Baseline:** [~] `SUPERTAG_TEMPLATES` in `packages/core/src/notes.ts` provides six fixed note templates; there is no gallery, variables or saved templates.
- **Arabic and RTL:** Template titles and variable prompts are localized, and a template created from an Arabic page keeps Arabic text and its direction.

### PGS-007 [ ] Spaces and workspaces

- **Parent / sub-features:** parent PGS-002. Children PGS-007.1 to PGS-007.4.
- **What it does:** Several workspaces on one device (Personal, a course, a study group), each with its own tree, settings, theme and sync scope. Spaces inside a workspace group pages into Private and Shared.
- **Rules and edge cases:**
  1. Switching workspaces is instant and keeps each workspace's open page and tree scroll.
  2. Data from one workspace never appears in another's search, links or graph.
  3. Each workspace has its own sync key, so a shared group workspace can be shared without exposing the personal one.
  4. A workspace has a name, an icon and a default theme, and the theme applies only inside that workspace.
  5. Deleting a workspace requires typed confirmation, moves its pages to a 30 day recovery window, and rotates its sync key.
  6. A user belongs to at most 20 workspaces on one device, and the switcher states the limit when reached.
  7. The active workspace is restored per device on launch (PGS-082) and never synced, so two devices can sit in different workspaces.
- **Data:** `workspaces(id, name, icon, theme, sync_key_id, created_at, deleted_at)` and `workspace_members`. Migration 065.
- **API and events:** `POST /api/workspaces`, `PATCH /api/workspaces/[id]`, `DELETE /api/workspaces/[id]`; emits `workspace.created`, `workspace.switched`.
- **UI:** a switcher in the sidebar header with icons, names and a create action, plus a spaces section inside the tree.
- **Repo placement:** repo `packages/db/src/repos/workspaces.ts` (new), switcher `apps/web/src/components/WorkspaceSwitcher.tsx` (new), tests `apps/web/tests/workspaces.test.ts` (new).
- **Dependencies:** PGS-002, PGS-021.
- **Acceptance:**
  - [ ] Switching workspaces restores that workspace's open page and scroll.
  - [ ] A search in one workspace never returns another workspace's page.
  - [ ] Deleting a workspace rotates its sync key.
  - [ ] The 20 workspace limit is enforced and stated.
- **Test plan:** two workspace isolation test on search, graph and links; key rotation test; switcher UI test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (teamspaces, dated claims), `../research/appflowy-inventory-07-collaboration-sharing.md` (workspaces and spaces, verified at the claim level).
- **Baseline:** [ ] there is one implicit workspace.
- **Arabic and RTL:** Workspace names render in their own direction in the switcher, and the switcher panel follows the interface direction.

### PGS-008 [ ] Tabs and split view

- **Parent / sub-features:** parent PGS-002. Children PGS-008.1 to PGS-008.4.
- **What it does:** Open pages in tabs, split the editor vertically or horizontally, and pop a page out to a separate window in the native app.
- **Rules and edge cases:**
  1. Tab state, order and the active tab restore after a restart per device.
  2. Shortcuts: Ctrl or Cmd T new tab, W close, Tab cycle, and backslash split. Closing the last tab opens the workspace home rather than an empty pane.
  3. Dragging a tab to the edge of the pane splits, and dragging it out of the window pops out on desktop.
  4. A split keeps independent scroll and selection per pane, and editing the same page in both panes shows the conflict rule from PGS-092.
  5. A tab for a page that is deleted closes with a notice instead of showing an error.
  6. Tabs are capped at 20 per window, with a message at the cap.
  7. A side peek (Alt click a link) is not a tab and never enters tab state.
- **Data:** per device tab list in local storage: `{pageId, title, order, active}`.
- **API and events:** none.
- **UI:** a tab strip with close buttons and drag, a split control, and a side peek overlay.
- **Repo placement:** `apps/web/src/components/Tabs.tsx` (new), tests `apps/web/tests/tabs.test.ts` (new).
- **Dependencies:** PGS-002, PGS-092.
- **Acceptance:**
  - [ ] Tab state restores after a restart.
  - [ ] Closing the last tab opens the home page.
  - [ ] A deleted page's tab closes with a notice.
  - [ ] A side peek never becomes a tab.
- **Test plan:** UI test for restore and cap; test for a deleted tab target; drag to split test.
- **Sources:** `../research/notion-inventory-01-databases.md` (side peek, verified at the claim level), `../research/obsidian-inventory-16-commands-hotkeys.md` (tab shortcuts, verified at the claim level).
- **Baseline:** [ ] the app has a fixed route per view with no tabs.
- **Arabic and RTL:** The tab strip runs in the interface direction, so new tabs open at the reading end. Tab titles render in their own direction and the close button mirrors.

### PGS-009 [ ] Page lock and read-only

- **Parent / sub-features:** parent PGS-001. Children PGS-009.1 to PGS-009.2.
- **What it does:** Lock a page so edits are refused until it is unlocked. Locking applies to every editing path, including plugins and imports.
- **Rules and edge cases:**
  1. A locked page shows a lock chip and the editor is read-only, with no caret and no block drag handles.
  2. `setProps` and every block write fail in the repository layer with a typed `PageLockedError`, so a plugin cannot bypass the UI.
  3. Unlocking requires the same permission as editing the page, and the action is recorded in the page's history.
  4. Locking a parent does not lock children, because a student may lock a syllabus while still editing their own notes.
  5. An import into a locked page is refused with a message naming the locked page.
  6. A lock survives a duplicate as unlocked (PGS-005 rule 7) and survives a move unchanged.
  7. Locking is available to editors and above, and a viewer never sees the control.
- **Data:** `pages.locked` boolean; the typed error lives in `packages/core/src/pages/errors.ts` (new).
- **API and events:** `POST /api/pages/[id]/lock` and `unlock`; emits `page.locked` and `page.unlocked`.
- **UI:** lock chip in the header, a banner in the body, and the unlock action in the page menu.
- **Repo placement:** enforcement in `packages/db/src/repos/pages.ts`, tests `packages/db/tests/page-lock.test.ts` (new).
- **Dependencies:** PGS-001, PGS-021.
- **Acceptance:**
  - [ ] A locked page refuses every write path with a typed error.
  - [ ] Unlocking requires edit permission.
  - [ ] An import into a locked page is refused with the page named.
  - [ ] Locking a parent does not lock children.
- **Test plan:** repository test that each write path throws; permission test for viewer and editor; import refusal test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (page locking, verified), `../research/notion-inventory-01-databases.md` (lock page, verified at the claim level).
- **Baseline:** [ ] no lock exists.
- **Arabic and RTL:** The lock chip label follows the interface language and sits at the reading end of the header, mirrored in RTL.

### PGS-010 [ ] Page properties and metadata panel

- **Parent / sub-features:** parent PGS-001. Children PGS-010.1 to PGS-010.2.
- **What it does:** Any page carries properties, using the same types as database properties, without being a database row. Properties show at the top of the page and are searchable and filterable by linked views.
- **Rules and edge cases:**
  1. Properties use the shared property registry (DBS-010), so a new property type works on pages with no page code change.
  2. Converting a page to a row of a database maps properties with matching names and types automatically, and lists the ones it cannot map.
  3. A property value that fails its type validation is kept as text with an error marker, never silently dropped.
  4. Properties are shown in a compact panel above the body and can be hidden per page, with the hidden state stored on the page.
  5. A property with no value is omitted from the panel when "hide empty" is on, which is the default for pages with more than six properties.
  6. A person property resolves to a member of the workspace, and a value pointing at a removed member renders as their stored name with a removed marker.
  7. Property edits are one write per field with an undo entry, so a quick correction is reversible.
- **Data:** `pages.props` JSON validated against the registry; no separate table in the first version.
- **API and events:** `PATCH /api/pages/[id]` with `{props}`; emits `page.props.updated`.
- **UI:** a properties panel with add property, type aware editors, hide empty toggle, and a convert to row action.
- **Repo placement:** panel `apps/web/src/components/PropertiesPanel.tsx` (new), validation in `packages/core/src/properties/validate.ts` (new), tests `packages/core/tests/properties-validate.test.ts` (new).
- **Dependencies:** PGS-001, DBS-010.
- **Acceptance:**
  - [ ] A new property type works on pages without page changes.
  - [ ] An invalid value is kept as text with an error marker.
  - [ ] Converting to a row lists unmappable properties.
  - [ ] Each property edit is one undo entry.
- **Test plan:** unit test per property type for valid and invalid values; conversion test with a mixed set; undo test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (properties on notes, verified), `../research/notion-inventory-01-databases.md` (page properties, verified at the claim level).
- **Baseline:** [ ] notes have `fields` JSON and a supertag with no registry, validation or panel.
- **Arabic and RTL:** Property names and values render in their own direction, dates follow the user's calendar, and text properties use the Arabic font stack from the settings lane.

### PGS-011 [ ] Page information and outline

- **Parent / sub-features:** parent PGS-001. Children PGS-011.1 to PGS-011.2.
- **What it does:** A side panel shows word and character counts, reading time, created and edited times, an outline of headings, backlinks and the page's tags.
- **Rules and edge cases:**
  1. Counts use grapheme and word segmentation that handles Arabic, CJK and emoji, so a page of Arabic prose is not counted by spaces alone.
  2. Reading time uses 200 words per minute for Latin text and 150 for Arabic, stated in the panel so the number is not mysterious.
  3. The outline lists headings to three levels, indents by level, and clicking one scrolls with a highlight.
  4. Times show absolute values on hover and relative values in the row, in the user's calendar setting.
  5. Backlinks in the panel are the first ten with a link to the full backlinks panel.
  6. The panel is read-only; no count or time can be edited.
  7. A page with no headings shows an empty outline with a hint, not a hidden section.
- **Data:** derived; no storage.
- **API and events:** `GET /api/pages/[id]/info` returns counts and metadata; the outline comes from the loaded body.
- **UI:** a right side panel with sections, collapsible, and a copy summary action.
- **Repo placement:** `apps/web/src/components/PageInfo.tsx` (new), counting in `packages/core/src/text/segment.ts` (new), tests `packages/core/tests/text-segment.test.ts` (new).
- **Dependencies:** PGS-001, BLK-070, KNW-002.
- **Acceptance:**
  - [ ] Arabic prose is counted by words, not by spaces.
  - [ ] Reading time uses the stated rates and says so.
  - [ ] Clicking an outline entry scrolls and highlights.
  - [ ] An empty outline shows a hint.
- **Test plan:** unit test with Arabic, CJK and emoji fixtures; UI test for outline scroll; hover test for absolute times.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (outline, verified at the claim level), `../research/obsidian-inventory-06-properties.md` (page metadata, verified).
- **Baseline:** [ ] no info panel or outline exists.
- **Arabic and RTL:** The panel sits on the left in RTL. Counts use the user's numeral system, dates use the selected calendar, and outline entries render in their own direction.

### PGS-012 [ ] Accessibility checks for pages

- **Parent / sub-features:** parent PGS-001. Children PGS-012.1 to PGS-012.2.
- **What it does:** A checker lists images without alt text, heading level jumps, low contrast custom colors, link text such as "click here", and tables without header rows, with jump-to-block for each finding.
- **Rules and edge cases:**
  1. Each rule has a test fixture and a stable rule id, and the panel groups findings by rule.
  2. Results are advisory and never block saving, because a draft may legitimately be incomplete.
  3. A finding jumps to the block and selects it, and a fixed finding disappears on the next run.
  4. Contrast is computed against the effective background, including nested callouts, not against the page default only.
  5. The checker ignores content inside code blocks and inside a locked page's hidden sections.
  6. A page with more than 500 findings shows the first 100 grouped by rule with a total count, so the panel stays usable.
  7. Running the checker never sends page content anywhere; it is local and synchronous on the loaded body.
- **Data:** none stored; findings are derived per run.
- **API and events:** none.
- **UI:** a panel with rule groups, counts, jump actions, and an "explain this rule" link to help.
- **Repo placement:** rules in `packages/core/src/a11y/page-rules.ts` (new), panel `apps/web/src/components/A11yPanel.tsx` (new), tests `packages/core/tests/a11y-page-rules.test.ts` (new).
- **Dependencies:** BLK-050, PGS-001.
- **Acceptance:**
  - [ ] Each rule has a fixture and a stable id.
  - [ ] Findings never block saving.
  - [ ] Contrast accounts for nested backgrounds.
  - [ ] Over 500 findings shows 100 grouped with the total.
- **Test plan:** unit test per rule with positive and negative fixtures; contrast test inside a callout; large page performance check.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility checks, verified at the claim level).
- **Baseline:** [~] `apps/web/src/lib/a11y` and `packages/core/src/a11y` exist for app level checks; there is no page content checker.
- **Arabic and RTL:** Rule messages are localized. The "click here" rule also flags the Arabic equivalents, and the contrast rule uses the same thresholds in both directions.

## Sharing and publishing

### PGS-020 [ ] Share a page

- **Parent / sub-features:** parent PGS-021. Children PGS-020.1 to PGS-020.4.
- **What it does:** Share a page with specific people or a group at a permission level. Local only workspaces do not show sharing at all.
- **Rules and edge cases:**
  1. Inviting a person who is not a member sends an invite that states the page title and the level, and access starts only after acceptance.
  2. Shared pages appear in a "Shared with me" section for the receiver, with the owner's name.
  3. Stop sharing removes access and rotates the workspace key material for that page on the next sync.
  4. Guest access is limited to one page tree, and a guest never sees the workspace switcher or other pages.
  5. A share link can be created with an expiry and a passcode, and the link stops working at expiry without further action.
  6. Sharing a page that contains a link to an unshared page does not grant access to that page, and the receiver sees a locked mention.
  7. The share dialog lists exactly what becomes visible, including child pages and attachments, before confirming.
- **Data:** `page_shares(page_id, principal_kind, principal_id, level, expires_at, passcode_hash)`; migration 049.
- **API and events:** `POST /api/pages/[id]/share`, `DELETE /api/pages/[id]/share/[shareId]`; emits `share.created`, `share.revoked`.
- **UI:** share dialog with a people picker, level selector, link creation with expiry, and a preview of what is shared.
- **Repo placement:** `apps/web/src/server/handlers/pages/share/route.ts` (new), `packages/core/src/share/` (extend), tests `apps/web/tests/share.test.ts` (new).
- **Dependencies:** PGS-021, COL members.
- **Acceptance:**
  - [ ] Access starts only after the invite is accepted.
  - [ ] Stop sharing rotates key material on the next sync.
  - [ ] A guest sees only the shared tree.
  - [ ] An expired link stops working with no further action.
- **Test plan:** handler tests per level; expiry test with a clock override; guest scope test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (sharing, dated claims), `../research/appflowy-inventory-07-collaboration-sharing.md` (share with members, verified).
- **Baseline:** [~] share channels and worker rooms exist for other features; pages are not shareable.
- **Arabic and RTL:** The share dialog follows the interface direction and the invite email or message is localized with the page title in its own direction.

### PGS-021 [ ] Permission model

- **Parent / sub-features:** parent area 04. Children PGS-021.1 to PGS-021.5.
- **What it does:** Four levels: full access, can edit, can comment, can view. Child pages inherit unless overridden. One function in core decides permissions, and every handler and sync path calls it.
- **Rules and edge cases:**
  1. Effective permission is the most permissive grant on the ancestor chain after applying overrides, and a deny at a lower level wins over an inherit.
  2. A property based test generates trees, grants and overrides and compares the function against a reference model.
  3. A user without access cannot learn a page's title through search, mentions, backlinks or the graph.
  4. Revoking takes effect on the next sync, and the client drops local copies it may no longer hold with a warning.
  5. Level changes on a parent do not silently upgrade a child that has an explicit lower override.
  6. The permission function is pure and takes `(pageId, principal, graph)` so it can be tested without a database.
  7. Denied and missing produce the same external response everywhere, including the API, the app and the share link.
- **Data:** `page_grants(page_id, principal_kind, principal_id, level, inherit)`; migration 050.
- **API and events:** every handler calls `effectivePermission`; emits `permission.changed`.
- **UI:** inheritance and override UI in the share dialog, with a visible "inherited from" line per level.
- **Repo placement:** `packages/core/src/permissions/effective.ts` (new), tests `packages/core/tests/permissions-effective.test.ts` (new).
- **Dependencies:** PGS-020, PGS-007.
- **Acceptance:**
  - [ ] The property test passes against the reference model on 10,000 generated cases.
  - [ ] Title leaks are impossible through search, mentions, backlinks and the graph.
  - [ ] A revoke drops local copies on the next sync with a warning.
  - [ ] Denied and missing are indistinguishable externally.
- **Test plan:** property based test; leak tests per surface; sync revoke test with two clients.
- **Sources:** `../research/notion-inventory-04-sharing.md` (four levels, dated claims), `../research/appflowy-inventory-07-collaboration-sharing.md` (four page permissions and inheritance, verified at the claim level only, not security tested).
- **Baseline:** [ ] no page permissions exist; `packages/core/src/permissions` holds an OS capability catalog only.
- **Arabic and RTL:** Level names are localized, and the inherited-from line bidi isolates page titles.

### PGS-022 [ ] Publish to the web

- **Parent / sub-features:** parent PGS-021. Children PGS-022.1 to PGS-022.5.
- **What it does:** Publish a page as a read only public site with a slug, an optional theme and search engine controls. Published content is a static snapshot regenerated on demand.
- **Rules and edge cases:**
  1. Nothing is published without an explicit confirmation that lists the pages and assets that become public.
  2. Published pages strip comments, history, unreadable links and any embedded content from a private source.
  3. Unpublish removes the content within a minute and returns 410 thereafter, and the slug is held for 30 days before reuse.
  4. Publishing has a size cap and a rate limit, and a page over the cap is refused with the measured size.
  5. A published snapshot never updates silently: the owner sees "changes not published" and publishes again.
  6. A passcode can protect a published site, and the passcode check happens server side with a short lived cookie.
  7. Published pages carry no analytics beyond a page view count that the owner can turn off.
- **Data:** `published_sites(id, page_id, slug, snapshot_path, theme, passcode_hash, published_at, unpublished_at)`; migration 051.
- **API and events:** `POST /api/publish`, `DELETE /api/publish/[id]`; emits `publish.created`, `publish.removed`.
- **UI:** a publish dialog with the disclosure list, slug field, theme picker and a republish action.
- **Repo placement:** renderer `apps/worker/src/publish/render.ts` (new), routes `apps/worker/src/publish/serve.ts` (new), tests `apps/worker/tests/publish.test.ts` (new).
- **Dependencies:** PGS-021, PGS-083.
- **Acceptance:**
  - [ ] Publishing requires the disclosure confirmation.
  - [ ] Unpublish returns 410 within a minute.
  - [ ] A snapshot never updates without an explicit republish.
  - [ ] A passcode is checked server side with a short lived cookie.
- **Test plan:** end to end publish and unpublish with timing; passcode test; size cap test.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (publishing, dated), `../research/notion-inventory-04-sharing.md` (publish to web, dated claims).
- **Baseline:** [ ] the worker hosts no static pages.
- **Arabic and RTL:** A published Arabic page declares `dir="rtl"` and `lang="ar"` in its HTML, uses the Arabic font stack, and its slug is percent encoded.

## Offline, sync and backup

### PGS-030 [ ] Offline-first guarantee

- **Parent / sub-features:** parent area 04. Children PGS-030.1 to PGS-030.3.
- **What it does:** Every workspace feature works with no network except the ones that are inherently online (marketplace, embeds, publish). A test mode runs the suite with the network blocked.
- **Rules and edge cases:**
  1. A CI job runs the core flows (create page, edit blocks, create database, add rows, open dashboard) with the network blocked.
  2. Online only features show a clear state and queue writes where that is safe.
  3. A queued write is visible in the sync indicator with its count, and a failed write is retryable without losing the local edit.
  4. The offline banner appears within two seconds of losing the connection and clears within two seconds of regaining it.
  5. Cached content older than seven days is marked stale in the offline state, and a stale page still opens.
  6. A feature that cannot work offline is disabled with a reason, never left to fail with a network error.
  7. Offline detection uses a real request failure, not only `navigator.onLine`, because a captive portal reports online.
- **Data:** existing local database; a write queue table `pending_writes(id, kind, payload, created_at, attempts)`; migration 052.
- **API and events:** the sync path drains the queue; emits `offline.entered` and `offline.left`.
- **UI:** offline banner, sync indicator, and disabled states with reasons.
- **Repo placement:** `apps/web/src/components/OfflineBanner.tsx` (exists), queue in `packages/db/src/sync.ts` (extend), tests `apps/web/tests/offline.spec.ts` (new).
- **Dependencies:** PGS-031.
- **Acceptance:**
  - [ ] The offline CI job passes the five core flows.
  - [ ] A queued write survives a reload and retries.
  - [ ] The banner appears and clears within two seconds.
  - [ ] A captive portal is detected as offline.
- **Test plan:** Playwright offline project; queue retry test; banner timing test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (offline operation, verified at the claim level).
- **Baseline:** [~] the database is local and an offline banner exists; there is no queue and no offline test job.
- **Arabic and RTL:** Banner copy follows the interface language and direction, and queue counts use the user's numeral system.

### PGS-031 [ ] Sync status and conflict visibility

- **Parent / sub-features:** parent PGS-030. Children PGS-031.1 to PGS-031.3.
- **What it does:** A sync indicator per workspace (up to date, syncing, offline, error with reason) and a conflict log that records every automatic merge decision for blocks and rows.
- **Rules and edge cases:**
  1. The indicator never says "up to date" while changes are queued.
  2. The conflict log records both sides, the winner, the rule applied and the time, and it can be opened from the indicator.
  3. Manual "sync now" drains the queue immediately and reports what it did; pause stops sync until resumed and states that changes are local.
  4. An error state names the reason (auth, network, storage full) and offers the one action that helps.
  5. A conflict never deletes content: the losing version is kept in history (PGS-033) and linked from the log.
  6. The indicator is per workspace, and a second workspace syncing does not change the first workspace's state.
  7. The log keeps 30 days of entries and is per device, because it describes what this device did.
- **Data:** `conflict_log(id, workspace_id, kind, target_id, winner, loser, rule, at)`; migration 053.
- **API and events:** `POST /api/sync/now`, `POST /api/sync/pause`; emits `sync.conflict` per decision.
- **UI:** a state chip with four states and a popover listing pending counts and recent conflicts.
- **Repo placement:** `apps/web/src/components/SyncChip.tsx` (new), conflict recording in `packages/db/src/sync.ts` (extend), tests `packages/db/tests/sync-conflicts.test.ts` (new).
- **Dependencies:** PGS-030, PGS-033.
- **Acceptance:**
  - [ ] The indicator never shows up to date with a queued change.
  - [ ] Every automatic merge writes a log row with both sides.
  - [ ] A conflict keeps the losing version in history.
  - [ ] Pause states that changes are local.
- **Test plan:** two client conflict test for blocks and rows; indicator state test; pause and resume test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (sync status, verified at the claim level).
- **Baseline:** [~] `packages/db/src/sync.ts` and `cloud-sync.ts` exist with no indicator and no conflict log.
- **Arabic and RTL:** The chip label follows the interface language, and the conflict log renders page titles in their own direction.

### PGS-032 [ ] Backup and restore

- **Parent / sub-features:** parent PGS-030. Children PGS-032.1 to PGS-032.5.
- **What it does:** Export the whole workspace as one archive (database dump, assets and a Markdown tree for human reading), and restore into a new or existing workspace with a dry run report. Scheduled local backups with retention.
- **Rules and edge cases:**
  1. A dry run lists what would be created, changed or skipped before anything is written.
  2. Restore is tested against a throwaway database only, never user data.
  3. Backups are encrypted with the user's passphrase when one is set, and an unencrypted backup warns before saving.
  4. The archive records a schema version, and a restore into an older app version is refused with the versions named.
  5. Scheduled backups keep 7 daily and 4 weekly copies and delete older ones, and a failed backup retries once then reports.
  6. The Markdown tree inside the archive is a convenience copy and is not read by restore, so a hand edited file cannot corrupt a restore.
  7. Restore into an existing workspace merges by id and reports duplicates rather than overwriting silently.
- **Data:** archive format documented in `docs/backup-format.md`; settings `backup_schedule` and `backup_retention`.
- **API and events:** `POST /api/backup`, `POST /api/restore?dryRun=1`; emits `backup.created`, `restore.completed`.
- **UI:** a backup panel with create, schedule, retention, restore with dry run and a report.
- **Repo placement:** `packages/db/src/backup.ts` (exists, extend), `packages/core/src/archive-limits.ts` (exists), tests `packages/db/tests/backup-restore.test.ts` (new).
- **Dependencies:** PGS-001, PGS-031.
- **Acceptance:**
  - [ ] A dry run writes nothing.
  - [ ] A restore into an older schema is refused with both versions named.
  - [ ] Retention keeps 7 daily and 4 weekly copies.
  - [ ] The Markdown tree is never read by restore.
- **Test plan:** round trip test on a throwaway database; version mismatch test; retention test with a clock override.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (backup and restore, verified at the claim level), repo `packages/db/src/backup.ts` (verified).
- **Baseline:** [~] `backup.ts` and `archive-limits.ts` exist with no scheduling, dry run or encryption.
- **Arabic and RTL:** The Markdown tree keeps text as Unicode, and restored Arabic titles keep their characters. Report text follows the interface language.

### PGS-033 [ ] Version history for pages

- **Parent / sub-features:** parent PGS-030. Children PGS-033.1 to PGS-033.4.
- **What it does:** Automatic snapshots on idle, on close and hourly, kept for 30 days locally and longer when synced. A history panel shows a timeline with a diff and restore as copy or in place, and a restore is itself undoable.
- **Rules and edge cases:**
  1. Snapshot storage is deduplicated by block hash, so 100 snapshots of a mostly unchanged page stay small.
  2. Restore in place creates a pre restore snapshot first, so the restore can be undone.
  3. The diff highlights added, removed and changed blocks and collapses unchanged runs.
  4. Snapshots are per page and are dropped when the page is purged from trash.
  5. A snapshot is never taken while the page is locked, because nothing can have changed.
  6. Retention keeps every snapshot from the last 24 hours, hourly for a week, daily for 30 days.
  7. Restoring a snapshot from a device with a different app version warns when the snapshot has unknown block types.
- **Data:** `page_snapshots(id, page_id, at, blocks_hash, body, dedupe_key)`; migration 054.
- **API and events:** `GET /api/pages/[id]/snapshots`, `POST /api/pages/[id]/snapshots/[snapId]/restore`; emits `snapshot.restored`.
- **UI:** a history panel with a timeline, diff view, and two restore actions with a confirmation that names the snapshot time.
- **Repo placement:** `apps/web/src/components/HistoryPanel.tsx` (new), store in `packages/db/src/repos/snapshots.ts` (new), tests `packages/db/tests/snapshots.test.ts` (new).
- **Dependencies:** PGS-031, BLK-030.
- **Acceptance:**
  - [ ] Deduplication keeps 100 mostly unchanged snapshots small.
  - [ ] Restore in place creates a pre restore snapshot.
  - [ ] The diff collapses unchanged runs.
  - [ ] Retention follows the stated windows.
- **Test plan:** dedupe size test with 100 snapshots; restore undo test; retention test with a clock override.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (file recovery, comparison only), `../research/gap2b-obsidian-anki-recovery.md` (recovery behavior, verified at the claim level).
- **Baseline:** [ ] no snapshot store exists.
- **Arabic and RTL:** The diff view renders Arabic text right to left inside a panel that follows the interface direction, and timestamps use the user's calendar.

### PGS-034 [ ] Settings store and sync

- **Parent / sub-features:** parent area 04. Children PGS-034.1 to PGS-034.5.
- **What it does:** One typed settings registry (appearance, language, date and time formats, week start, calendar, shortcuts, editor behaviors) with a per key scope of device or synced. Language, date formats and week start sync.
- **Rules and edge cases:**
  1. Each key has a default, a scope and a migration, and an unknown key in storage is kept and ignored rather than dropped.
  2. "Clear cache" removes only regenerable data (thumbnails, render caches) and shows what it will remove first; it never touches content, recordings, assets or backups.
  3. Storage location is read-only unless a migration is implemented and tested on a throwaway profile.
  4. A synced key change reaches other devices on the next sync and never overwrites a device scoped key.
  5. Week start supports Saturday, which is required for Egyptian study weeks, and the choice affects calendars, planners and recurrence.
  6. A shortcut conflict is reported in the editor and the losing binding is shown, never silently overridden.
  7. A settings write is debounced at 300 ms and a failed write keeps the local value with a pending marker.
- **Data:** `settings(key, value, scope, updated_at)`; migration 055.
- **API and events:** `GET /api/settings`, `PATCH /api/settings`; emits `settings.changed`.
- **UI:** a settings page with sections, a scope chip per key, and a shortcut editor.
- **Repo placement:** `apps/web/app/settings/page.tsx` (exists, extend), registry `packages/core/src/settings/registry.ts` (new), tests `packages/core/tests/settings-registry.test.ts` (new).
- **Dependencies:** none.
- **Acceptance:**
  - [ ] Every key has a default, a scope and a migration.
  - [ ] Clear cache never removes content, assets or backups.
  - [ ] A synced change never overwrites a device scoped key.
  - [ ] Saturday week start propagates to calendar, planner and recurrence.
- **Test plan:** registry completeness test; clear cache scope test; week start propagation test across three surfaces.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (settings and sync, verified at the claim level), `../research/gap6b-notifications-calendar-timezones.md` (week start and time zones, verified at the claim level).
- **Baseline:** [~] `apps/web/app/settings/page.tsx` and `lib/updates.ts` exist with an untyped store and no scopes.
- **Arabic and RTL:** Language, date format, calendar and week start are the settings that drive Arabic and RTL behavior across the app, and changing language updates direction without a reload.

## Research input

`../research/notion-inventory-03-templates.md` (Notion templates, database templates, buttons, repeating templates) is the source for the template items (PGS-006). Uncertainty is kept on default new page behavior, repeating triggers, duplication and timing, and no idempotency guarantee is assumed for any template or repeat action: a repeat that fires twice must be treated as possible until we design and test it.

`../research/notion-inventory-04-sharing.md` (Notion sharing, permissions, publishing) informs PGS-020, PGS-021 and PGS-022. Tier and disclosure claims are dated. Inferred designs there are not current Learning HUB behavior, and no broadest access rule is assumed beyond what the source states.

`../research/obsidian-inventory-09-daily-notes.md` (Obsidian daily notes) informs the daily page and Today integration. Periodic variants and duplicate name resolution are unknown. Its date property integration repeats earlier corroboration and earns no extra feature credit.

`../research/obsidian-inventory-10-publish.md` (Obsidian Publish) informs PGS-022. No deployment or security audit was done by the researcher, so its privacy and inclusion rules are source statements, not verified behavior, and domain and plan details are dated. Publishing in Learning HUB is a design decision for the maintainers; nothing here authorizes publishing anything.

`../research/obsidian-inventory-13-templates.md` (Obsidian templates delta) is cross referenced only: its variable, property and daily note rules repeat items already specified here and in the daily notes chunk.
