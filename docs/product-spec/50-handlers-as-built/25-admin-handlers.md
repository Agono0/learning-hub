# 50.25 Admin handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/admin/**` (route headers cite ADX-001..006 and ENT-004 from spec 15.4, cross-owner). Every route takes `workspaceId` and an `actorId` in the body or query and delegates authorization and rules to the repo; these entries document what the handler layer itself guarantees. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### ADM-101 The member list

- **Parent / sub-features:** ADM (admin handlers). Children: ADM-102..109.
- **What it does:** `GET /api/admin/members` returns a workspace's members, sorted and paginated.
- **Rules and edge cases:**
  1. Each row carries role, state, last activity DATE (never presence, ADX-001 rule 2), pending invite and seat flag. Private page content is unreachable through this surface (rule 3).
  2. Sorting is core `compareMembers`; pagination is `paginateMembers` with an opaque `cursor` and a `limit` of 1 to 200 (default 50).
  3. `workspaceId` is required (trimmed, 1 to 200 chars).
- **Data:** reads members.
- **API and events:** `GET /api/admin/members?workspaceId=&cursor=&limit=`. No events.
- **UI:** the workspace admin screen (spec 15.4).
- **Repo placement:** `apps/web/src/server/handlers/admin/members/route.ts`; `listMembers` in `packages/db`; `compareMembers`, `paginateMembers` in `packages/core/workspace`.
- **Dependencies:** ADM-102, ADM-103.
- **Acceptance:**
  - [ ] No row carries presence or private content.
- **Test plan:** handler tests for pagination and the field set.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** member names pass through unchanged, Arabic included.

### ADM-102 Changing a member's role

- **Parent / sub-features:** ADM. Parent ADM-101.
- **What it does:** `POST /api/admin/members/role` changes one member's role.
- **Rules and edge cases:**
  1. Never the actor's own role, never the last owner (ADX-001 rules 4 and 6); the repo enforces both.
  2. The change and its audit entry write in one transaction.
  3. The body is `{ workspaceId, actorId, memberId, newRole }`, all trimmed strings.
- **Data:** writes member rows and the audit log.
- **API and events:** `POST /api/admin/members/role`. No events.
- **UI:** the member row menus.
- **Repo placement:** `apps/web/src/server/handlers/admin/members/role/route.ts`; `changeMemberRole` in `packages/db`.
- **Dependencies:** ADM-105 (custom roles).
- **Acceptance:**
  - [ ] The actor changing their own role is refused.
- **Test plan:** handler tests for the two refusals and the audit row.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### ADM-103 Removing a member: the private-pages branch

- **Parent / sub-features:** ADM. Parent ADM-101.
- **What it does:** `POST /api/admin/members/remove` removes a member with an explicit decision about their private pages.
- **Rules and edge cases:**
  1. The `branch` is one of `transfer` (to a named `transferRecipientId`), `archive` (to the workspace archive) or `delete`; null means the member has no private pages to decide about. NO branch is preselected (ADX-003 rule 1): the UI must make the actor choose.
  2. The seat frees at removal (ENT-004 rule 6).
  3. All ids are trimmed strings of 1 to 200 chars.
- **Data:** writes member rows, private page ownership and the audit log.
- **API and events:** `POST /api/admin/members/remove`. No events.
- **UI:** the remove-member dialog.
- **Repo placement:** `apps/web/src/server/handlers/admin/members/remove/route.ts`; `removeMember` in `packages/db`.
- **Dependencies:** ADM-101.
- **Acceptance:**
  - [ ] `branch: 'transfer'` without a recipient is refused by the repo.
- **Test plan:** handler tests per branch.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### ADM-104 Transferring ownership

- **Parent / sub-features:** ADM. Parent ADM-101.
- **What it does:** `POST /api/admin/ownership/transfer` hands ownership to another member.
- **Rules and edge cases:**
  1. One atomic action: promote the new owner and demote the old (to `oldOwnerNewRole`) in the same transaction, with the post-state verified inside it (ADX-004 rule 10).
  2. The seat count does not change (rule 7).
- **Data:** writes member rows and the audit log.
- **API and events:** `POST /api/admin/ownership/transfer`. No events.
- **UI:** the workspace settings danger zone.
- **Repo placement:** `apps/web/src/server/handlers/admin/ownership/transfer/route.ts`; `transferOwnership` in `packages/db`.
- **Dependencies:** ADM-102.
- **Acceptance:**
  - [ ] A failed post-state check rolls back both role writes.
- **Test plan:** handler test for atomicity.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### ADM-105 Custom roles: list, checklist, create

- **Parent / sub-features:** ADM. Parent ADM-102.
- **What it does:** `GET /api/admin/roles` returns built-in capabilities, custom roles and the capability checklist the screen renders; `POST` creates a custom role.
- **Rules and edge cases:**
  1. A custom role is a copy of a built-in (`baseRole`) with capabilities REMOVED, never added beyond the creator's own set (ADX-002 rule 2); the repo enforces it.
  2. The body caps: name 1 to 100 chars, up to 100 capabilities.
  3. Create answers 201.
- **Data:** reads and writes role rows.
- **API and events:** `GET` and `POST /api/admin/roles?workspaceId=`. No events.
- **UI:** the roles screen.
- **Repo placement:** `apps/web/src/server/handlers/admin/roles/route.ts`; `listCustomRoles`, `createCustomRole` in `packages/db`; `BUILTIN_ROLE_CAPABILITIES`, `roleChecklist` in `packages/core/workspace`.
- **Dependencies:** ADM-102.
- **Acceptance:**
  - [ ] A capability the creator lacks cannot be granted.
- **Test plan:** handler test for the capability ceiling.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** role names pass through unchanged, Arabic included.

### ADM-106 Workspace settings: typed, gated, audited

- **Parent / sub-features:** ADM. Parent ADM-101.
- **What it does:** `GET /api/admin/settings` returns the settings registry with defaults and effects plus the workspace's values; `PATCH` writes one setting.
- **Rules and edge cases:**
  1. Every write is typed-validated against the registry, plan-gated, and audited with old and new values (ADX-005 rules 1, 5, 8 and 9).
  2. Shortening a retention period requires `confirmed: true` (rule 10); without it the repo refuses.
  3. The PATCH body is `{ workspaceId, actorId, key, value, confirmed? }` with `value` typed per key by the registry.
- **Data:** reads and writes workspace settings and the audit log.
- **API and events:** `GET` and `PATCH /api/admin/settings?workspaceId=`. No events.
- **UI:** the workspace settings screen.
- **Repo placement:** `apps/web/src/server/handlers/admin/settings/route.ts`; `getWorkspaceSettings`, `setWorkspaceSetting` in `packages/db`; `WORKSPACE_SETTINGS` in `packages/core/workspace`.
- **Dependencies:** ADM-107 (retention interacts with deletion).
- **Acceptance:**
  - [ ] A shorter retention without confirmation is refused.
- **Test plan:** handler tests for the confirmation gate and the audit values.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### ADM-107 Scheduling a workspace delete

- **Parent / sub-features:** ADM. Parent ADM-106.
- **What it does:** `POST /api/admin/workspace/delete` schedules the workspace for deletion.
- **Rules and edge cases:**
  1. Owner only, and the actor must type the workspace name (`typedName`) to arm it (ADX-006 rule 1).
  2. Once scheduled, the workspace goes read-only with a banner naming the date (rule 2); billing stops at the scheduled date (rule 6).
- **Data:** writes the delete schedule record.
- **API and events:** `POST /api/admin/workspace/delete`. No events.
- **UI:** the danger zone.
- **Repo placement:** `apps/web/src/server/handlers/admin/workspace/delete/route.ts`; `scheduleWorkspaceDelete` in `packages/db`.
- **Dependencies:** ADM-108, ADM-109.
- **Acceptance:**
  - [ ] A wrong typed name does not schedule.
- **Test plan:** handler test for the typed-name check.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the typed name matches exactly, Arabic workspace names included.

### ADM-108 Confirming the delete: the second step

- **Parent / sub-features:** ADM. Sibling ADM-107.
- **What it does:** `POST /api/admin/workspace/delete/confirm` completes a scheduled delete after the grace period.
- **Rules and edge cases:**
  1. Three preconditions (ADX-006 rule 4): the date is due, the schedule was not canceled, and `freshConfirmation: true` arrives with this call. Without all three nothing is deleted.
  2. Completion removes HOSTED data and keeps local copies (rule 8); the record keeps id, dates and actor, no content (rule 9).
- **Data:** deletes hosted workspace data; writes the deletion record.
- **API and events:** `POST /api/admin/workspace/delete/confirm`. No events.
- **UI:** the delete confirmation dialog.
- **Repo placement:** `apps/web/src/server/handlers/admin/workspace/delete/confirm/route.ts`; `confirmWorkspaceDelete` in `packages/db`.
- **Dependencies:** ADM-109.
- **Acceptance:**
  - [ ] `freshConfirmation: false` deletes nothing.
- **Test plan:** handler tests for each precondition.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### ADM-109 Canceling a scheduled delete

- **Parent / sub-features:** ADM. Sibling ADM-107.
- **What it does:** `POST /api/admin/workspace/delete/cancel` cancels a scheduled delete in one action during the grace period (ADX-006 rule 3).
- **Rules and edge cases:**
  1. One call, no second step: the workspace returns to normal immediately.
  2. The body is `{ workspaceId, actorId }`.
- **Data:** writes the schedule record.
- **API and events:** `POST /api/admin/workspace/delete/cancel`. No events.
- **UI:** the banner's cancel button.
- **Repo placement:** `apps/web/src/server/handlers/admin/workspace/delete/cancel/route.ts`; `cancelWorkspaceDelete` in `packages/db`.
- **Dependencies:** ADM-108.
- **Acceptance:**
  - [ ] After cancel, confirm no longer deletes.
- **Test plan:** handler test for the cancel-then-confirm path.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
