# 09.15 Workspace lifecycle

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`online_identity`, `online_prefs`, `online_servers`; no workspace tables), `packages/db/src/migrations/runner.ts` (idempotent ordered steps) and COL-030 to COL-035. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A workspace is the container every other shared object hangs from, so its lifecycle decides what happens to pages, comments, history and attachments when it is renamed, archived or deleted. These entries fix that, and they assume the membership and permission rules already stated.

### COL-180 Creating a workspace

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-180.1 to COL-180.3
- **What it does:** States what a new workspace starts with and what it does not, so creation is one action with no hidden defaults.
- **Rules and edge cases:**
  1. Creating a workspace sets: a name, the creator as sole owner, the default member role from COL-131, AI off (COL-134), comments visible to all members (COL-132), and history retention at the workspace default.
  2. The creator is asked for nothing else at creation; every other setting has a stated default and is reachable later.
  3. A new workspace contains no pages, no sample content and no starter deck.
  4. The workspace name is required and capped at 120 characters (proposal); a duplicate name within the same account is allowed, because ids distinguish them.
  5. Creation writes the first activity log entry naming the creator, so the log is never empty.
  6. Creation writes the first membership event (`owner`), so membership replay has a starting point (HIS-171).
  7. A workspace created offline is created locally with a client-generated id and syncs when the connection returns, with the same id.
  8. A creation that fails on the server leaves no local workspace, because the local row is written after the server id is known, or reconciled by id if offline.
  9. A learner may own at most 20 workspaces (proposal) on the current plan; beyond that creation is refused with the count and the limit.
  10. Deleting the last workspace is allowed; a learner can have none.
- **Data:** `workspaces` (id, name, owner, created_at, settings columns), `workspace_members`, `membership_events`.
- **API and events:** `POST /api/workspaces`; events `workspace.created`.
- **UI:** one-field creation dialog with the defaults listed underneath.
- **Repo placement:** workspace routes in `apps/web/src/server/handlers/`, `packages/db/src/schema.ts`.
- **Dependencies:** COL-130, COL-131, HIS-171, HIS-029.
- **Acceptance:**
  - [ ] A new workspace has the stated defaults, asserted field by field.
  - [ ] Creation writes one activity entry and one membership event.
  - [ ] An offline creation syncs with the same id.
  - [ ] Creation over the plan limit is refused with numbers.
- **Test plan:** route tests asserting defaults; an offline creation test; a limit test.
- **Sources:** none external. The 120 character and 20 workspace figures are proposals.
- **Arabic and RTL:** The name field follows the text direction of what is typed; the defaults list is plain label and value rows.
- **Baseline:** [ ] No workspace model exists. `online_servers` and `online_identity` hold local online state only.

### COL-181 Renaming and describing

- **Parent / sub-features:** parent COL-180, children COL-181.1 to COL-181.3
- **What it does:** States what a rename changes and what it must not, since a name appears in history, notifications and exports.
- **Rules and edge cases:**
  1. A rename changes the workspace name only. It does not change the id, the member list, the pages or any stored reference.
  2. A rename is recorded in the activity log with the previous and new name.
  3. History entries and notifications already sent keep the name they were written with, because they are records; a reader who clicks through lands on the current name.
  4. A rename is visible to members on next load and does not push a notification.
  5. A description field is optional, capped at 500 characters (proposal), and appears on the invite acceptance screen (COL-150).
  6. A rename by a non-owner with manage permission is allowed and recorded with their name as actor.
  7. Renaming to an empty string is refused; the field must contain at least one non-space character.
  8. A rename during a first sync does not restart the sync.
  9. A renamed workspace's exports state the name at export time, not the current name.
  10. A test asserts that renaming changes no page id and no member row.
- **Data:** `workspaces.name`, `description`, `updated_at`.
- **API and events:** `PATCH /api/workspaces/:id`; events `workspace.renamed`.
- **UI:** rename dialog; activity log line with both names.
- **Repo placement:** workspace routes, activity writer.
- **Dependencies:** COL-180, COL-031, HIS-152.
- **Acceptance:**
  - [ ] A rename changes no id, proven by a full row comparison.
  - [ ] The activity entry holds both names.
  - [ ] An empty name is refused.
  - [ ] An export states the export-time name.
- **Test plan:** route tests with row comparison; an export assertion.
- **Sources:** none external. The 500 character description cap is a proposal.
- **Arabic and RTL:** Names follow `dir="auto"` wherever they appear; the dialog's character counter uses locale digits.
- **Baseline:** [ ] No workspace model exists.

### COL-182 Archiving a workspace

- **Parent / sub-features:** parent COL-180, children COL-182.1 to COL-182.3
- **What it does:** States what archiving means, because it is the action people use when they are not ready to delete but want the workspace out of the way.
- **Rules and edge cases:**
  1. Archiving makes a workspace read-only for every member including the owner: no edits, no comments, no new members, no invites.
  2. Archived workspaces disappear from the main list and appear under an Archived section with a restore action.
  3. Content stays searchable only when the learner includes archived workspaces in the search scope; the default excludes them (COL-120).
  4. Notifications for an archived workspace stop, including mentions and assignments already pending, which are marked as being in an archived workspace.
  5. Archiving is recorded in the activity log with the actor, and every member sees it in the workspace before it becomes read-only.
  6. A member may leave an archived workspace; leaving is the only write allowed.
  7. Restoring is one action by an owner and makes the workspace writable again with the same members and roles.
  8. Archiving does not change retention, storage or sync; data stays as it is.
  9. An archived workspace still counts toward storage and toward the workspace limit.
  10. An archived workspace cannot be shared, exported by a member without export permission, or invited to.
- **Data:** `workspaces.archived_at`, `archived_by`.
- **API and events:** `POST /api/workspaces/:id/archive`, `.../restore`; events `workspace.archived`.
- **UI:** archive action with the consequences listed; archived section with restore.
- **Repo placement:** workspace routes, list view.
- **Dependencies:** COL-180, COL-120, COL-090, COL-154.
- **Acceptance:**
  - [ ] Every write is refused while archived, proven per route.
  - [ ] Search excludes archived by default and includes them when scoped.
  - [ ] Restore restores members and roles unchanged.
  - [ ] Leaving is still allowed while archived.
- **Test plan:** route tests for the refusal set; a search scope test; a restore test.
- **Sources:** none external.
- **Baseline:** [ ] No workspace model exists.
- **Arabic and RTL:** The consequences list is plain rows; the archived section heading is localized and the restore action sits at the inline-end.

### COL-183 Transferring ownership

- **Parent / sub-features:** parent COL-180, children COL-183.1 to COL-183.3
- **What it does:** States how ownership moves between two people, since it is the one action that changes who can delete everything.
- **Rules and edge cases:**
  1. Only the current owner can start a transfer, and the target must be an existing member with a role at least editor.
  2. The target must accept; until they do, the current owner keeps ownership and the transfer is pending.
  3. A pending transfer is visible to the target in the workspace and expires after 7 days (proposal) with no notification on expiry.
  4. Accepting makes the target owner and the previous owner an editor, recorded as two membership events linked by one action id (HIS-152).
  5. A workspace cannot have two owners at any moment, and a transfer that would create one is refused.
  6. A pending transfer blocks deleting the workspace, so a delete cannot race an accepted transfer.
  7. Cancelling a pending transfer by the current owner is allowed at any time before acceptance.
  8. A transfer does not move pages owned by the previous owner; page ownership is separate from workspace ownership and is stated in the confirmation.
  9. A transfer is recorded in the activity log once with both names and the action id.
  10. A test asserts the old owner loses delete permission and the new owner gains it at acceptance.
- **Data:** `workspace_transfers` (id, workspace_id, from, to, state, created_at, expires_at, action_id).
- **API and events:** transfer routes; events `transfer.started`, `transfer.accepted`.
- **UI:** transfer dialog with the target picker and the page-ownership note; pending banner for the target.
- **Repo placement:** workspace routes, membership module.
- **Dependencies:** COL-180, COL-031, HIS-152, COL-035.
- **Acceptance:**
  - [ ] The target must accept before ownership moves.
  - [ ] Two owners are impossible, proven by a concurrency test.
  - [ ] A pending transfer blocks deletion.
  - [ ] Page ownership does not move.
- **Test plan:** route tests per state; a concurrency test; a permission change test.
- **Sources:** none external. The 7 day expiry is a proposal.
- **Arabic and RTL:** The confirmation names both people with `dir="auto"`; the pending banner is one localized line with an accept action.
- **Baseline:** [ ] No ownership model exists.

### COL-184 Deleting a workspace

- **Parent / sub-features:** parent COL-180, children COL-184.1 to COL-184.3
- **What it does:** States what deletion removes, what it keeps, and what every member is told, since this is the largest destructive action in the product.
- **Rules and edge cases:**
  1. Only the owner can delete, and only after typing the workspace name or confirming through a second step that names the member count and page count.
  2. Deletion moves the workspace to a 30 day recovery window (proposal) during which an owner can restore it with its members, pages and history.
  3. During the window, members see a "workspace deleted" notice once and cannot open it.
  4. After the window, pages, comments, membership events and workspace settings are purged; each member's private notes and their personal activity list stay theirs (HIS-153).
  5. Attachment bytes are purged through the reference-count sweep (COL-115), so bytes shared with another workspace survive.
  6. Every member is notified once at deletion, not again at purge.
  7. A deleted workspace stops syncing immediately; a device that was offline receives the deletion on reconnect and removes local workspace data.
  8. Export is offered before deletion and is not forced; the dialog states that after the window nothing is recoverable.
  9. A workspace with a pending ownership transfer cannot be deleted (COL-183).
  10. A test asserts the recovery restore returns pages and history, and that purge leaves no page or comment row.
- **Data:** `workspaces.deleted_at`, `purge_after`.
- **API and events:** `POST /api/workspaces/:id/delete`, `.../restore`; events `workspace.deleted`, `workspace.purged`.
- **UI:** two-step delete dialog with counts; recovery banner for the owner.
- **Repo placement:** workspace routes, purge job.
- **Dependencies:** COL-183, HIS-001, HIS-155, COL-115, HIS-153.
- **Acceptance:**
  - [ ] Restore within the window returns pages, members and history.
  - [ ] Purge leaves no page, comment or membership row.
  - [ ] A member's private notes survive a workspace purge.
  - [ ] A pending transfer blocks deletion.
- **Test plan:** integration tests for delete, restore and purge with row counts; a private-notes survival test.
- **Sources:** none external. The 30 day window is a proposal.
- **Arabic and RTL:** The confirmation requires typing the name, which follows `dir="auto"` and is compared after trimming; counts use locale digits.
- **Baseline:** [ ] No workspace model exists, so nothing can be deleted.

### COL-185 One workspace per context

- **Parent / sub-features:** parent COL-180, children COL-185.1 to COL-185.3
- **What it does:** States how a learner with several workspaces keeps their contexts apart, so a page is never accidentally shared into the wrong one.
- **Rules and edge cases:**
  1. The app always shows which workspace the learner is in, in the page header and in the composer when commenting.
  2. A page belongs to exactly one workspace and cannot be moved between workspaces; a copy can be created in another workspace (COL-142).
  3. A share action names the destination workspace and refuses a cross-workspace member who is not in it.
  4. A mention of a person not in the workspace is refused at typing time with a reason, not silently dropped on send.
  5. Search results always name their workspace, because two workspaces can hold pages with the same title (COL-123).
  6. Notifications name the workspace when the learner is in more than one; with one workspace the name is omitted.
  7. Switching workspace does not lose an open draft; drafts are keyed by page (COL-172) and the previous workspace's draft is kept.
  8. A learner in more than three workspaces (proposal) gets a workspace switcher in the header rather than a list in a menu.
  9. Deleting a page in one workspace never affects a page with the same title in another.
  10. A test asserts that a cross-workspace mention is refused and that a share to a foreign member is refused.
- **Data:** no new table. `pages.workspace_id` is required.
- **API and events:** mention and share validation; header state.
- **UI:** workspace label in header and composer; switcher for many workspaces.
- **Repo placement:** shell in `apps/web/src/`, validation in the comment and share paths.
- **Dependencies:** COL-180, COL-028, COL-142, COL-123.
- **Acceptance:**
  - [ ] A mention of a non-member is refused with a reason.
  - [ ] A share to a foreign member is refused.
  - [ ] Switching workspace keeps the previous draft.
  - [ ] Results always name their workspace when the learner has more than one.
- **Test plan:** route tests for mention and share refusal; a draft test across a switch.
- **Sources:** none external. The three workspace threshold is a proposal.
- **Baseline:** [ ] No workspace model exists.
- **Arabic and RTL:** The workspace label sits at the inline-start of the header in both directions; names follow `dir="auto"` and the switcher list is logical order.
