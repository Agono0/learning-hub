# AppFlowy Feature Inventory - Chunk 7: Collaboration / Sharing

Scope: user-facing collaboration and sharing capabilities. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- G-SHARE: https://appflowy.com/guide/share-your-work
- G-PAGE: https://appflowy.com/guide/page-level-permissions
- G-SPACE: https://appflowy.com/guide/space-level-permissions (indexed, but failed to render twice in this pass; space-level facts come from B-140 and G-PAGE instead)
- B-140: https://appflowy.com/blog/appflowy-updates-space-permissions-member-groups-database-rollups-and-more (v0.14.0, Sept 2026)
- B-WEB: https://appflowy.com/blog/appflowy-updates-web-real-time-editing-mentions-gpt-5-and-more (v0.9.7, Aug 2025)
- B-120: https://appflowy.com/blog/appflowy-updates-version-history-inline-comments-ai-meeting-notes-and-more (v0.12.0)
- B-125: https://appflowy.com/blog/appflowy-updates-tab-management-database-row-comments-board-colors-and-more (v0.12.5)
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- G5: https://appflowy.com/guide/v0-13-0-New-Features-and-Bug-Fixes
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md

## 1. Real-time collaboration

### 1.1 Real-time multi-user editing

- Behavior/UX: A newer syncing protocol (v0.9.4) optimizes multi-user and multi-device sync; AppFlowy Web supports real-time collaborative editing across the whole web app including Grid and Kanban, with no browser refresh needed (v0.9.7). v0.13.0 improved sync further (more merge workers per workspace, improved conflict merging). Status: verified. Sources: CL (v0.9.4, v0.9.7), B-WEB, G5 (item 8).
- Data-model hint: CRDT-based shared documents (verified as documented for storage/sync via `yrs`; see chunk 4, B-CAL); per-workspace merge workers merge concurrent updates (verified as described, G5).
- Proposed test: Two clients editing one document see each other's changes without refresh; concurrent edits to different blocks both survive.

### 1.2 Comments

- Behavior/UX: Inline comments in documents: highlight text or pin a comment to a block; emoji reactions on comments; comments stay tied to the reviewed content. Comments on database row pages (viewable on mobile; block-level comments with reactions and @mentions shipped v0.12.5). Mentioned teammates are notified in-app and via mobile push. Status: verified. Sources: G4 (item 2), B-120, B-125, G5 (item 7).
- Data-model hint (proposal): comments anchor to a text range or block id, stored as a per-page comment thread list separate from document content.
- Proposed test: A pinned comment stays attached after unrelated edits; a mention in a comment triggers an in-app notification for the mentioned teammate.

### 1.3 Notifications

- Behavior/UX: In-app notification center tracks mentions, reminders, and activity updates (v0.11.4, desktop and mobile). Mobile push notifications for mentions, page invites, and permission changes (v0.10.3), with a setting to enable/disable mobile push. Email notifications for person mentions (chunk 1). Status: verified. Sources: CL (v0.11.4, v0.10.3).
- Data-model hint (proposal): notification records keyed by recipient with type, source page, and read state; push gated by a per-device setting.
- Proposed test: A mention with notify enabled produces an in-app center entry and a mobile push; disabling push in settings stops the push but not the center entry.

## 2. Sharing pages

### 2.1 Share with workspace members

- Behavior/UX: Share button on a page; Copy link gives a page link members can open in a browser; private pages can be shared to specific members by email invite, defaulting to view-only, changeable to edit. Bulk-adding collaborators with Can view / Can edit via the Share menu is supported. Members with access to a parent page can view all of its subpages. Status: verified. Sources: G-SHARE, CL (v0.9.8).
- Note: the share guide describes two permission levels (view/edit); the newer page-level permissions guide describes four levels. Treat G-PAGE as current; see 3.1.
- Data-model hint (proposal): share entries map (user, page subtree, role); link access resolves against workspace membership.
- Proposed test: A member opens a shared private page via link after email invite; a non-invited member's link access is denied.

### 2.2 Guest editors

- Behavior/UX: Invite non-members by email to collaborate on selected pages without workspace membership; guests get an email invitation, appear under People with access with a Guest tag, and show Pending until accepted. Default Can View, changeable. First-time guests accept via email or open the shared page URL directly and sign in with the invited email; after first access, later shared pages open directly. Guests see shared pages in their Shared with me section. Guests never get general space/workspace access. Pro plan: up to 100 guests per the share guide. Status: verified. Sources: G-SHARE, G-PAGE, CL (v0.9.4).
- Data-model hint (proposal): guest entries bind an email/identity to specific page subtrees only; acceptance flips invite state from Pending.
- Proposed test: A guest sees only shared pages and their permitted children; the workspace's other content stays inaccessible; invite status flips from Pending after first sign-in.

### 2.3 Stop sharing

- Behavior/UX: Remove access per person (member or guest) from People with access via Remove Access. Removing a direct page permission does not necessarily revoke all access: space, parent-page, or Group-derived access may remain. Status: verified. Sources: G-SHARE, G-PAGE.
- Data-model hint (proposal): effective permission is computed over all grant sources at access time, so removing one grant recomputes from the rest.
- Proposed test: After removing a direct grant, a user with space-level access keeps that access; a user with no other grant loses access.

### 2.4 Publish to web

- Behavior/UX: Share > Publish tab publishes a page for public viewing; customizable URL slug; Visit site opens the published page; Unpublish any time. Publishing a parent page does NOT publish its subpages (they become inaccessible publicly per the guide's note and FAQ). Self-hosted instances enable Publish, Copy Link to Share, and Custom URLs by configuring web server URLs in Settings. Status: verified. Sources: G-SHARE, CL (v0.8.1).
- Data-model hint (proposal): a publish record maps slug to page id with a live snapshot/render pipeline; unpublish deletes the record.
- Proposed test: A published page renders publicly at its slug; its subpages 404/are inaccessible publicly; after unpublish the slug stops serving.

### 2.5 Shared with me

- Behavior/UX: A Shared with me section lists all pages shared with the user; shared pages are viewable and editable (per permission) on mobile too. Status: verified. Sources: CL (v0.9.4), G-PAGE.
- Data-model hint (proposal): reverse index from grantee to shared page ids.
- Proposed test: A page shared with the user appears in Shared with me on all their devices.

## 3. Permissions model

### 3.1 Page-level permissions (four levels)

- Behavior/UX: Four levels with a published capability matrix: Full access (view, comment, edit, create child pages, manage sharing, move/trash/delete, view history), Can edit (view, comment, edit, create child pages, view history; cannot manage sharing or move/trash/delete), Can comment (view + comment only), Can view (read-only). Pages can be shared with members, guest editors, or workspace Groups. Database row pages are independently shareable in principle, but inherit permissions from the parent database and cannot be overridden at row level; change the parent database's permissions to change row access. Status: verified. Source: G-PAGE.
- Data-model hint: Verified as documented (G-PAGE): permission resolution order is direct page-level permission > parent page permission > space-level permission; the most specific grant wins, and can raise or lower access. Inherited vs direct access are distinguished explicitly.
- Proposed test: Space grants Can view, page grants Can edit: the user edits the page. Space grants Can edit, page grants Can view: the user is read-only on that page. A Can comment user cannot create child pages or view history.

### 3.2 Child-page inheritance

- Behavior/UX: Sharing a parent page propagates access through its subtree; Full access / Can edit can create child pages within the shared subtree; Can comment / Can view cannot. Status: verified. Source: G-PAGE.
- Data-model hint (proposal): permission evaluation walks up the page tree to the nearest explicit grant.
- Proposed test: A user with Can edit on a parent creates a child page under it; a Can view user sees the subtree read-only.

### 3.3 Groups

- Behavior/UX: Workspace Groups are created in Settings > Workspace > People > Groups tab (name + members). Pages can be shared with a Group at any of the four levels; membership changes take effect without editing individual page shares. A guest editor with Full access cannot manage workspace Group access (not a member). v0.14.0 also surfaces group management under Settings > Members. Status: verified. Sources: G-PAGE, B-140.
- Data-model hint (proposal): groups are workspace-level entities referenced by share grants; effective permission expands group membership at evaluation time.
- Proposed test: Adding a member to a Group grants them the Group's page access without touching the page's share list.

### 3.4 Space-level permissions

- Behavior/UX: Space-level permissions control who can view or edit content at the space level. Custom Spaces control which users and Groups can access them; spaces can stay restricted while individual pages are shared to specific collaborators or guests. Space and page permissions combine, with page-level grants more specific. A space can be Private or Custom with "Everyone else: No access". Status: verified. Sources: B-140, G-PAGE. The dedicated space-permissions guide page failed to render (two attempts); detailed space-level matrix unknown.
- Data-model hint (proposal): space grants are the lowest precedence layer in the resolution chain (verified as documented chain position, G-PAGE).
- Proposed test: A member excluded from a Custom space cannot open its pages unless granted page-level access; a guest with page access inside a restricted space opens only that page.

### 3.5 Admin controls for sharing (self-hosted)

- Behavior/UX: Guest invite approval: workspace-owner guest invitations enter a pending queue; admins are emailed and approve/reject from the admin dashboard; owners can see whether an invite awaits admin approval or invitee acceptance. Signup whitelist: admins restrict registration to approved domains/emails, toggleable without redeploy. Status: verified. Source: G4 (self-hosted section).
- Data-model hint (proposal): invite records carry an approval state machine (pending-admin, pending-invitee, accepted).
- Proposed test: With approval enabled, no invite email goes out before admin approval; rejection notifies the owner and the guest never receives access.

## 4. Workspace membership

### 4.1 Inviting members and member management

- Behavior/UX: Members can be invited via copied invite links; the Settings Members tab shows member avatar and joined time; pending members are manageable via Settings > Members. Status: verified. Sources: CL (v0.9.1, v0.9.8).
- Data-model hint (proposal): invite links carry a workspace-scoped token; pending members are invite records not yet accepted.
- Proposed test: An invite link opens a join flow; pending invites can be revoked before acceptance.

### 4.2 Workspace user profiles

- Behavior/UX: Users customize avatar, about me, and profile card banner. Status: verified. Sources: CL (v0.9.9).
- Data-model hint (proposal): profile fields are workspace-scoped user metadata.
- Proposed test: An updated avatar shows on the user's mentions and share entries.

## 5. Addendum to chunk 2 (databases), from v0.14.0 (B-140)

Newer than chunk 2's sources; belongs to the databases area:

- Rollup visualization: display rollup values as a progress bar or ring. Status: verified.
- Created by and Last edited by: automatic per-record author properties. Status: verified. (Extends the Created time / Last modified pair in chunk 2 section 1.2.)
- Group by Relation property. Status: verified. (Chunk 2 section 4.3 listed select or relation for grid grouping; this confirms relation grouping as a shipped v0.14.0 headline.)
- Relations in database templates: Relation properties usable in database (row) templates. Status: verified.
- Upcoming (proposal/upcoming, verified as announced): Database Form view; database cell undo/redo; Side Peek mode for records; WIP: database version history, moving rows between databases. Source: B-140.
- Calendar on web: monthly and weekly calendar views creatable/editable in AppFlowy Web (v0.9.7), which also resolves chunk 4's day/week uncertainty toward "week exists on web". Status: verified for web weekly; day layout still unknown. Source: B-WEB.

## 6. Gaps and unknowns

- The space-level permissions guide page would not render; the detailed space permission matrix (levels beyond view/edit and No access) is unknown.
- Published-page SEO/indexing behavior (a user FAQ asks about search-engine/AI indexing; no official answer observed): unknown.
- Guest limits on Free vs the stated Pro "up to 100 guests": Free-tier guest allowance unknown.
- Comment resolution/archive workflows: not described in observed sources: unknown.
