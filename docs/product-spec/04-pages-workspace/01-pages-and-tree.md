# 04.01 Pages, tree and workspace

Pages are the unit of organization. Notes, database rows, dashboards and templates are all pages with a body of blocks (`../02-editor-blocks/`) and metadata. Research labels refer to `../research/appflowy-inventory-07-collaboration-sharing.md` and `...-09-offline-sync.md`; both are source-described and not security tested. No AppFlowy code is used.

## What exists

Notes are rows in a notes table with a Markdown string. There is no page tree, favorites, trash for notes, or per-page metadata beyond supertags (`../01-existing-baseline.md`). Task trash exists (`apps/web/src/lib/task-trash.ts`) and is the pattern to follow.

### PGS-001 [ ] Page entity

Source: Notion (pages), AppFlowy (every row and document is a page; icon, cover, width, lock, RTL as page metadata; verified)
Priority: P0 Effort: L Depends on: BLK-001
Existing code: `notes` table and handlers under `apps/web/src/server/handlers/notes`
Summary: One `pages` table for documents, database rows, database pages and layout pages, with a `kind` field. Notes migrate into it (BLK-010).
Data model: `pages(id, kind, parent_id, title, icon, cover JSON, style JSON, props JSON, position, locked, created_at, updated_at, deleted_at, deleted_root_id, workspace_id)`. `kind` in `doc | database | row | layout | template`. Title is plain text, icon is an `IconRef`.
UX: a page has title, icon, optional cover, a properties area when it is a row, and the block body.
Acceptance:

- Migration 047 moves each note into a page with identical title and content (via BLK-010) and keeps the old note id as an alias for old links.
- Page titles are unique per parent only as a suggestion (duplicates allowed, a gentle warning).
- Cover and icon are stored as asset references (BLK-056).
  Sub-features:
- [ ] PGS-001.1 Schema and migration, alias table for old ids.
- [ ] PGS-001.2 Repository and API handlers (create, rename, move, duplicate, delete, restore).
- [ ] PGS-001.3 Icon picker (emoji, built-in icons, uploaded image, remove).
- [ ] PGS-001.4 Cover picker (color, gradient, bundled images, upload, URL) with drag-to-reposition saved per page.
- [ ] PGS-001.5 Page style (width, font, size, direction, lock), see DSG-020.

### PGS-002 [ ] Page tree and sidebar

Source: Notion (sidebar), AppFlowy (sub-pages shown in the sidebar, mentions are not; drag pages into a document to mention; verified)
Priority: P0 Effort: L Depends on: PGS-001
Existing code: `apps/web/src/components/nav.ts`, `AppShell.tsx` (the app nav is a fixed list of routes today)
Summary: A workspace sidebar section with a tree of pages: expand, collapse, drag to reorder and re-parent, context menu, favorites, recents. The fixed app nav stays above it.
UX: drag onto a page to nest, between pages to reorder (fractional positions, BLK-004). Keyboard: arrows navigate, Right expands, Left collapses, Enter opens, F2 renames, Delete trashes.
Acceptance:

- A tree of 5,000 pages renders windowed and expands lazily.
- Moving a page into its own descendant is refused with a message.
- The sidebar is an ARIA tree with correct `aria-expanded`, `aria-level`, `aria-setsize`.
- RTL mirrors indentation and chevrons.
  Sub-features:
- [ ] PGS-002.1 Tree component (windowed, lazy children).
- [ ] PGS-002.2 Drag to reorder and re-parent with a depth cap of 12.
- [ ] PGS-002.3 Context menu: rename, icon, duplicate, move to, favorite, copy link, delete.
- [ ] PGS-002.4 Keyboard model and ARIA tree tests.
- [ ] PGS-002.5 Sidebar sections: Favorites, Recents, Private, Shared, Trash.
- [ ] PGS-002.6 Drag a page from the sidebar into a document to create a page mention (BLK-024).

### PGS-003 [ ] Favorites and recents

Source: Notion, AppFlowy (favorites; verified)
Priority: P1 Effort: S Depends on: PGS-002
Existing code: `lib/recent-searches.ts`, `lib/project-bookmarks.ts` for patterns
Summary: Star a page to pin it in the sidebar, and a recents list by last opened.
Acceptance: favorites reorder by drag; recents cap at 20 and exclude deleted pages; both sync.
Sub-features:

- [ ] PGS-003.1 Favorites with order.
- [ ] PGS-003.2 Recents tracking and list.

### PGS-004 [ ] Trash and restore for pages

Source: Notion (trash), AppFlowy (deleted pages move to trash and can be restored; verified)
Priority: P0 Effort: M Depends on: PGS-001, BLK-007
Existing code: `lib/task-trash.ts`
Summary: Deleting a page moves its subtree to trash for 30 days. Restoring puts it back under its old parent, or at the top level if the parent is gone.
Acceptance:

- Restoring a database row restores its values and content (DBS-001.3).
- "Empty trash" requires a typed confirmation and is the only permanent delete besides the 30-day purge.
- Links to a trashed page show a trash notice with Restore.
  Sub-features:
- [ ] PGS-004.1 Soft delete subtree with `deleted_root_id`.
- [ ] PGS-004.2 Trash view with search, restore, delete forever.
- [ ] PGS-004.3 Purge job and empty-trash confirmation.
- [ ] PGS-004.4 Linked-page trash notice.

### PGS-005 [ ] Duplicate, move and copy-as-link

Source: Notion, AppFlowy
Priority: P1 Effort: M Depends on: PGS-001
Existing code: none
Summary: Duplicate a page with or without children, move to another parent through a picker, and copy a stable link (`/p/<id>`).
Acceptance:

- Duplicate rewrites internal block references and mentions that point inside the copied subtree, leaves others pointing at the originals.
- Databases inside a duplicated page are copied with their views, and linked views are re-pointed to the copy.
  Sub-features:
- [ ] PGS-005.1 Duplicate with reference rewriting.
- [ ] PGS-005.2 Move picker with search.
- [ ] PGS-005.3 Copy link and open-in-new-window.

### PGS-006 [ ] Templates

Source: Notion (templates), AppFlowy (template gallery with categories, detail pages, use-this-template copies; verified; ZIP template format unverified; custom template saving unknown)
Priority: P1 Effort: M Depends on: PGS-001, DSG-021
Existing code: `SUPERTAG_TEMPLATES` in `packages/core/src/notes.ts`
Summary: Save any page as a template, browse built-in and installed templates by category, preview, and create from them. A template is a page subtree with variables and may include databases.
Acceptance:

- Using a template copies independently of the source.
- Categories include Study, Courses, Exam prep, Projects, Journals, Reading, Planning.
- Templates marked with learning blocks ask before creating cards.
  Sub-features:
- [ ] PGS-006.1 Save as template and template model.
- [ ] PGS-006.2 Gallery UI with categories and preview.
- [ ] PGS-006.3 Variables and creation flow.
- [ ] PGS-006.4 Built-in set (migrated supertags become templates).
- [ ] PGS-006.5 Export and import a template pack file (our own format, documented).

### PGS-007 [ ] Spaces and workspaces

Source: Notion (teamspaces), AppFlowy (workspaces and spaces with permissions; the space permission matrix is unknown)
Priority: P2 Effort: L Depends on: PGS-002
Existing code: none
Summary: Several workspaces on one device (Personal, a course, a study group), each with its own tree, settings, theme and sync scope. Spaces inside a workspace group pages (Private, Shared).
Acceptance:

- Switching workspaces is instant and keeps open tabs per workspace.
- Data of one workspace never appears in another's search or links.
- Each workspace has its own sync key, so a shared group workspace can be shared without exposing the personal one.
  Sub-features:
- [ ] PGS-007.1 Workspace table and switcher.
- [ ] PGS-007.2 Per-workspace sync keys and scope.
- [ ] PGS-007.3 Spaces within a workspace.
- [ ] PGS-007.4 Workspace icon, name, default theme.

### PGS-008 [ ] Tabs and split view

Source: Notion (side peek), Obsidian (tabs, split panes, pop-out windows)
Priority: P2 Effort: L Depends on: PGS-002
Existing code: app shell routing
Summary: Open pages in tabs, split the editor vertically or horizontally, and pop a page out to a separate window in the native app.
Acceptance:

- Tab state restores after restart.
- Keyboard: `Ctrl+T` new tab, `Ctrl+W` close, `Ctrl+Tab` cycle, `Ctrl+\` split.
- Drag a tab to split.
  Sub-features:
- [ ] PGS-008.1 Tab strip and persistence.
- [ ] PGS-008.2 Split panes.
- [ ] PGS-008.3 Native pop-out windows.
- [ ] PGS-008.4 Side peek for links (hold Alt and click).

### PGS-009 [ ] Page lock and read-only

Source: AppFlowy (page locking; verified), Notion (lock page)
Priority: P2 Effort: S Depends on: PGS-001
Existing code: none
Summary: Lock a page so edits are refused until unlocked. Locking applies to every editing path including plugins and imports.
Acceptance: a locked page shows a lock chip, the editor is read-only, and `setProps` and block writes fail in the repository layer with a typed error.
Sub-features:

- [ ] PGS-009.1 Lock flag and repository enforcement.
- [ ] PGS-009.2 UI chip and unlock action.

### PGS-010 [ ] Page properties and metadata panel

Source: Notion, Obsidian (properties), AppFlowy
Priority: P1 Effort: M Depends on: PGS-001, DBS-010
Existing code: none
Summary: Any page can carry properties (the same types as database properties) without being a database row. Properties show at the top of the page and are searchable and filterable by linked database views.
Acceptance: properties use the same registry (DBS-010); converting a page to a row of a database maps matching names automatically.
Sub-features:

- [ ] PGS-010.1 Page property storage and editor.
- [ ] PGS-010.2 Conversion to row.

### PGS-011 [ ] Page information and outline

Source: Notion (page info), Obsidian (outline, file info)
Priority: P2 Effort: S Depends on: BLK-070
Existing code: none
Summary: A side panel with word and character counts, reading time, created and edited times, outline, backlinks, and the page's tags.
Acceptance: counts treat Arabic and CJK correctly (graphemes and words by `Intl.Segmenter`).
Sub-features:

- [ ] PGS-011.1 Counts and reading time.
- [ ] PGS-011.2 Info panel with outline and backlinks.

### PGS-012 [ ] Accessibility checks for pages

Source: Learning HUB
Priority: P2 Effort: S Depends on: BLK-050
Existing code: `apps/web/src/lib/a11y`
Summary: A checker listing images without alt text, heading level jumps, low-contrast custom colors, links with the text "click here", and tables without header rows, with jump-to-block.
Acceptance: each rule has a test fixture; results are advisory and never block saving.
Sub-features:

- [ ] PGS-012.1 Rules and fixtures.
- [ ] PGS-012.2 Panel and jump links.

## Sharing and publishing

### PGS-020 [ ] Share a page

Source: Notion (share), AppFlowy (share with members, guest editors, stop sharing, shared-with-me list; verified)
Priority: P1 Effort: L Depends on: PGS-001, COL members
Existing code: `packages/core/src/share*`, share channels, worker rooms
Summary: Share a page with specific people or a group with a permission level. Local-only workspaces do not show sharing.
Acceptance: see PGS-021 for the permission model; shared pages appear in a "Shared with me" section for the receiver; stop sharing removes access and keys on the next sync.
Sub-features:

- [ ] PGS-020.1 Share dialog and invite flow.
- [ ] PGS-020.2 Shared with me list.
- [ ] PGS-020.3 Stop sharing and key rotation.
- [ ] PGS-020.4 Guest access (limited to one page tree).

### PGS-021 [ ] Permission model

Source: AppFlowy (four page-level permissions, inheritance by child pages, groups; the space-level matrix is unknown, verified at the claim level only, not security tested), Notion (full access, edit, comment, view)
Priority: P1 Effort: L Depends on: PGS-020
Existing code: none (leagues and rooms have their own membership code)
Summary: Four levels: full access, can edit, can comment, can view. Child pages inherit unless overridden. A permission check function in core is the single place permissions are decided, and every API handler and sync path calls it.
Acceptance:

- A property-based test generates trees, grants and overrides and checks the effective permission against a reference model.
- A user without access cannot learn a page's title through search, mentions or backlinks.
- Revoking takes effect on the next sync and the client drops local copies it is no longer allowed to hold (with a warning).
  Sub-features:
- [ ] PGS-021.1 Effective permission function and reference-model tests.
- [ ] PGS-021.2 Inheritance and override UI.
- [ ] PGS-021.3 Groups.
- [ ] PGS-021.4 Search, mention and backlink leak tests.
- [ ] PGS-021.5 Threat model document.

### PGS-022 [ ] Publish to the web

Source: Notion (publish), AppFlowy (publish to web, verified at the claim level), Obsidian (Publish)
Priority: P3 Effort: L Depends on: PGS-021, worker
Existing code: worker (no static page hosting today)
Summary: Publish a page as a read-only public site with a slug, optional custom theme, and search engine controls. Published content is an exported static snapshot, regenerated on demand.
Acceptance:

- Nothing is published without an explicit confirm that lists the pages and assets that become public.
- Published pages have no access to private data and strip comments, history and unreadable links.
- Unpublish removes the content within a minute and returns 410.
- Rate limits and size caps apply to publishing.
  Sub-features:
- [ ] PGS-022.1 Snapshot renderer (blocks to static HTML, sanitized).
- [ ] PGS-022.2 Worker storage and routes with caps.
- [ ] PGS-022.3 Slug management and unpublish.
- [ ] PGS-022.4 Theme and SEO options.
- [ ] PGS-022.5 Privacy review checklist.

## Offline, sync and backup

### PGS-030 [ ] Offline-first guarantee

Source: AppFlowy (native apps operate offline; universal offline read and write across all content is a proposal, not verified), Learning HUB (local-first already)
Priority: P0 Effort: M Depends on: db package
Existing code: `packages/db`, `OfflineBanner.tsx`, `PwaRegister.tsx`
Summary: Every workspace feature must work with no network except the ones that are inherently online (marketplace, embeds, publish). A test mode runs the Playwright suite with the network blocked.
Acceptance:

- A CI job runs the core flows (create page, edit blocks, create database, add rows, open dashboard) offline.
- Online-only features show a clear state and queue writes where safe.
  Sub-features:
- [ ] PGS-030.1 Offline Playwright job.
- [ ] PGS-030.2 Online-only feature registry and consistent UI state.
- [ ] PGS-030.3 Write queue for publish and share actions.

### PGS-031 [ ] Sync status and conflict visibility

Source: AppFlowy (sync status visibility; background sync; verified at the claim level)
Priority: P1 Effort: M Depends on: existing sync
Existing code: `packages/db/src/sync.ts`, `cloud-sync.ts`
Summary: A sync indicator per workspace (up to date, syncing, offline, error with reason) and a conflict log that records every automatic merge decision for blocks and rows.
Acceptance: the indicator never says "up to date" while changes are queued; the conflict log can be opened and shows who and what won.
Sub-features:

- [ ] PGS-031.1 Status component and states.
- [ ] PGS-031.2 Conflict log storage and viewer.
- [ ] PGS-031.3 Manual "sync now" and pause.

### PGS-032 [ ] Backup and restore

Source: AppFlowy (workspace backup and restore; details unknown), Obsidian (vault is plain files), Learning HUB (`packages/db/src/backup.ts` exists)
Priority: P1 Effort: M Depends on: PGS-001
Existing code: `packages/db/src/backup.ts`, `archive-limits.ts`
Summary: Full workspace export as a single archive (database dump, assets, a Markdown tree for human reading) and restore into a new or existing workspace with a dry-run report. Scheduled automatic local backups with retention.
Acceptance:

- Restore is tested against a destructive-safe fixture: the test uses a throwaway database only, never user data.
- A dry run lists what would be created, changed or skipped, before anything is written.
- Backups are encrypted with a user passphrase when it is set.
  Sub-features:
- [ ] PGS-032.1 Archive format and writer.
- [ ] PGS-032.2 Restore with dry run.
- [ ] PGS-032.3 Scheduled local backups with retention.
- [ ] PGS-032.4 Encrypted backups.
- [ ] PGS-032.5 Markdown tree export inside the archive.

### PGS-033 [ ] Version history for pages

Source: AppFlowy (version history panel with snapshots, preview and restore; announced and shipped status is mixed across sources, treat as unverified), Notion (page history), Obsidian (File recovery)
Priority: P1 Effort: L Depends on: BLK-030
Existing code: none
Summary: Automatic snapshots (on idle, on close, hourly) kept for 30 days locally and longer if synced. A history panel shows a timeline with a diff view and restore-as-copy or restore-in-place. Restore itself is undoable.
Acceptance:

- Snapshot storage is deduplicated by block hash so 100 snapshots of a mostly unchanged page stay small.
- Restore in place creates a pre-restore snapshot first.
- Diff view highlights added, removed and changed blocks.
  Sub-features:
- [ ] PGS-033.1 Snapshot store and dedupe.
- [ ] PGS-033.2 Snapshot policy and retention.
- [ ] PGS-033.3 History panel with diff.
- [ ] PGS-033.4 Restore with safety snapshot.

### PGS-034 [ ] Settings store and sync

Source: AppFlowy (settings sync across devices for language and date and time formats; cache clearing may remove local recordings, so it is not established as safe), Learning HUB
Priority: P2 Effort: M Depends on: existing settings
Existing code: `app/settings/page.tsx`, `lib/updates.ts` settings storage
Summary: One typed settings registry (appearance, language, date and time formats, week start, calendar, shortcuts, editor behaviors) with per-key scope (device or synced). Language, date formats and week start sync.
Acceptance:

- Each key has a default, a scope and a migration.
- A "Clear cache" action only removes regenerable data (thumbnails, render caches) and shows what it will remove. It never touches user content, recordings, assets or backups.
- Storage location, when shown, is read-only unless a migration is implemented and tested on a throwaway profile.
  Sub-features:
- [ ] PGS-034.1 Registry and scopes.
- [ ] PGS-034.2 Synced keys.
- [ ] PGS-034.3 Safe cache clearing with preview of contents.
- [ ] PGS-034.4 Shortcut map editor on top of `shortcut-overrides.ts`.
- [ ] PGS-034.5 Date and time formats, week start (Saturday option), Hijri toggle.

## Research input

`../research/notion-inventory-03-templates.md` (Notion templates, database templates, buttons, repeating templates) is the source for the template items (PGS-012 and LRN-003). Uncertainty is kept on default-New behavior, repeating triggers, duplication and timing, and no idempotency guarantee is assumed for any template or repeat action: a repeat that fires twice must be treated as possible until we design and test it.

`../research/notion-inventory-04-sharing.md` (Notion sharing, permissions, publishing) informs PGS-021, PGS-022 and COL-030. Tier and disclosure claims are dated. Inferred designs there are not current Learning HUB behavior, and no broadest-access rule is assumed beyond what the source states.

`../research/obsidian-inventory-09-daily-notes.md` (Obsidian daily notes) informs the daily page and Today integration. Periodic variants and duplicate-name resolution are unknown. Its date-property integration repeats earlier corroboration and earns no extra feature credit.

`../research/obsidian-inventory-10-publish.md` (Obsidian Publish) informs PGS-022 (publishing). No deployment or security audit was done by the researcher, so its privacy and inclusion rules are source statements, not verified behavior, and domain and plan details are dated. Publishing in Learning HUB is a design decision for the maintainers; nothing here authorizes publishing anything.

`../research/obsidian-inventory-13-templates.md` (Obsidian templates delta) is cross-referenced only: its variable, property and daily-note rules repeat items already specified here and in the daily notes chunk.
