# Pages and workspace core, bundle 2a

This is a pure contract layer, not a running page editor or storage migration.
It is partial PGS-001/002/004/007/165 and KNW-001/004. No spec checkbox is closed.

`@learning-hub/core/pages` exposes stable ULID page metadata, immutable create,
metadata patch, move, soft-delete and restore operations. It reuses the merged
block model's IDs, fractional ordering and inline reference types. Metadata and
block bodies are separate, so a caller can still display metadata when a body
cannot be loaded. The storage adapter must commit every returned changed row in
one transaction. Pure functions do not save anything or publish events.

All reads and writes require a workspace scope. Missing or cross-workspace
parents fail closed. Duplicate titles are allowed. Creation and moves enforce
12 levels, detect cycles, refuse locked destinations, and retain stable IDs.
A lock cannot be bypassed with a combined unlock-and-edit patch. Kind and
ownership cannot be changed through metadata patches. Move rebalances the
whole destination sibling set atomically, including tied imported positions.

Trash marks the live subtree with a unique deletion operation ID. Earlier
trashed descendants retain their own operation. Restore revives only the
selected subtree's matching operation. A missing or still-trashed parent moves
the restored root to the workspace root and returns the missing parent's ID
for a caller-visible notice. Deletion and restore do not perform asset cleanup,
permanent purge, permission checks or synchronization.

Canonical paths use IDs. Optional ASCII slugs fold Latin accents, reserve app
route words and avoid numeric-only slugs. Arabic titles get no invented
transliteration. Callers must supply every existing slug and retained slug
alias in the same workspace when allocating a slug, then enforce uniqueness
transactionally. Renaming a title does not mutate any stored slug or link.

Link extraction produces one row per page/block inline reference occurrence.
Resolution is workspace-scoped and refuses ambiguous titles or aliases. An
unavailable authoritative ID never falls back to a similar title. Broken links
retain typed targets. Index rows do not copy a resolved target title. For block
references, the caller must provide referenced blocks as well as source blocks;
missing/deleted blocks remain unresolved. The database adapter must update the
index in the same transaction as a block write and enforce alias uniqueness.

## Compatibility and remaining work

Existing numeric note IDs, note rows, content and note API behavior are entirely
unchanged. Bundle 2b will add an additive page projection and retain note-ID
aliases rather than destructively rewriting or deleting notes while import and
export work is in flight. That storage bridge is not implemented in 2a.
Migration slot 042 is reserved for the later persistence slice, subject to
integration-time numbering. This PR adds no migration, schema, dependency,
economy, sync, secret handling, endpoint, UI or scheduled worker change.

Tests cover immutable operations, locks, cycles, depth limits, duplicate titles,
5,000-page traversal, deletion groups, missing-parent restore, slug collisions,
Arabic folding, ambiguous targets, cross-workspace filtering, link occurrence
identity and rename safety. These are Node unit checks, not browser,
screen-reader, persistence, transaction, performance-profile or sync proof.
