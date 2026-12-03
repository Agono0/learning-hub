# Unit C8 - Workspace and admin (lane A: first half of the module table)

Scope, from issue #1721 comment 7366455234 (the done row):

- Routes: `/workspace-members`, `/workspace-roles`, `/workspace-admin`, `/settings/admin`.
- Done means: an admin invites a member, changes a role, sets an end date on access, and reads the audit
  line for each. A test covers membership end date, session timeout and policy switches.
- No `workspace/`, `workspaces/`, `admin/` or `permissions/` module may be unreachable: `check:callers`
  must report none of C8's modules as having no reader surface.

Module list: the cluster table in comment 7366311983 gives W8 as 20 modules across 4 subsystems but does
not expand them (only the batched tail B1-B7 is expanded). Enumerating W8's 20 from `module-callers` is
the first task on this branch, recorded here so the list is not guessed.

Lane A takes the first half; a second lane commits the second half to this branch. The lane catalog index
and docs/IMPLEMENTATION-STATUS.md are lane A's alone.
