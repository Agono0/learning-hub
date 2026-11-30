# Local pages, workspace and legacy note projection, bundle 2b

This slice is stacked on bundle 2a. It adds local transactional storage, scoped
API handlers and a responsive page workspace at `/p`. It is partial
PGS-001/002/004/007 and KNW-001/002/004. It is not a replacement for the full
block editor, workspace permissions, collaboration or sync.

## Storage and compatibility

Migration 044 adds `page_workspaces`, `workspace_pages`,
`workspace_page_bodies`, `workspace_page_aliases` and `workspace_page_links`.
The integrator assigned slot 044 after plan lifecycle 043 merged. Schema
and registry additions are additive. Existing numeric notes and their import,
export, card links and APIs remain unchanged and authoritative.

The explicit "Import legacy note snapshots" action creates one read-only page
per legacy note, preserving the exact original content separately from its
converted block body. `note:<numeric-id>` aliases remain stable. Repeating the
action creates only missing projections and never refreshes or overwrites an
existing snapshot. The UI labels snapshots read-only and links to Notes. A
later edit in Notes does not update the page, and a page write never updates a
note. This is deliberate one-way snapshot compatibility, not two-way sync.

New pages store Markdown through the merged block parser. Parse/export is not
byte-identical serialization for arbitrary Markdown. Page metadata remains
readable when a body row is unavailable. Imported snapshots retain exact source
bytes. Creating and saving pages updates their link index in the same write
transaction. This slice rebuilds a workspace's links synchronously after writes;
it does not claim the future incremental index or 5,000-backlink latency target.

Soft deletion and restoration apply the pure operation-scoped subtree rules.
Locked pages and locked ancestors reject edits. A restored subtree with an
unavailable parent returns a root-fallback notice. No permanent purge or asset
garbage collection is implemented. Backlinks are capped at 200 with no pagination
UI yet. References arise from the block model's typed refs, not arbitrary text
that merely looks like a link.

## Local-only boundary

All five new tables are excluded from inbound merge in `sync.ts`. The outbound
cloud snapshot removes them immediately before the existing encryption/upload
path in `cloud-sync.ts`. The ordinary whole-database backup still contains the
page data. Tests execute a mock cloud upload and inspect its actual body, verify
local backups retain rows, and verify incoming snapshots cannot overwrite local
pages. No provider, encryption, secret, credential or wire-protocol change.

Workspace scope is explicit on every page request. It is data partitioning
inside the existing local app, not a multi-user authentication/authorization
layer. Nothing is published or shared. Workspaces have a local limit of 20;
active workspace is device-local. There are no separate memberships or keys.

## UI and API

`/p` provides workspace creation/selection, a nested page navigation list, new
pages, title/Markdown editing, save, lock/unlock, move-to-parent, trash/restore
and the explicit snapshot import action. Unsaved changes are guarded on internal
page actions and browser unload. Browser history navigation asks before discarding dirty edits. A refusal restores
the accepted URL without replacing the editor contents. The page list uses a fixed 44px windowed tree with ARIA level, sibling position,
set size and expansion state. Arrow keys, Home/End, Enter and Space support
selection/open/expansion, with left/right mirrored in RTL. Only expanded
subtrees enter the visible list; storage still loads all workspace metadata,
so this is not lazy server child fetching. No drag/drop, F2/Delete/context-menu
keyboard actions, synced favorites, page properties editor, cover assets,
alias editor, slug routes, collaboration, command palette or global sidebar
entry are claimed. Title filtering is workspace scoped; an explicit API query
is capped at 200, while local tree search filters the loaded list. Local recents
cap at 20 per workspace/device, exclude trash in display and never sync. The page
header edits a short icon and copies the stable query URL. All are local-only. Canonical `/p?pageId=<id>` links support reload and history selection on web and
native static export. Page IDs are resolved locally, never enumerated at build time. The app's
existing global navigation is unchanged.

API: GET/POST `/api/workspaces`; GET/POST `/api/pages`; GET/PATCH/DELETE
`/api/pages/[id]`; POST `move` and `restore` beneath that route. Every page API
requires `workspaceId`. Import snapshots is a POST action, never a mutating GET.
Runtime-neutral handlers are registered for the existing hub/native transport.
No new dependencies, economy changes, scheduled workers or service endpoints
outside this local page API are introduced.
