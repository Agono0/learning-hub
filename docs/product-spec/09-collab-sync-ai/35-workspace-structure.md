# 09.35 Structure inside a workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes with a parent link and position; no folder table), COL-142 (duplicating a page), COL-193 (a workspace with many pages), HIS-060 (bounded list queries), COL-311 (moving content between workspaces). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A workspace with 300 pages needs a shape. Today a page can sit under another page, and there is no folder, no naming rule and no stated effect of structure on search or export. These entries define folders as a thin layer over the parent link, with rules that stay predictable.

### COL-380 Folders are a page with a type

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-380.1 to COL-380.3
- **What it does:** Adds folders as a page kind that holds other pages, so structure uses the existing tree instead of a second one.
- **Rules and edge cases:**
  1. A folder is a page with kind `folder`; it can hold pages and folders and no blocks.
  2. A folder cannot be nested more than 5 levels deep (proposal).
  3. A folder shows the count of pages inside it, including nested ones, in one number.
  4. Opening a folder lists its direct children first, then a link to everything nested.
  5. A folder with no children shows one sentence and a create action.
  6. Deleting a folder moves its children to the parent folder, after one confirmation.
  7. A test asserts the depth limit and that deleting a folder keeps its children.
- **Data:** `kind` on pages; no new table; migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/folders`; event `folder.created`.
- **UI:** folder rows in the page list with a count.
- **Repo placement:** `packages/core/src/structure/index.ts` (new); `packages/db/src/schema.ts`; components in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-193, HIS-060, COL-142.
- **Acceptance:**
  - [ ] A folder holds pages and no blocks.
  - [ ] Depth is limited to 5.
  - [ ] Deleting a folder keeps its children.
  - [ ] The count includes nested pages.
- **Test plan:** unit tests over the tree; a depth test; a delete test.
- **Sources:** none external; the 5-level limit is our proposal.
- **Baseline:** [~] Pages have a parent link; there is no folder kind, no depth limit and no count.
- **Arabic and RTL:** Folder names keep their own direction; the list mirrors in RTL.

### COL-381 Moving a page between folders

- **Parent / sub-features:** parent COL-380, children COL-381.1 to COL-381.2
- **What it does:** Makes a move one action with a stated effect on links, permissions and history.
- **Rules and edge cases:**
  1. A move changes only the parent link and the position, and keeps the page id (HIS-310).
  2. Links to the moved page keep working; backlinks show the new location.
  3. A move into a folder the member cannot edit is refused with the reason.
  4. A move writes one timeline row and no new version.
  5. Moving a folder moves its children with it, and the depth limit is checked for the whole subtree.
  6. A test asserts links survive and that a folder move checks the subtree depth.
- **Data:** none.
- **API and events:** `POST /api/pages/:id/move-folder`; event `page.moved`.
- **UI:** a move dialog with a folder tree and the depth warning.
- **Repo placement:** `packages/core/src/structure/move.ts` (new).
- **Dependencies:** COL-380, HIS-310, HIS-320.
- **Acceptance:**
  - [ ] The page id survives.
  - [ ] Links keep working.
  - [ ] A forbidden destination is refused.
  - [ ] A subtree move checks depth.
- **Test plan:** unit tests over the move; a link test; a depth test.
- **Sources:** none external.
- **Baseline:** [ ] No folder move exists.
- **Arabic and RTL:** The folder tree mirrors in RTL; names keep their own direction.

### COL-382 Names and duplicates in one folder

- **Parent / sub-features:** parent COL-380, children COL-382.1 to COL-382.2
- **What it does:** States whether two pages in one folder may share a name, and how a reader tells them apart.
- **Rules and edge cases:**
  1. Two pages in the same folder may share a name; the list shows the creation date to tell them apart.
  2. A new page whose name matches an existing sibling shows one line offering to open the existing one.
  3. A name is trimmed of leading and trailing spaces and may not be empty.
  4. Names are compared case-insensitively for the duplicate hint and stored as typed.
  5. A name over 200 characters is refused with the limit stated.
  6. A test asserts the duplicate hint and that stored case is preserved.
- **Data:** none.
- **API and events:** name check in the create path.
- **UI:** a duplicate hint with an open action.
- **Repo placement:** `packages/core/src/structure/names.ts` (new).
- **Dependencies:** COL-380, COL-360, HIS-060.
- **Acceptance:**
  - [ ] Duplicate names are allowed with a hint.
  - [ ] Names are trimmed and never empty.
  - [ ] Stored case is preserved.
  - [ ] The 200-character limit is enforced.
- **Test plan:** unit tests per rule; a case test; a length test.
- **Sources:** none external.
- **Baseline:** [ ] No naming rule is stated.
- **Arabic and RTL:** Arabic names compare with the same folding as search (COL-353); names keep their own direction.

### COL-383 Folder permissions

- **Parent / sub-features:** parent COL-380, children COL-383.1 to COL-383.2
- **What it does:** States that a folder carries no permissions of its own, so a member never wonders why a page inside is readable when the folder is not.
- **Rules and edge cases:**
  1. Permissions come from the workspace and the page, never from the folder.
  2. A member who can read a page can read it regardless of whether they can see its folder.
  3. Hiding a folder hides its pages from the list, and a direct link still opens a page the member may read.
  4. A folder cannot be shared with a subset of members (COL-032 is the only outside path).
  5. Moving a page into a folder never changes who can read it.
  6. A test asserts a direct link opens a page under a hidden folder.
- **Data:** none.
- **API and events:** authorization unchanged.
- **UI:** no permission controls on a folder.
- **Repo placement:** `packages/core/src/structure/permissions.ts` (new).
- **Dependencies:** COL-380, COL-031, COL-032.
- **Acceptance:**
  - [ ] A folder carries no permissions.
  - [ ] A direct link opens a readable page.
  - [ ] Moving a page changes no audience.
  - [ ] No subset sharing exists for a folder.
- **Test plan:** authorization tests; a hidden-folder link test; a move test.
- **Sources:** none external.
- **Baseline:** [ ] No folder permissions exist because folders do not exist.
- **Arabic and RTL:** Copy is Arabic-ready; the rules are direction-neutral.

### COL-384 A workspace with many pages

- **Parent / sub-features:** parent COL-380, children COL-384.1 to COL-384.2
- **What it does:** Keeps a large workspace navigable: bounded folder listings, a search-first path and a stated page cap per folder.
- **Rules and edge cases:**
  1. A folder listing returns 50 children per page with a cursor (HIS-060).
  2. A folder with more than 200 direct children shows a search box above the list (proposal).
  3. The workspace page count appears in settings, with the count of folders.
  4. A workspace is capped at 10,000 pages, and the create action states the cap when it is near (proposal).
  5. The page list orders folders before pages, then by name.
  6. A test asserts the ordering and the search box threshold.
- **Data:** none.
- **API and events:** folder listing with a cursor.
- **UI:** search box above a long listing; a count in settings.
- **Repo placement:** `packages/core/src/structure/list.ts` (new).
- **Dependencies:** COL-380, COL-193, HIS-060.
- **Acceptance:**
  - [ ] Listings page at 50.
  - [ ] The search box appears past 200 children.
  - [ ] Folders sort before pages.
  - [ ] The page cap is stated near the limit.
- **Test plan:** paging tests; an ordering test; a cap test.
- **Sources:** none external; the 200 and 10,000 numbers are our proposals.
- **Baseline:** [ ] A workspace page list is one flat query with no folder paging and no cap.
- **Arabic and RTL:** Sorting follows the locale's collation; names keep their own direction.

### COL-385 Structure in search and export

- **Parent / sub-features:** parent COL-380, children COL-385.1 to COL-385.2
- **What it does:** States how a page's location appears in a search result and in an export, so a reader can tell two same-named pages apart.
- **Rules and edge cases:**
  1. A search result shows the page's folder path when the name alone is ambiguous.
  2. The path is shown as up to three segments with an ellipsis for the middle.
  3. An export writes each page under a directory named after its folder path.
  4. A handout prints the folder path under the title.
  5. A folder rename updates the paths shown on the next read, and never rewrites exported files.
  6. A test asserts the three-segment path and the export directory layout.
- **Data:** none.
- **API and events:** search read includes the path.
- **UI:** a path line under the result title.
- **Repo placement:** `packages/core/src/structure/paths.ts` (new).
- **Dependencies:** COL-380, COL-123, COL-051.
- **Acceptance:**
  - [ ] Ambiguous names show a path.
  - [ ] The path is capped at three segments.
  - [ ] Export directories follow the path.
  - [ ] A rename never rewrites exported files.
- **Test plan:** unit tests over path building; an export layout test; a rename test.
- **Sources:** none external.
- **Baseline:** [ ] Search results and exports carry no location, so same-named pages look identical.
- **Arabic and RTL:** Path separators follow the reader's direction; segment names keep their own direction.
