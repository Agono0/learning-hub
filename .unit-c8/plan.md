# Unit C8 - Workspace and admin

## Scope (issue #1721)

Done row, comment 7366455234: `/workspace-members`, `/workspace-roles`, `/workspace-admin`, `/settings/admin`.
An admin invites a member, changes a role, sets an end date on access, and reads the audit line for each.
A test covers membership end date, session timeout and policy switches. No `workspace/`, `workspaces/`,
`admin/` or `permissions/` module unreachable.

Cluster table, comment 7366311983: W8 Workspace and admin, 20 modules, 4 subsystems, measured at `14aee3394`.

## The 20 modules, from the gate

`node scripts/module-callers.mjs --ratchet` on `feat/unit-c8` (main `ec0d9cf56`): 2816 modules, 575 with no
reader surface, baseline 575. Filtering the baseline by the four subsystems the done row names gives
**20**; a looser name filter over the same baseline gives **27**. Both numbers, because the table says 20
and the loose filter says more, and the table was measured two merges ago.

The 20:

| Module                                         | Subsystem          |
| ---------------------------------------------- | ------------------ |
| `core/src/workspace.ts`                        | `core:workspace`   |
| `core/src/workspace/announcements.ts`          | `core:workspace`   |
| `core/src/workspace/dormancy.ts`               | `core:workspace`   |
| `core/src/workspace/handover.ts`               | `core:workspace`   |
| `core/src/workspace/ip-allow-list.ts`          | `core:workspace`   |
| `core/src/workspace/membership-end-date.ts`    | `core:workspace`   |
| `core/src/workspace/password-policy.ts`        | `core:workspace`   |
| `core/src/workspace/policy-switches.ts`        | `core:workspace`   |
| `core/src/workspace/session-timeout.ts`        | `core:workspace`   |
| `core/src/workspace/two-factor-requirement.ts` | `core:workspace`   |
| `core/src/workspaces/identity.ts`              | `core:workspaces`  |
| `core/src/workspaces/index.ts`                 | `core:workspaces`  |
| `core/src/admin/compliance.ts`                 | `core:admin`       |
| `core/src/admin/domains.ts`                    | `core:admin`       |
| `core/src/admin/residency.ts`                  | `core:admin`       |
| `core/src/admin/restore.ts`                    | `core:admin`       |
| `core/src/admin/snapshots.ts`                  | `core:admin`       |
| `core/src/admin/storage-breakdown.ts`          | `core:admin`       |
| `core/src/permissions/access-cache.ts`         | `core:permissions` |
| `core/src/permissions/downgrade.ts`            | `core:permissions` |

The other 7 a name filter catches are not C8's by subsystem: `core/src/admin-export.ts`,
`core/src/capture/permissions.ts`, `core/src/notification-center/workspace-mute.ts`,
`core/src/pages/permission-messages.ts`, `core/src/platform-notifications/permission.ts`,
`core/src/platform-permissions.ts`, `core/src/platform-permissions/index.ts`. They belong to B4 and B6.

## What exists, and what is missing

The four routes exist as pages (`app/workspace-members`, `app/workspace-roles`, `app/workspace-admin`,
`app/settings/admin`) and the admin console has five tabs (members, ownership, domain, plan, danger), each
panel already running pure core rules. What is missing is that none of the 20 modules above is imported by
any of them: `policy-switches.ts`, `session-timeout.ts`, `membership-end-date.ts` and the rest are
referenced only by their own core tests.

## Slices, in order

1. **Policy and session timeout** - a sixth admin tab running `POLICY_SWITCHES`, `DEFAULT_POLICY_STATE`,
   `decidePolicyChange`, `SESSION_TIMEOUT_HOURS`, `decideSessionTimeout`, `sessionTimeoutNote`. Needs
   storage: `workspaces` has no policy columns (`packages/db/src/schema.ts:4265`), so this slice carries a
   migration and a settings `PATCH`. Closes 2 modules and the policy-switch and session-timeout halves of
   the done row's test requirement.
2. **Membership end date** - the end-date control on the members panel with `decideSetEndDate`,
   `lapseWarnings` and the audit line. Closes 1 module and the end-date and audit halves of the done row.
3. **Identity and access edges** - `workspaces/identity.ts`, `permissions/access-cache.ts`,
   `permissions/downgrade.ts` on the roles and members panels.
4. **The rest** - the six `core:admin/*` modules, `workspace.ts`, and the workspace policy modules
   (`password-policy`, `two-factor-requirement`, `ip-allow-list`, `dormancy`, `handover`, `announcements`).

Lane A owns `packages/core/src/i18n/catalogs/lanes/index.ts` and `docs/IMPLEMENTATION-STATUS.md` alone.
