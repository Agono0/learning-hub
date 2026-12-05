# 15.4 Admin and workspace controls

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/core/tests/workspace-security-settings.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `7b67d774` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the workspace-level controls an owner or admin uses: members, roles, removal, ownership transfer, workspace settings, and the destructive operations. The rules sketched in `01-plan-limits-admin-export.md` (ADM-001 to ADM-006, ADM-020, ADM-021) stay there; this file states the mechanism and the edge cases.

Read in the tree before writing:

- `packages/core/src/permissions/index.ts` is the capability model; roles are capabilities, not a single enum value, and an admin check is a capability check.
- `packages/db/src/schema.ts` has no workspace, member or invite table. Membership is the missing layer under every entry here.
- The audit table and its writer are the existing record for admin actions (PRM-040).
- `../research/gap9-plan-limits-admin-export.md` is docs only; its vendor admin features are comparisons, not requirements.

### ADX-001 A member list an admin can act on, and cannot read through

- **Parent / sub-features:** root of 15.4. Children ADX-002 (roles), ADX-003 (removal). Related ADM-001, ADM-003.
- **What it does:** An admin sees every member with their role, their state, their last activity and their pending invite, and can change a role or remove a member, while private page content stays unreadable to them.
- **Rules and edge cases:**
  - 1. The list shows name, handle, role, state (active, invited, suspended), last activity date and whether the member counts as a seat (ENT-004).
  - 2. Last activity is a date, not a live presence, so the list does not leak who is online.
  - 3. An admin cannot open a private page through the admin list; the link is absent, and a direct request is refused like any other unreadable page (PRM-005).
  - 4. An admin cannot change their own role, so a workspace cannot lose its last owner by one click (ADX-004).
  - 5. A role change is one action with a confirmation that names the member and the new role, and it is audited (ADM-005).
  - 6. A change that would leave the workspace with no owner is refused with a message naming the fix.
  - 7. A pending invite shows its date and can be resent or revoked, and revoking frees the seat immediately.
  - 8. The list is paginated with the shared cursor contract (PAPI-006) and sorts by role then name by default.
  - 9. A member's private data is never included in an admin export; the export follows roles (EXP-005).
  - 10. Every admin action on the list writes an audit entry with the actor, the target, the old value and the new value.
- **Data:** `workspaces`, `workspace_members`, `workspace_invites` (`new`), migration number placeholder.
- **API and events:** `GET /api/admin/members`, `PATCH /api/admin/members/:id`, `DELETE /api/admin/members/:id` (`new`). Events `member.role.changed`, `member.removed`.
- **UI:** `apps/web/app/settings/members/page.tsx` (`new`).
- **Repo placement:** core `packages/core/src/workspace/members.ts` (`new`), repo `packages/db/src/repos/members.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** PRM-003, PRM-005, PRM-040, ADM-001, ADM-003.
- **Acceptance:**
  - [ ] An admin cannot open a private page from the list.
  - [ ] An admin cannot change their own role.
  - [ ] Removing the last owner is refused with a fix.
  - [ ] Revoking an invite frees the seat.
  - [ ] Every action writes an audit entry with old and new values.
- **Test plan:** a private-page access test; a last-owner test; an invite-revoke seat test; an audit field test.
- **Sources:** our design; ADM-001 and ADM-003 state the requirement.
- **Baseline:** `[ ]` no workspace or member table exists.
- **Arabic and RTL:** The member list mirrors; names are shown as authored with their direction; dates use the reader's locale.

### ADX-002 A role is a capability set, and the list says what it can do

- **Parent / sub-features:** ADX-001. Children ADX-002.1 (built-in roles), ADX-002.2 (custom), ADX-002.3 (scope of a role).
- **What it does:** Each role is a named set of capabilities, the admin screen shows that set in plain words, and a custom role is a copy of a built-in one with capabilities removed, never added beyond the admin's own.
- **Rules and edge cases:**
  - 1. Built-in roles are owner, admin, editor, commenter and viewer, and their capability sets live in one table next to the capability list (PRM-003).
  - 2. A custom role can only remove capabilities from the role it copies, so a custom role can never exceed the creator's own capability set.
  - 3. The screen shows the capability set for a role, grouped by area, in words a member can read, and it is generated from the table.
  - 4. A capability that is removed from the product is removed from every role with an audit entry, and a stored custom role that referenced it resolves to the next narrower set.
  - 5. A role applies at the workspace or at a page tree, and the effective role is the highest grant unless a narrower deny applies (ADM-020, PRM-082).
  - 6. A member with two grants sees their effective capabilities in one place, so they are not guessing which grant applies.
  - 7. Changing a built-in role's capability set is a product change, not a workspace setting, and a workspace cannot edit a built-in role.
  - 8. A role change on a page tree applies to existing pages and to new pages under it, and the confirmation says so.
  - 9. A capability name is stable and never reused for a different meaning, so an audit entry from last year still reads correctly.
  - 10. A test enumerates every capability and asserts at least one role holds it, so no capability is dead and no role is empty.
- **Data:** `roles(id, workspace_id, name, base_role, capabilities JSON)` (`new`).
- **API and events:** `GET /api/admin/roles`, `POST /api/admin/roles` (`new`). Events `role.changed`.
- **UI:** the roles screen with a capability checklist.
- **Repo placement:** core `packages/core/src/permissions/roles.ts` (`[~]` capability model exists, role table `new`), tests (`new`).
- **Dependencies:** ADX-001, PRM-003, PRM-082, ADM-020.
- **Acceptance:**
  - [ ] A custom role cannot exceed its creator's capabilities.
  - [ ] The capability list on screen matches the table.
  - [ ] A removed capability is dropped from every role with an audit entry.
  - [ ] Every capability is held by at least one role.
  - [ ] The effective role is shown to the member.
- **Test plan:** an escalation test; a table parity test; a dead-capability test; an effective-role test.
- **Sources:** our design; the capability model was read in `packages/core/src/permissions/index.ts`.
- **Baseline:** `[~]` capabilities exist in core; roles, custom roles and the screen do not.
- **Arabic and RTL:** Capability names are translated; the checklist mirrors.

### ADX-003 Removing a member never deletes their work by default

- **Parent / sub-features:** ADX-001. Children ADX-003.1 (transfer), ADX-003.2 (archive), ADX-003.3 (delete).
- **What it does:** Removing a member requires an explicit choice about their private pages: transfer to another member, or archive into a workspace archive area. Deletion is a separate, confirmed action.
- **Rules and edge cases:**
  - 1. The removal dialog has three options and no default preselected, so the admin chooses (ADM-002).
  - 2. Transfer names the recipient, moves the pages with their history, and records the transfer in the audit log.
  - 3. Archive keeps the pages readable to admins only and marks them archived, with the author's name retained.
  - 4. Delete is offered only after the member is removed and requires typing the member's handle, and it states what will be lost.
  - 5. Shared pages stay in place under their current owners; only private pages are affected.
  - 6. Comments and mentions by the removed member stay, with the name shown as a removed member rather than a broken link.
  - 7. A member's review history and study stats move with their pages on transfer and stay with the archive on archive.
  - 8. The member is notified by the delivery channel the workspace uses before removal takes effect, unless the admin removes immediately and states why.
  - 9. A removal cannot be undone from the UI; a restore within a stated period is available to support, and the dialog says so.
  - 10. Every branch of the dialog is tested, including the case where the member owns nothing.
- **Data:** membership rows, page ownership, `workspace_archive` marker on pages (`new`).
- **API and events:** `POST /api/admin/members/:id/remove` with a body naming the branch (`new`). Events `member.removed`, `member.content.transferred`, `member.content.archived`.
- **UI:** the removal dialog with the three options and their consequences.
- **Repo placement:** core `packages/core/src/workspace/removal.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, ADM-002, PRM-040.
- **Acceptance:**
  - [ ] No default option is preselected.
  - [ ] Transfer moves history with the pages.
  - [ ] Archive is admin-readable only and keeps the author's name.
  - [ ] Delete requires the handle and states the loss.
  - [ ] A member owning nothing still completes the flow.
- **Test plan:** a dialog-branch test per option; a history-transfer test; an archive-visibility test; an empty-member test.
- **Sources:** our design; ADM-002 states the no-delete-by-default rule.
- **Baseline:** `[ ]` no removal flow exists.
- **Arabic and RTL:** The dialog mirrors; the handle confirmation field is Latin and left to right.

### ADX-004 Ownership transfer is explicit and leaves one owner

- **Parent / sub-features:** ADX-001. Children ADX-004.1 (transfer), ADX-004.2 (succession).
- **What it does:** An owner can hand ownership to another member, and the workspace always ends with at least one owner and an audit record of the change.
- **Rules and edge cases:**
  - 1. Transfer is a single action that promotes the new owner and demotes the old one in one transaction.
  - 2. A transfer to a member who is not active is refused, so ownership cannot land on an unusable account.
  - 3. The old owner may keep admin or drop to a chosen role, and the dialog asks.
  - 4. An owner leaving a workspace must transfer first; the leave action is refused with the reason and a link to the transfer.
  - 5. If the last owner's account is deleted, the workspace is held in a state where support can assign an owner, and no one else gains access meanwhile.
  - 6. A transfer is announced to both members through the workspace's notification channel.
  - 7. A transfer during a billing period does not change the seat count (ENT-004).
  - 8. The audit entry names both members and both roles before and after.
  - 9. A workspace with a single member cannot transfer, and the dialog says why.
  - 10. The post-transfer state is verified in the same transaction, so a failure leaves the old owner in place rather than no owner.
- **Data:** membership rows (`new`).
- **API and events:** `POST /api/admin/ownership/transfer` (`new`). Events `workspace.owner.changed`.
- **UI:** an ownership panel in the members screen.
- **Repo placement:** core `packages/core/src/workspace/ownership.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, ADX-002, PRM-040.
- **Acceptance:**
  - [ ] A transfer is atomic and leaves one owner.
  - [ ] A transfer to an inactive member is refused.
  - [ ] Leaving without transfer is refused with a link.
  - [ ] A single-member workspace cannot transfer.
  - [ ] The audit entry holds before and after roles.
- **Test plan:** an atomicity test with a forced failure; an inactive-target test; a leave test; a single-member test.
- **Sources:** our design; ADM-006 places workspace delete with the owner, and the same care applies to transfer.
- **Baseline:** `[ ]` no ownership concept exists.
- **Arabic and RTL:** The panel mirrors; no direction-specific behavior beyond translated labels.

### ADX-005 Workspace settings are few, typed and audited

- **Parent / sub-features:** root of 15.4. Children ADX-005.1 (set), ADX-005.2 (audit), ADX-005.3 (defaults).
- **What it does:** A workspace has a small typed set of settings (name, default language, week start, billing timezone, notification defaults, retention), each with a stated default and an audit entry on change.
- **Rules and edge cases:**
  - 1. Every setting has a type, a default and a stated effect; a setting with no visible effect is not added.
  - 2. Changing a setting is audited with the old and new value and the actor.
  - 3. Default language and week start change the UI for members who have not chosen their own, and a member's own choice always wins.
  - 4. The billing timezone changes future usage windows and does not move past usage (USE-002 rule 5).
  - 5. Retention settings state what is deleted and after how long, and a shortening requires a confirmation that names what will be deleted at the next run.
  - 6. A retention change does not delete anything immediately; it applies on the next scheduled run and the run is logged.
  - 7. Notification defaults apply to new members and never override a member's own setting.
  - 8. A setting that cannot be changed on the current plan is shown disabled with the reason, not hidden.
  - 9. Settings are read through one resolver so the server and the UI agree, and a test compares them.
  - 10. An invalid value is refused at write time with the field named, never stored and repaired later.
- **Data:** `workspace_settings(workspace_id, key, value JSON, updated_at, updated_by)` (`new`).
- **API and events:** `GET /api/admin/settings`, `PATCH /api/admin/settings` (`new`). Events `workspace.settings.changed`.
- **UI:** `apps/web/app/settings/workspace/page.tsx` (`new`).
- **Repo placement:** core `packages/core/src/workspace/settings.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, USE-002, PRM-040, SET-001.
- **Acceptance:**
  - [ ] Every setting has a type, a default and a stated effect.
  - [ ] A change is audited with old and new values.
  - [ ] A member's own language wins over the workspace default.
  - [ ] A shortened retention requires a confirmation naming what will go.
  - [ ] A plan-gated setting is disabled with a reason.
- **Test plan:** a settings schema test; a precedence test; a retention confirmation test; a resolver parity test.
- **Sources:** our design; the settings table is an existing pattern in the app.
- **Baseline:** `[~]` app-level settings exist; workspace-level settings do not.
- **Arabic and RTL:** The settings screen mirrors; language and week start are exactly the settings that make this visible, so both are tested in the Arabic locale.

### ADX-006 Workspace delete is a two-step, owner-only, reversible-for-a-while action

- **Parent / sub-features:** root of 15.4. Children ADX-006.1 (steps), ADX-006.2 (grace), ADX-006.3 (billing stop).
- **What it does:** Deleting a workspace requires the owner, a typed confirmation, and a second confirmation after a grace period, during which the workspace is read-only and restorable.
- **Rules and edge cases:**
  - 1. Only the owner can start a delete (ADM-006), and the button states that the whole workspace goes.
  - 2. The first step schedules the delete for a stated date and puts the workspace in read-only, with a banner naming the date.
  - 3. During the grace period any owner can cancel, and the cancel is one action with no form.
  - 4. The second step, at the scheduled time, requires a fresh owner confirmation; without it the delete does not run and the banner says it was not run.
  - 5. Members are notified at scheduling and again shortly before the delete, through the workspace's channel.
  - 6. Billing stops at the scheduled date, not at the start, and the user is told what the final charge covers (BIL-004).
  - 7. An export is offered before the delete and the dialog links to it (XAR-001); the delete does not wait for an export that was never started.
  - 8. On completion, hosted data is removed and the local copies on members' devices are left alone, which the dialog states (PLN-001).
  - 9. The deletion record keeps the workspace id, the date and the actor for accounting, and no content.
  - 10. The whole flow is tested with a fixed clock, including the case where the second confirmation never arrives.
- **Data:** `workspace_deletions(workspace_id, scheduled_at, requested_by, canceled_at, completed_at)` (`new`).
- **API and events:** `POST /api/admin/workspace/delete`, `POST /api/admin/workspace/delete/cancel` (`new`). Events `workspace.delete.scheduled`, `workspace.delete.canceled`, `workspace.delete.completed`.
- **UI:** a danger zone in the workspace settings with the schedule, the banner and the cancel.
- **Repo placement:** core `packages/core/src/workspace/delete.ts` (`new`), a job in `apps/worker/src/` (`new`), tests (`new`).
- **Dependencies:** ADX-005, ADM-006, XAR-001, BIL-004.
- **Acceptance:**
  - [ ] Only the owner can schedule a delete.
  - [ ] The workspace is read-only during the grace period.
  - [ ] Cancel is one action.
  - [ ] Without the second confirmation nothing is deleted and the banner says so.
  - [ ] Billing stops at the scheduled date.
  - [ ] Local copies are untouched and the dialog says so.
- **Test plan:** an owner-only test; a clock test for the grace period; a no-confirmation test; a billing-stop test.
- **Sources:** our design; ADM-006 and PLN-001 state the constraints.
- **Baseline:** `[ ]` no workspace delete exists.
- **Arabic and RTL:** The danger zone mirrors; the typed confirmation is the workspace name as authored.
