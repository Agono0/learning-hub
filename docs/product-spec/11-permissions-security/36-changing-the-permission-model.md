# 11.36 Changing the permission model itself

Roles and permissions outlive the release that introduced them. These entries set how the model changes without breaking stored shares or lying to old clients.

### PRM-400 Adding a permission

- **Parent / sub-features:** children PRM-401 (roles), PRM-405 (tests), PRM-409 (limits)
- **What it does:** A new permission is added in one change that touches the id list, the matrix, the explanation text and the audit vocabulary, and nothing ships until all four agree.
- **Rules and edge cases:**
  - 1. The id is added to `PERMISSION_IDS` and appears in the matrix with an answer for every role (PRM-395).
  - 2. The explanation endpoint gains a reason string for it, so a decision can always be explained (PRM-320).
  - 3. The audit vocabulary gains the event names that reference it, and a permission without an event is refused by a lint check.
  - 4. The default is deny for every role until the matrix answers otherwise, so a forgotten answer is closed rather than open.
  - 5. The new id is not granted to any existing role automatically; a role change is a separate, reviewed decision.
  - 6. A test asserts that a permission id with no matrix answer fails the build.
- **Data:** `PERMISSION_IDS` and `permission-matrix.md` updated together.
- **API and events:** none new beyond the permission.
- **UI:** The role editor shows the new permission once the matrix answers.
- **Repo placement:** `packages/core/src/permissions/index.ts` (verified), `packages/core/tests/permission-matrix.test.ts` (new).
- **Dependencies:** PRM-395, PRM-320, PRM-150.
- **Acceptance:**
  - [ ] The id and matrix answer land together.
  - [ ] An explanation string exists.
  - [ ] An audit event exists.
  - [ ] The default is deny.
  - [ ] No automatic grant.
  - [ ] The lint check exists.
- **Test plan:** the matrix suite, a lint run in CI.
- **Sources:** our design; `PERMISSION_IDS` is exported from `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[~]` the id list exists; no change process exists (verified).
- **Arabic and RTL:** The new permission's Arabic label is added with the code, not later.

### PRM-401 Changing a role

- **Parent / sub-features:** parent PRM-400; children PRM-402 (deprecation)
- **What it does:** A role change is a versioned edit to the capability table, and every workspace records which version it was evaluated under.
- **Rules and edge cases:**
  - 1. The capability table carries a version, and a decision records the version it used (PRM-317).
  - 2. Adding a capability to a role applies to every workspace on the next request, with no per-workspace migration.
  - 3. Removing a capability from a role needs a pre-flight report of members who would lose access and items they would lose.
  - 4. A removed capability takes effect only after the report is acknowledged by an owner for enterprise workspaces, and immediately for others.
  - 5. A role cannot be renamed in a way that changes its meaning; a rename is a new role and a deprecation of the old one.
  - 6. A test asserts the version is recorded and that a removal is blocked until acknowledged where required.
- **Data:** `capability_table_version`; `role_changes` (new): `id`, `version`, `change`, `acknowledged_by`, `created_at`.
- **API and events:** audit `role.capability_added`, `role.capability_removed`.
- **UI:** The role editor with the pre-flight report for removals.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-400, PRM-003, PRM-317.
- **Acceptance:**
  - [ ] The table is versioned.
  - [ ] Additions need no migration.
  - [ ] Removals need a pre-flight report.
  - [ ] Enterprise removals wait for acknowledgement.
  - [ ] Renames are new roles.
  - [ ] The acknowledgement test exists.
- **Test plan:** unit tests over the table, handler test for the acknowledgement gate.
- **Sources:** our design.
- **Baseline:** `[ ]` no role versioning exists.
- **Arabic and RTL:** Role names are Arabic and stay fixed through a version change.

### PRM-402 Retiring a permission

- **Parent / sub-features:** parent PRM-401; children PRM-403 (migration)
- **What it does:** A retired permission stays in the id list, marked retired, so old audit rows and old clients keep meaning what they meant.
- **Rules and edge cases:**
  - 1. A retired id is never reused for a different meaning, and the matrix keeps its last row marked retired.
  - 2. The resolver treats a retired id as deny, and an explanation for it says the permission was retired with the version.
  - 3. Stored grants that reference a retired id are kept but inert, so a restore of an old share set does not silently re-grant.
  - 4. The audit vocabulary keeps the retired id's events readable, and new events are not written for it.
  - 5. The deprecation notice goes to workspace owners one release before retirement, naming the replacement permission if there is one.
  - 6. A test asserts deny behavior, inert stored grants, and that reusing the id fails a lint check.
- **Data:** `PERMISSION_IDS` entries with `retired_at`; stored grants untouched.
- **API and events:** audit `permission.retired`.
- **UI:** The role editor shows retired permissions in a separate read-only list.
- **Repo placement:** `packages/core/src/permissions/index.ts` (verified).
- **Dependencies:** PRM-400, PRM-150..
- **Acceptance:**
  - [ ] Retired ids are never reused.
  - [ ] The resolver denies.
  - [ ] Stored grants stay inert.
  - [ ] Old events stay readable.
  - [ ] Owners are told one release ahead.
  - [ ] The reuse lint exists.
- **Test plan:** unit test on the resolver path, lint check, handler test for the editor list.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The retired list is labelled in Arabic and the entries keep their old labels.

### PRM-403 Migrating stored shares

- **Parent / sub-features:** parent PRM-402; children PRM-407 (rollback)
- **What it does:** When the model changes shape, stored shares are migrated in one transaction per workspace with a dry run first, and the migration is reversible until it is confirmed.
- **Rules and edge cases:**
  - 1. The dry run reports how many rows would change and how many would lose access (PRM-322).
  - 2. The migration writes a mapping from old to new shape and keeps the old rows until confirmation, so a rollback is possible.
  - 3. Migration runs per workspace, so one large workspace cannot block the rest.
  - 4. A row the migration cannot map is left untouched and listed, rather than dropped.
  - 5. Confirmation deletes the old rows and the mapping, and after that point the change is one way.
  - 6. A test asserts the dry run, the rollback before confirmation, and that an unmappable row survives.
- **Data:** `share_migrations` (new): `id`, `workspace_id`, `from_version`, `to_version`, `mapped_count`, `unmapped_count`, `confirmed_at`.
- **API and events:** `POST /api/workspaces/:id/share-migrations`; audit `share.migrated`.
- **UI:** The migration panel with the dry run numbers and the confirm step.
- **Repo placement:** `packages/core/src/permissions/migrate.ts` (new), `packages/db/src/migrations/` (verified, new migration number assigned at implementation).
- **Dependencies:** PRM-322, PRM-318..
- **Acceptance:**
  - [ ] A dry run runs first.
  - [ ] Old rows are kept until confirmation.
  - [ ] Migration is per workspace.
  - [ ] Unmappable rows are listed.
  - [ ] Confirmation is one way.
  - [ ] The rollback test exists.
- **Test plan:** migration tests on fixtures, a manual dry run on a staging workspace.
- **Sources:** our design.
- **Baseline:** `[ ]` no migration tooling exists.
- **Arabic and RTL:** The panel is Arabic and the two counts are digits.

### PRM-404 Old clients and a new model

- **Parent / sub-features:** parent PRM-400; children PRM-337 (versions)
- **What it does:** A client that does not know a new permission is treated as lacking it, and the server never lets an old client widen access by omission.
- **Rules and edge cases:**
  - 1. The server evaluates every request with the current model, so an old client's intent cannot change the answer.
  - 2. An old client that sends an unknown permission id in a request gets a refusal naming the id, not a silent ignore.
  - 3. A response that includes a permission the client does not know is fine; the client ignores it and the server still enforced it.
  - 4. A client older than the minimum version (PRM-337) is refused at sign-in with the update message.
  - 5. The API never accepts a client-supplied decision, and a test asserts that a forged decision field is ignored.
  - 6. A test asserts the unknown-id refusal and the forged-decision case.
- **Data:** none new.
- **API and events:** refusal code `unknown_permission`.
- **UI:** The update prompt for an old client.
- **Repo placement:** `packages/core/src/permissions/index.ts` (verified).
- **Dependencies:** PRM-400, PRM-337..
- **Acceptance:**
  - [ ] The server uses the current model.
  - [ ] Unknown ids are refused by name.
  - [ ] Unknown response fields are ignored safely.
  - [ ] Old clients are refused at sign-in.
  - [ ] No client-supplied decision is honored.
  - [ ] The forged-decision test exists.
- **Test plan:** handler tests with a simulated old client, a request-shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no version negotiation exists.
- **Arabic and RTL:** The update prompt is Arabic and names the minimum version.

### PRM-405 The tests move with the model

- **Parent / sub-features:** parent PRM-400; children PRM-395 (matrix)
- **What it does:** A model change lands with its matrix rows, property coverage and incident cases in the same change, and CI refuses the change otherwise.
- **Rules and edge cases:**
  - 1. The matrix diff must show the new rows or the change fails.
  - 2. The property generator must cover the new rule kind, and a coverage assertion checks it.
  - 3. An incident case that referenced a changed rule is reviewed and updated in the same change, with the incident id preserved.
  - 4. The canary fixtures gain a case for the new rule, so a leak in it is caught (PRM-393).
  - 5. A change that touches the resolver without touching the matrix fails with a message naming both files.
  - 6. A test asserts each of the four checks fires on a deliberately incomplete change.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permission-matrix.test.ts` (new), `apps/web/tests/canary.test.ts` (new).
- **Dependencies:** PRM-395, PRM-391, PRM-393.
- **Acceptance:**
  - [ ] The matrix diff is required.
  - [ ] Property coverage is asserted.
  - [ ] Incident cases are updated in place.
  - [ ] Canaries gain a case.
  - [ ] The resolver-plus-matrix check exists.
  - [ ] The four checks are tested.
- **Test plan:** the CI checks themselves, exercised on a scratch branch.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-406 Telling workspace owners

- **Parent / sub-features:** parent PRM-401; children PRM-402 (retirement)
- **What it does:** A model change that can affect access is announced to workspace owners before it applies, with what changes and what they may need to do.
- **Rules and edge cases:**
  - 1. The notice names the change, the release it lands in, and the workspaces that would be affected if any.
  - 2. It is sent at least 14 days before a narrowing change, stated as a proposal.
  - 3. It includes one sentence on what the owner does if they disagree, which is a role or share edit, not a support request.
  - 4. A widening change is announced after it lands, because it needs no preparation.
  - 5. The notice is sent once per workspace, not per member, and it is recorded in the workspace audit.
  - 6. A test asserts the 14 day window for a narrowing change and the post-hoc notice for a widening one.
- **Data:** notice rows; audit `workspace.model_change_announced`.
- **API and events:** none public.
- **UI:** The workspace inbox entry.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-401, PRM-180..
- **Acceptance:**
  - [ ] The notice names change, release and affected workspaces.
  - [ ] Narrowing changes get 14 days by proposal.
  - [ ] The disagree action is stated.
  - [ ] Widening is announced after landing.
  - [ ] One notice per workspace.
  - [ ] The window test exists.
- **Test plan:** unit test on the scheduling rule, handler test for the audit row.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic and names the release as a version string.

### PRM-407 Rolling a model change back

- **Parent / sub-features:** parent PRM-403; children PRM-408 (what it cannot fix)
- **What it does:** A model change can be rolled back before its migration is confirmed, and after confirmation a rollback is a new forward change.
- **Rules and edge cases:**
  - 1. Before confirmation, a rollback restores the old rows from the mapping in one transaction per workspace.
  - 2. After confirmation, a rollback is expressed as a new model version, so the history shows both changes.
  - 3. A rollback never restores a grant that was removed by a person in the meantime, because the mapping is keyed to the migration, not to the share.
  - 4. A partial rollback across workspaces is allowed, and the panel shows which workspaces are on which version.
  - 5. The rollback is audited with the reason and the version pair.
  - 6. A test asserts the pre-confirmation restore and that a person's later removal survives a rollback.
- **Data:** `share_migrations` mapping retained until confirmation only.
- **API and events:** `POST /api/workspaces/:id/share-migrations/:id/rollback`; audit `share.migration_rolled_back`.
- **UI:** The migration panel with the rollback action and the version per workspace.
- **Repo placement:** `packages/core/src/permissions/migrate.ts` (new).
- **Dependencies:** PRM-403, PRM-401.
- **Acceptance:**
  - [ ] Pre-confirmation rollback restores rows.
  - [ ] Post-confirmation rollback is a new version.
  - [ ] A person's removal survives.
  - [ ] Partial rollback is allowed.
  - [ ] The audit carries the version pair.
  - [ ] The removal-survival test exists.
- **Test plan:** migration tests for both windows, a manual rollback on staging.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The panel labels the version per workspace in Arabic with a version string.

### PRM-408 What a model change cannot fix

- **Parent / sub-features:** parent PRM-407; children PRM-409 (limits)
- **What it does:** The spec states that a model change corrects the rules and cannot correct what people already did under the old ones.
- **Rules and edge cases:**
  - 1. It cannot unshare what was shared under the old rules, and a narrowing change requires a share cleanup that someone must decide to run.
  - 2. It cannot unsee what a person read while they had access.
  - 3. It cannot change the meaning of past audit rows; they keep the version they were written under.
  - 4. It cannot fix a wrong grant that was correct under the old model, which needs a data correction with its own audit trail.
  - 5. It cannot shorten a link that is already circulating; that needs a revocation (PRM-030).
  - 6. A test asserts the limits text lists these five points and that the role editor links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the role editor.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-402, PRM-030..
- **Acceptance:**
  - [ ] Prior shares are named.
  - [ ] Prior reads are named.
  - [ ] Past audit meaning is named.
  - [ ] Data correction is named.
  - [ ] Link revocation is named.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.

### PRM-409 The audit meaning of a decision

- **Parent / sub-features:** parent PRM-400
- **What it does:** An audit row records the model version that produced it, so a reader a year later can tell whether the same decision would be made today.
- **Rules and edge cases:**
  - 1. Every permissioned mutation row carries `model_version`.
  - 2. The version maps to the capability table state at that release, and the mapping is kept for as long as the audit rows are.
  - 3. The audit view shows the version and, on request, whether the current model would still allow the action.
  - 4. The "would it still allow" answer is computed at read time and labelled as a reconstruction, never stored as fact.
  - 5. A row written before versioning existed is marked `pre_version` rather than guessed at.
  - 6. A test asserts the field, the reconstruction label, and the `pre_version` mark.
- **Data:** `audit_events.model_version`.
- **API and events:** existing audit endpoints from PRM-150.
- **UI:** The audit row with the version and the reconstruction line.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** PRM-401, PRM-317..
- **Acceptance:**
  - [ ] The version is recorded.
  - [ ] The mapping is retained as long as the rows.
  - [ ] The view shows the version.
  - [ ] Reconstruction is labelled.
  - [ ] Older rows are marked `pre_version`.
  - [ ] The field test exists.
- **Test plan:** unit test over fixture rows, handler test for the reconstruction answer.
- **Sources:** our design.
- **Baseline:** `[~]` audit rows exist; no model version is recorded (verified).
- **Arabic and RTL:** The version appears as a Latin string inside the Arabic row.
