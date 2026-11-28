# 09.01 Collaboration, comments and notifications

Research: `../research/appflowy-inventory-07-collaboration-sharing.md` (real-time editing, comments, notifications, sharing, permissions). The research states these are documented claims, not security tested, and that the space-level permission matrix is unknown. Learning HUB is local-first, so collaboration is built after the block model, and starts with a decision record.

## What exists

Live study rooms and boss raids over WebSocket Durable Objects (`apps/worker/src/study-room.ts`, `boss-raid.ts`, `league-room.ts`), device-key identity (`identity-crypto`, join assertions), and encrypted device sync (`packages/db/src/sync.ts`). No document co-editing, no comments, no presence in documents.

### COL-001 [ ] Collaboration architecture decision record

Source: general (CRDT versus operation transform versus server-ordered ops), AppFlowy (real-time editing exists; internals not documented in the sources used)
Priority: P0 for collaboration, blocks COL-010 Effort: M Depends on: BLK-030
Existing code: none
Summary: Write `docs/adr/` records choosing the merge model for blocks, text runs and database rows with a prototype for each candidate and measurements. Options: (a) a sequence CRDT for text plus a tree CRDT with fractional indexes for blocks, (b) server-ordered operation log through a Durable Object per page, (c) last-writer-wins per field for databases with CRDT only for text.
Acceptance:

- The ADR lists constraints (offline edits for days, encryption so the server cannot read content, small bundle) and picks one with test evidence: merge two devices' week-long offline edits and compare outcomes.
- A decision on how end-to-end encryption and server-side ordering coexist (the server orders opaque encrypted ops).
  Sub-features:
- [ ] COL-001.1 Prototype A: CRDT for text and tree.
- [ ] COL-001.2 Prototype B: ordered op log through a Durable Object.
- [ ] COL-001.3 Benchmark and failure-case suite (concurrent move into each other, split and merge races).
- [ ] COL-001.4 ADR with the decision and a migration plan from current sync.

### COL-010 [ ] Real-time co-editing of pages

Source: Notion, AppFlowy (multi-user editing, verified at the claim level)
Priority: P2 Effort: L Depends on: COL-001, PGS-021
Existing code: none
Summary: Several people edit the same page at once with live cursors and selections, names and colors, with convergence guaranteed by the chosen model.
Acceptance:

- Two clients typing in the same block converge to the same text after a network partition heals (property test with random edit scripts).
- Presence shows within 300 ms on a good link and disappears 10 s after disconnect.
- A viewer with read-only permission cannot send edits and the server rejects them (tested at the worker).
  Sub-features:
- [ ] COL-010.1 Op transport over a Durable Object per page, with body and rate caps.
- [ ] COL-010.2 Live cursors and selections with names.
- [ ] COL-010.3 Block-level lock hint while a user is editing a table cell or a code block.
- [ ] COL-010.4 Offline queue and reconnect merge.
- [ ] COL-010.5 Remote edits excluded from local undo (BLK-039.3).

### COL-011 [ ] Database multi-user edits

Source: Notion, AppFlowy
Priority: P2 Effort: L Depends on: COL-010, DBS-001
Existing code: none
Summary: Cell-level merge rules: last writer wins per cell with a vector clock, with merge rules for multi-select (set union with tombstones) and checklists. Row order uses fractional positions.
Acceptance: concurrent edits to different cells of one row both survive; concurrent edits to one cell show the winner and log the loser in the conflict log (PGS-031.2).
Sub-features:

- [ ] COL-011.1 Per-cell clocks.
- [ ] COL-011.2 Set merge for multi-select and tags.
- [ ] COL-011.3 Conflict log entries.

### COL-020 [ ] Comments and threads

Source: Notion (comments), AppFlowy (inline comments on documents, row comments viewable on mobile; verified)
Priority: P1 Effort: L Depends on: BLK-029, PGS-021
Existing code: none
Summary: Comment on a text range, on a block, on a page, or on a database row. Threads with replies, resolve and reopen, and mentions.
Data model: `comment_threads(id, page_id, anchor JSON, resolved_at, created_by)`, `comments(id, thread_id, author, body_runs JSON, created_at, edited_at, deleted_at)`.
UX: a margin indicator, a side panel of threads, filter by open or resolved, jump to anchor.
Acceptance:

- A thread keeps its anchor through edits (range tracking, BLK-029.3) and shows "text removed" if the range is deleted.
- Deleting a comment keeps the thread structure if replies exist ("deleted comment" stub).
- Comments are included in backups and sync, and excluded from published pages (PGS-022).
  Sub-features:
- [ ] COL-020.1 Schema and repository.
- [ ] COL-020.2 Anchoring for range, block, page, row.
- [ ] COL-020.3 Thread UI, resolve, reopen, edit, delete.
- [ ] COL-020.4 Mentions in comments (BLK-026).
- [ ] COL-020.5 Reactions.

### COL-021 [ ] Notification center for collaboration

Source: AppFlowy (notifications through a bell; mention notifications; verified), Learning HUB (notification center exists)
Priority: P1 Effort: M Depends on: COL-020
Existing code: `packages/core/src/notification-center`, `NotificationCenter.tsx`, `NotificationBell.tsx`
Summary: Events: mention, comment reply, page shared with you, access removed, assignment (DBS-017), reminder. Each has in-app, push and email channels set per event type in the recipient's settings.
Acceptance:

- Every channel is opt-in per event type except in-app.
- A mention of someone without access creates no notification (BLK-026).
- Muting a page or thread suppresses all channels for it.
  Sub-features:
- [ ] COL-021.1 Event types and channel settings.
- [ ] COL-021.2 Mute per page and thread.
- [ ] COL-021.3 Digest option (daily summary).

### COL-030 [ ] Members, groups and invitations

Source: AppFlowy (invite members, groups, workspace profiles; verified at the claim level)
Priority: P2 Effort: L Depends on: PGS-007, identity
Existing code: `identity-crypto`, device keys, guilds in `packages/core/src/guilds`
Summary: Invite by link or code with an expiry, roles (owner, admin, member, guest), groups for permissions, and member profiles (name, avatar, optional bio).
Acceptance:

- Invite links expire (default 7 days), are single-use or counted, and are hashed at rest (as the shared-materials invites do).
- Removing a member rotates the workspace key before further sync.
- Profiles show only fields the member chose to share.
  Sub-features:
- [ ] COL-030.1 Invitations.
- [ ] COL-030.2 Roles and groups.
- [ ] COL-030.3 Key rotation on removal.
- [ ] COL-030.4 Member profiles.

## Research input for extensibility

`../research/obsidian-inventory-03-plugins.md` (Obsidian community plugins and extension points) informs any future plugin system for Learning HUB. Its sandbox and permission conclusions are design reasoning, not verified limits, and catalog rows or generic extension points are not counted as unique spec entries. No plugin system is committed here: it needs its own ADR, because plugins would see learner data (reviews, notes) and the existing privacy rules in `docs/` apply.

`../research/obsidian-inventory-05-sync.md` (Obsidian Sync) informs COL-001, COL-011 and COL-030. Its encryption, service and quota statements are the vendor's own claims, not audits. Canvas conflict parity is inferred. Shared-vault roles are unknown and must not be assumed for our roles model.

`../research/wonderspace-inventory-06-accounts-community.md` (WonderSpace accounts and community) informs COL-030 only at the claim level. Pricing and terms are source-observed only (the 2023 terms are observations, not legal verification). Renewal, refund and data guarantees are not inferred.

Research input: `../research/anytype-inventory-03-collaboration-sharing.md` (ideas only, license unverified; the Space/Channel rename is inferred, not confirmed).
Research input: `../research/anytype-inventory-04-sync-encryption-api.md` (sync, encryption and API; ideas only).
