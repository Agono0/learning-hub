# 65.2 Database repositories: pages, workspaces, blocks and history (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/{pages,workspaces,page-links,page-note-bridge,page-history,daily-notes,blocks}.ts` (headers, exported surface, and the bodies named in each entry), `packages/db/src/sync.ts` (`SKIP_TABLES`) and `packages/db/src/migrations/{044,056,060}-*.ts`. None of these seven modules has an entry anywhere in the spec: the page and block product entries in folder 02 and folder 04 describe a target design and name no storage code. The page tables are device-local in this build, which the product entries do not state. Nothing here was executed; every rule was read in code.

### DBR-101 `repos/pages.ts`: the stored page and its version restore

- **Parent / sub-features:** DBR. Children: none.
- **What it does:** Reads and writes pages of one workspace: list, title search, get (by id or alias), create, update with an optional Markdown body, tree change (move, trash, restore) and restore-from-version. Every write is one transaction.
- **Rules and edge cases:**
  1. Every mutation runs inside `withTransaction` (five call sites in the file). A page write either commits with its body, its link index and its history row, or none of them.
  2. Imported legacy-note snapshots are read-only: `updateStoredPage` and `restoreStoredPageVersion` throw `PageError('read_only_snapshot')` when the page has an alias row with a non-null `legacy_note_id`. The legacy note stays authoritative.
  3. A Markdown save reuses the id of every block that is unchanged in type, text and ordinal (`reuseBlockIds`), so `workspace_page_links.source_block_id` and block permalinks survive an edit.
  4. After every body write the same transaction drops the block rows (`invalidatePageBlocks`) and rebuilds the link index for the whole workspace (`rebuildWorkspacePageLinks`). A committed page write therefore never leaves a stale link index.
  5. Every body-changing save records exactly one history version (`recordPageBodySnapshot`) in that transaction (DBR-105).
  6. `getStoredPage` resolves an alias to its page, then reads the body through `getPageTree`, which copies the JSON body into block rows on first read. A body that cannot be read comes back as `bodyError` with an empty Markdown string rather than an exception.
  7. `searchStoredPages` rejects a query longer than 4096 characters, compares NFC-normalized lower-cased titles, never returns a deleted page, and caps the result at 200 rows.
  8. `restoreStoredPageVersion` replaces title, icon, cover and properties from the version and never touches lock, parent or position. A trashed page is restored from the trash first, the pre-restore body is kept as its own version, and the return carries the new version, the restored version and the block add, replace and remove counts.
  9. A body edit checks the page lock before an accompanying unlock is applied (`patchPage(pages, id, workspaceId, {})` runs first when `markdown` is present).
- **Data:** `workspace_pages`, `workspace_page_bodies`, `workspace_page_aliases`, `workspace_page_links`, `workspace_blocks` (through `getPageTree`), `page_snapshots`, `history_restores`. All device-local.
- **API and events:** consumed by `apps/web/src/server/handlers/pages/route.ts`, `pages/daily/route.ts` and `pages/[id]/history/route.ts` (verified by symbol search).
- **UI:** The page screen: `apps/web/app/p/page.tsx` renders `apps/web/src/components/pages/PageWorkspace.tsx`, whose client is `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `packages/db/src/repos/pages.ts` (328 lines).
- **Dependencies:** DBR-103 (link index), DBR-105 (history), DBR-107 (block rows), core `@learning-hub/core/pages` and `@learning-hub/core/blocks`.
- **Acceptance:**
  - [ ] Editing a page body leaves the id of an unchanged block intact.
  - [ ] Editing a page whose alias carries a legacy note id throws `read_only_snapshot`.
  - [ ] A version restore does not change the page's lock, parent or position.
  - [ ] A title search never returns a trashed page.
- **Test plan:** `packages/db/tests/pages-repo.test.ts`, `pages-daily.test.ts`, `pages-migration.test.ts` exist; a lock-before-unlock case has no named test.
- **Sources:** `repos/pages.ts` lines 40 to 300 (read); headers of the three helpers.
- **Baseline:** [x] shipped on main at `ada9df66`.
- **Arabic and RTL:** no direction logic. Titles and bodies are stored as given, and the search normalizes to NFC, which keeps Arabic presentation forms comparable.

### DBR-102 `repos/workspaces.ts`: the page workspace, not the tenancy workspace

- **Parent / sub-features:** DBR. Parent DBR-101. Siblings DBR-103 to DBR-107.
- **What it does:** Owns the page workspace rows: list, ensure the personal workspace, create one, and assert a workspace exists. It is the container the page tree, blocks, databases and history live in.
- **Rules and edge cases:**
  1. The personal workspace has the fixed id `00000000000000000000000001` (`PERSONAL_PAGE_WORKSPACE`). `ensurePersonalPageWorkspace` inserts it with `onConflictDoNothing`, so calling it on every open is safe and returns the same id.
  2. `createPageWorkspace` trims the name, requires 1 to 200 characters (`invalid_name`), counts only live workspaces, and throws `PageError('workspace_limit', 'At most 20 local workspaces are allowed')` at `MAX_WORKSPACES` (20). The count and the insert are one transaction.
  3. Listing excludes rows with `deleted_at` set.
  4. This is not the `workspaces` tenancy table of DBR-152. Page workspaces are device-local and hold pages; tenancy workspaces are a hosted concept with members, roles and invites. The two share a word and nothing else.
- **Data:** `page_workspaces` (device-local).
- **API and events:** No route is dedicated to page workspaces: `ensurePersonalPageWorkspace` runs inside the page routes (`apps/web/src/server/handlers/pages/route.ts`) and inside the note bridge, which `apps/web/src/server/handlers/workspaces/route.ts` serves.
- **UI:** No screen lists page workspaces. The page screen (`apps/web/app/p/page.tsx`) opens the personal workspace implicitly, and nothing in `apps/web/app` or `apps/web/src/components` offers a workspace picker (verified by search).
- **Repo placement:** `packages/db/src/repos/workspaces.ts` (44 lines).
- **Dependencies:** core `@learning-hub/core/workspaces`.
- **Acceptance:**
  - [ ] Two calls to `ensurePersonalPageWorkspace` leave one row.
  - [ ] Creating one workspace past `MAX_WORKSPACES` throws.
- **Test plan:** `packages/db/tests/pages-repo.test.ts` exercises the personal workspace indirectly; no direct test file.
- **Sources:** `repos/workspaces.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** workspace names are free text; nothing direction-specific.

### DBR-103 `repos/page-links.ts`: the rebuilt link index and backlinks

- **Parent / sub-features:** DBR. Parent DBR-101. Sibling DBR-104.
- **What it does:** Rebuilds `workspace_page_links` for a whole workspace and answers backlinks for one page.
- **Rules and edge cases:**
  1. `rebuildWorkspacePageLinks` takes the caller's transaction handle. The header states the reason: no committed page write may have a stale link index, so the rebuild must be in the writer's transaction, not after it.
  2. The rebuild re-extracts links from every page body in the workspace rather than patching the rows of the edited page. One edit therefore costs a workspace-wide pass; the design trades write cost for an index that cannot drift.
  3. `storedPageBacklinks` answers by target page id, joins the source page for its title, filters to the caller's workspace and caps the result at 200 rows.
- **Data:** `workspace_pages`, `workspace_page_bodies`, `workspace_page_aliases`, `workspace_page_links` (all device-local).
- **API and events:** No route calls either function directly. `repos/pages.ts` calls `rebuildWorkspacePageLinks` inside its write transaction (four call sites) and `storedPageBacklinks` on the page read (line 122), so the page routes serve both.
- **UI:** The page read carries `backlinks` (`repos/pages.ts` line 122), so the page screen (`apps/web/app/p/page.tsx` through `apps/web/src/lib/pages-api.ts`) receives them with the page.
- **Repo placement:** `packages/db/src/repos/page-links.ts` (60 lines).
- **Dependencies:** core `extractPageLinks`.
- **Acceptance:**
  - [ ] A link added in one page body shows up as a backlink on the target after the writer's transaction commits.
  - [ ] A renamed page keeps its backlinks, because rows point at ids.
- **Test plan:** covered through `pages-repo.test.ts`; no dedicated file.
- **Sources:** `repos/page-links.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** link targets are parsed by core; Arabic titles resolve the same way.

### DBR-104 `repos/page-note-bridge.ts`: the one-time projection of legacy notes

- **Parent / sub-features:** DBR. Parent DBR-101. Sibling DBR-103.
- **What it does:** Projects every row of the legacy `notes` table into the page store once, inside one transaction.
- **Rules and edge cases:**
  1. Additive only: it never overwrites a snapshot and never mutates a legacy note (header).
  2. The alias row carries `legacy_note_id`, and the unique index on that column is what makes the projection idempotent: a second run finds the alias and skips.
  3. It calls `ensurePersonalPageWorkspace` first, so a database that never opened a page still gets its workspace.
  4. Projected pages are read-only afterwards, through the rule in DBR-101.
- **Data:** `notes` (read), `workspace_page_aliases`, `workspace_pages`, `workspace_page_bodies`.
- **API and events:** called by `apps/web/src/server/handlers/workspaces/route.ts` (verified).
- **UI:** No screen calls the projection; it runs inside the workspaces route (`apps/web/src/server/handlers/workspaces/route.ts`), so the page screen shows the projected pages after that call.
- **Repo placement:** `packages/db/src/repos/page-note-bridge.ts` (39 lines).
- **Dependencies:** DBR-101 (the read-only rule the projected pages inherit), DBR-102 (the workspace it ensures), DBX-107 (the alias table).
- **Acceptance:**
  - [ ] Running the projection twice creates no second page for the same note.
  - [ ] A legacy note edited after projection is still shown from the note, not from the page copy.
- **Test plan:** `packages/db/tests/pages-note-bridge.test.ts`.
- **Sources:** `repos/page-note-bridge.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** note bodies carry their own script and are copied verbatim.

### DBR-105 `repos/page-history.ts`: versions, diffs, pins and restores

- **Parent / sub-features:** DBR. Parent DBR-101. Siblings DBR-103 and DBR-106.
- **What it does:** Writes one snapshot per stored version of a page body, reads and diffs versions, pins and unpins them, and records restores.
- **Rules and edge cases:**
  1. Callers must pass a handle that is already inside a transaction. The header names the writers that are snapshotted (`updateStoredPage`) and the four that are not: `database-transfer.ts`, `database-markdown-import.ts`, `page-note-bridge.ts` and the block operations in `blocks.ts`. Any change that exposes block edits to a caller must hook versioning in the same change.
  2. The pure rules live in `@learning-hub/core/history`: delta encoding, collapse, diff and retention. This file stores the outcome.
  3. `recordPageRestore` writes a `history_restores` row, so a restore is itself part of the history rather than a silent overwrite.
  4. Versions are unique per page (`(page_id, version)`), so two snapshots cannot claim one version.
  5. The two tables are device-local and stripped from the outbound cloud payload (`SKIP_TABLES` and the `cloud-sync.ts` strip list).
- **Data:** `page_snapshots`, `history_restores`.
- **API and events:** consumed by `pages/[id]/history/route.ts` through `listStoredPageHistory` (verified).
- **UI:** `apps/web/src/lib/history-api.ts` is the client, rendered by `apps/web/src/components/history/VersionList.tsx` inside the page screen.
- **Repo placement:** `packages/db/src/repos/page-history.ts` (494 lines).
- **Dependencies:** DBR-101 (the writer that calls it), core `@learning-hub/core/history`.
- **Acceptance:**
  - [ ] One Markdown save produces exactly one new version.
  - [ ] A restore leaves both the restored version and a `history_restores` row.
  - [ ] A block edit made through `blocks.ts` does not create a version (current behavior, named here so it is not mistaken for a guarantee).
- **Test plan:** `packages/db/tests/page-history-repo.test.ts`, `page-history-migration.test.ts`.
- **Sources:** `repos/page-history.ts` header (read), `pages.ts` call sites (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; snapshots are opaque JSON.

### DBR-106 `repos/daily-notes.ts`: a daily note is a page, not a table

- **Parent / sub-features:** DBR. Parent DBR-101. Sibling DBR-107.
- **What it does:** Opens, templates and saves daily notes over the stored pages of one workspace. There is no daily-note table: a daily note is a page whose `properties.daily` holds the date (core `daily.ts`).
- **Rules and edge cases:**
  1. `openDailyStoredPage` has three mutually exclusive outcomes, so opening the same day twice never creates two pages: the live page is returned, or a trashed note for that date is restored, or a page is created from the workspace template (or empty).
  2. The date is validated by `requireDailyDate` before any read.
  3. The template is a single page with `kind: 'template'` and a role property. `saveDailyTemplate` creates it on the first save and edits it afterwards, and rejects a body over `MAX_TEMPLATE_LENGTH`.
  4. Template variables are rendered by core `renderTemplate` with the date, the clock and the locale, so a locale change changes new notes only, never existing ones.
  5. Device-local like the rest of the page store.
- **Data:** pages and bodies only.
- **API and events:** `apps/web/src/server/handlers/pages/daily/route.ts` (verified).
- **UI:** `apps/web/src/components/pages/DailyNotes.tsx`, rendered inside the page screen (`apps/web/app/p/page.tsx`).
- **Repo placement:** `packages/db/src/repos/daily-notes.ts` (103 lines).
- **Dependencies:** DBR-101.
- **Acceptance:**
  - [ ] Opening one date twice returns one page.
  - [ ] Opening a date whose note is in the trash restores it instead of creating a duplicate.
  - [ ] A template body over the size limit is rejected.
- **Test plan:** `packages/db/tests/pages-daily.test.ts`.
- **Sources:** `repos/daily-notes.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** a daily note's title is the ISO date; the template body is whatever the user wrote, and Arabic templates render with the same variable substitution.

### DBR-107 `repos/blocks.ts`: block rows beside the JSON body

- **Parent / sub-features:** DBR. Parent DBR-101. Sibling DBR-106.
- **What it does:** Stores one row per block in `workspace_blocks` and exposes tree read, insert, move, update, convert, delete, restore and purge, plus an integrity check.
- **Rules and edge cases:**
  1. `workspace_page_bodies.blocks` (the JSON array) stays the copy every existing writer produces. This module never modifies the JSON array.
  2. A page is copied into rows lazily, on its first tree read or block edit, and the copy is recorded in `blocks_migrated_at`. Any code that writes the JSON array must call `invalidatePageBlocks` in the same transaction, which drops the rows and clears the marker so the next read copies again.
  3. Limits are constants, not measured values: `MAX_PAGE_BLOCKS` 20000, `MAX_BLOCK_TEXT_CHARS` 100000, `MAX_BLOCK_PROPS_BYTES` 64 KiB. Each violation throws `BlockLimitError` with code `page-full`, `text-too-long` or `props-too-large`.
  4. The primary key is `(page_id, id)`: a block id is unique per page, so copying a page may reuse block ids.
  5. An unknown block type reads back as an `unsupported` block; `parseBlock` never throws on read.
  6. The table is device-local, like the pages it belongs to.
- **Data:** `workspace_blocks`, `workspace_page_bodies.blocks_migrated_at`.
- **API and events:** no handler imports this module directly. It is reached through `repos/pages.ts`, which uses `readPageBlocks`, `getPageTree`, `invalidatePageBlocks` and `reuseBlockIds` (verified).
- **UI:** No screen reads block rows directly. The page screen (`apps/web/app/p/page.tsx`) edits the JSON body, and the row copy is rebuilt on the next tree read.
- **Repo placement:** `packages/db/src/repos/blocks.ts` (392 lines).
- **Dependencies:** core `@learning-hub/core/blocks` (tree operations, `defaultRegistry`).
- **Acceptance:**
  - [ ] The first tree read of a JSON-only page creates rows and sets the marker.
  - [ ] Writing the JSON array without `invalidatePageBlocks` leaves a stale tree (the rule the header states, not an enforced check).
  - [ ] A block over the text limit throws `BlockLimitError('text-too-long')`.
- **Test plan:** `packages/db/tests/blocks-repo.test.ts` (448 lines).
- **Sources:** `repos/blocks.ts` header, constants and row mappers (read); `pages.ts` imports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** block text is stored as given; ordering uses a lexicographic `position` string, which is direction-neutral.
