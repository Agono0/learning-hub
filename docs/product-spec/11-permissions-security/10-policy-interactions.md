# 11.10 Policy interactions

Policies are simple alone. These entries cover what happens when two of them reach the same object, and which one wins.

### PRM-140 One policy dimension per kind

- **Parent / sub-features:** children PRM-141 (restrictive wins), PRM-142 (inheritance), PRM-148 (trace)
- **What it does:** Every admin policy belongs to exactly one dimension, so two policies never compete inside the same dimension and a conflict has a defined answer across dimensions.
- **Rules and edge cases:**
  - 1. Dimensions: membership, authentication, session, sharing, publishing, export, retention, hold, access. A policy names its dimension in its definition, not in its copy.
  - 2. Two policies in the same dimension are a configuration error, refused at save time with a sentence naming both.
  - 3. A policy that would touch two dimensions is split into two policies.
  - 4. The dimension list is closed for release 1; adding one requires an entry here and a migration note.
  - 5. A policy row stores `dimension`, `scope_id`, `value` and `updated_by`, and a unique index on `(dimension, scope_id)` enforces rule 2 in the database as well as the handler.
  - 6. Reading a policy never falls back to a global default silently; a missing row means the documented default in the owning entry, and the trace names it as `default`.
- **Data:** `policies` (new): `id`, `workspace_id`, `dimension`, `value`, `updated_by`, `updated_at`, unique `(workspace_id, dimension)`.
- **API and events:** `GET /api/admin/policies` returns the matrix; `PUT /api/admin/policies/:dimension` validates and saves; audit `policy.updated`.
- **UI:** The policy page groups rows by dimension with the dimension name as the section heading.
- **Repo placement:** `apps/web/src/app/(admin)/policies/` (new), `packages/core/src/policies/index.ts` (new).
- **Dependencies:** PRM-113, PRM-116, PRM-121.
- **Acceptance:**
  - [ ] Each policy has a dimension.
  - [ ] A duplicate dimension in one workspace is refused by the handler and the index.
  - [ ] A missing row resolves to the documented default and is labeled `default` in the trace.
  - [ ] The dimension list is closed and documented.
- **Test plan:** unit tests on the resolver, an integration test that inserts a duplicate row and expects a database error, manual script (try to save two retention policies).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 4 argues for a single policy table over per-feature flags, and that argument is used here as an idea.
- **Baseline:** `[ ]` no policy table today; admin policies live in separate feature flags.
- **Arabic and RTL:** Dimension names are internal and not shown; the conflict sentence is authored in Arabic.

### PRM-141 The more restrictive value wins across dimensions

- **Parent / sub-features:** children PRM-141.1 (ordering), PRM-141.2 (ties), PRM-141.3 (user override)
- **What it does:** When two dimensions both constrain one action, the action is allowed only if every dimension allows it, and the answer names the dimension that refused.
- **Rules and edge cases:**
  - 1. An action is allowed only when sharing, export and access dimensions all allow it; the conjunction is the rule, not a priority order.
  - 2. The refusal names the refusing dimension and the policy that produced it, in a sentence a person can read.
  - 3. A tie between two refusals reports the dimension evaluated first by the fixed order sharing, publishing, export, retention, session, membership.
  - 4. A user setting can only narrow what a policy allows, never widen it.
  - 5. A user setting that is narrower than the policy is reported in the trace as `user`, so an admin can see why a member sees less than the policy allows.
  - 6. The conjunction is computed in one function with a table-driven test covering all pairs of allow and deny across the three dimensions.
- **Data:** no new table; reads `policies`.
- **API and events:** the shared resolver returns `{allowed, refused_by, trace}`; every handler uses it.
- **UI:** The refusal sentence appears in the share and export dialogs.
- **Repo placement:** `packages/core/src/policies/resolve.ts` (new), tests `packages/core/tests/policies-resolve.test.ts` (new).
- **Dependencies:** PRM-140, PRM-086, PRM-088.
- **Acceptance:**
  - [ ] The three dimensions are conjoined.
  - [ ] A refusal names the dimension and policy.
  - [ ] User settings only narrow.
  - [ ] All allow and deny pairs are tested.
- **Test plan:** table-driven unit test with 8 combinations across three dimensions, manual script (deny export while allowing sharing and confirm sharing still works).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross-dimension resolver.
- **Arabic and RTL:** The refusal sentence is short enough to fit one line at 320 px width in Arabic.

### PRM-142 Policy inheritance into child workspaces

- **Parent / sub-features:** children PRM-142.1 (levels), PRM-142.2 (override), PRM-142.3 (display)
- **What it does:** A workspace can belong to an organization, and organization policies apply to it unless the organization marks the policy as overridable.
- **Rules and edge cases:**
  - 1. Levels: organization, workspace, page. Only the first two carry policies; page level carries grants, not policies.
  - 2. A policy marked `locked` at organization level cannot be changed at workspace level, and the workspace row shows the inherited value with a lock label.
  - 3. A policy marked `overridable` is replaced wholesale by the workspace value, never merged field by field, so a partial override cannot leave a stale field.
  - 4. A workspace that leaves the organization loses inherited policies on the next evaluation and keeps its own.
  - 5. Evaluation walks levels from narrowest to widest and stops at the first `locked` value, which is then final.
  - 6. A cycle in the organization tree is impossible because a workspace has one parent, and the resolver asserts depth of at most three.
- **Data:** `policies.scope_id` with `scope_kind` of `org` or `workspace`; `organizations` (existing in the schema).
- **API and events:** `GET /api/admin/policies?include=inherited` returns each row with `source` of `org`, `workspace` or `default`.
- **UI:** Each policy row shows its source and a lock icon when inherited.
- **Repo placement:** `packages/core/src/policies/resolve.ts`, `apps/web/src/app/(admin)/policies/`.
- **Dependencies:** PRM-140, PRM-120.
- **Acceptance:**
  - [ ] Locked organization values cannot be overridden.
  - [ ] Overrides replace wholesale.
  - [ ] Leaving an organization drops inherited values.
  - [ ] Every row shows its source.
- **Test plan:** unit tests per level and per lock state, manual script (lock retention at org and try to change it at workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` no organization level today.
- **Arabic and RTL:** The lock label is one word in Arabic and sits before the value in RTL layout.

### PRM-143 Domain verification and the invite allowlist

- **Parent / sub-features:** children PRM-143.1 (order), PRM-143.2 (unverified domain), PRM-143.3 (removal)
- **What it does:** When a workspace allows auto-join by domain and also restricts invites to listed domains, the two are evaluated independently and the narrower one decides whether a person gets in.
- **Rules and edge cases:**
  - 1. Auto-join requires a verified domain (PRM-110); the allowlist does not grant auto-join.
  - 2. A person whose domain is verified but not on the allowlist can join by auto-join and cannot be invited by email; the dialog says which rule applied.
  - 3. A person whose domain is on the allowlist but not verified can be invited and cannot auto-join.
  - 4. Removing a domain from verification does not remove existing members; it stops new auto-joins and writes an audit event naming the affected count.
  - 5. Removing a domain from the allowlist blocks new invites and leaves accepted members, with the same audit event shape.
  - 6. Both removals are refused while a policy marked `locked` at organization level requires the domain.
- **Data:** `workspace_domains` (new): `workspace_id`, `domain`, `verified_at`, `allow_invites`, `allow_autojoin`.
- **API and events:** `POST /api/admin/domains`, `DELETE /api/admin/domains/:domain`; audit `domain.added`, `domain.removed`.
- **UI:** One table with two checkboxes per domain, and a note stating what each checkbox does.
- **Repo placement:** `apps/web/src/app/(admin)/domains/` (new), `packages/core/src/policies/domains.ts` (new).
- **Dependencies:** PRM-110, PRM-012, PRM-142.
- **Acceptance:**
  - [ ] Auto-join needs verification.
  - [ ] The two rules are independent and both tested.
  - [ ] Removal is audited with the affected count.
  - [ ] Locked policies block removal.
- **Test plan:** unit tests for the four combinations, integration test for removal, manual script (remove a verified domain and check the audit row).
- **Sources:** our design; `packages/core/src/host-policy.ts` shows the existing host classification helpers used for domain comparison.
- **Baseline:** `[ ]` no domain table; `packages/core/src/host-policy.ts` exists and is reused.
- **Arabic and RTL:** Each checkbox has its own Arabic label rather than one sentence covering both, so the difference survives translation.

### PRM-144 Break-glass and retention

- **Parent / sub-features:** children PRM-144.1 (hold interaction), PRM-144.2 (log), PRM-144.3 (expiry)
- **What it does:** Break-glass access (PRM-119) can read content that retention would have deleted, and every such read is recorded with the reason and the grant.
- **Rules and edge cases:**
  - 1. Break-glass does not extend retention; it reads items still inside the retention window.
  - 2. An item past its retention date is deleted even if a break-glass session is open, and the session gets a typed `gone` result.
  - 3. Every break-glass read writes an audit event with the grant id, the reason, the item ids and the actor, and the event is readable by workspace owners.
  - 4. A break-glass session expires after 60 minutes (`proposal`) and cannot be extended without a new approval.
  - 5. A break-glass read of an item under legal hold is refused, because hold exists to stop exactly this kind of access.
  - 6. The refusal sentence says the item is under hold without revealing its title.
- **Data:** `break_glass_sessions` (new): `id`, `workspace_id`, `actor_id`, `reason`, `approved_by`, `expires_at`, `closed_at`.
- **API and events:** `POST /api/admin/break-glass`, `POST /api/admin/break-glass/:id/close`; audit `breakglass.opened`, `breakglass.read`, `breakglass.closed`.
- **UI:** A banner while a session is open, with the remaining time and a close button.
- **Repo placement:** `apps/web/src/app/(admin)/break-glass/` (new), `packages/core/src/policies/break-glass.ts` (new).
- **Dependencies:** PRM-119, PRM-116, PRM-117.
- **Acceptance:**
  - [ ] Break-glass does not extend retention.
  - [ ] Every read is audited.
  - [ ] Sessions expire and cannot be extended silently.
  - [ ] Held items are refused.
- **Test plan:** integration test with a short retention, manual script (open a session and let it expire).
- **Sources:** our design.
- **Baseline:** `[ ]` break-glass is a policy entry only, with no session table.
- **Arabic and RTL:** The banner shows the remaining minutes as a numeral with Arabic-Indic digits matching the rest of the app.

### PRM-145 Legal hold and account deletion

- **Parent / sub-features:** children PRM-145.1 (blocking), PRM-145.2 (scope), PRM-145.3 (release)
- **What it does:** A person under legal hold cannot complete account deletion, and the deletion request stays queued until the hold is released.
- **Rules and edge cases:**
  - 1. Deletion requested under hold returns a typed `held` result with the hold's scope and the date it was applied.
  - 2. The request is recorded and resumes automatically when the last hold on the person is released, without the person asking again.
  - 3. Releasing a hold writes an audit event and a notification to the person saying deletion will proceed and when.
  - 4. A hold on a workspace does not block deletion of a personal account that is not a member, so the check is per person.
  - 5. The person can still export while held, because export is not destructive.
  - 6. Deleting the hold row without an audit event is refused by a database trigger (`proposal`).
- **Data:** `holds` (new): `id`, `workspace_id`, `subject_kind`, `subject_id`, `reason`, `applied_by`, `released_at`; `deletion_requests` (new).
- **API and events:** `POST /api/account/delete` returns `held` or `queued`; `POST /api/admin/holds`, `DELETE /api/admin/holds/:id`; audit `hold.applied`, `hold.released`.
- **UI:** The deletion dialog explains the hold in one sentence and offers export instead.
- **Repo placement:** `apps/web/src/app/(settings)/account/delete/`, `packages/core/src/policies/holds.ts` (new).
- **Dependencies:** PRM-117, PRM-054, PRM-055.
- **Acceptance:**
  - [ ] Deletion under hold is queued, not refused forever.
  - [ ] Release resumes deletion without a second request.
  - [ ] Release is audited and notified.
  - [ ] Export stays available.
- **Test plan:** integration test with a hold applied and released, manual script (request deletion while held).
- **Sources:** our design.
- **Baseline:** `[ ]` no holds table.
- **Arabic and RTL:** The dialog names the hold as a legal matter without legal advice, in one Arabic sentence.

### PRM-146 Export policy and audit export

- **Parent / sub-features:** children PRM-146.1 (two paths), PRM-146.2 (who), PRM-146.3 (rate)
- **What it does:** A workspace that blocks content export still allows audit export, because the audit log is the record of the workspace's own actions and not content.
- **Rules and edge cases:**
  - 1. Export policy (PRM-115) governs page, database and deck export; audit export (PRM-041) is governed separately.
  - 2. An owner can export the audit log while content export is off, and the button says so.
  - 3. The audit export excludes item bodies and includes ids and titles only, so it cannot be used to move content out.
  - 4. Both exports are rate limited per person per hour, with separate buckets.
  - 5. An audit export is itself audited with the row count and the date range.
  - 6. A workspace under hold allows both exports, since neither destroys data.
- **Data:** no new table.
- **API and events:** `POST /api/workspaces/:id/export`, `POST /api/workspaces/:id/audit/export`.
- **UI:** Two separate buttons on the admin page, each with its own note.
- **Repo placement:** `apps/web/src/app/(admin)/export/` (new), `packages/core/src/audit/export.ts` (new).
- **Dependencies:** PRM-115, PRM-041, PRM-045.
- **Acceptance:**
  - [ ] The two exports are governed separately.
  - [ ] The audit export carries no bodies.
  - [ ] Buckets are separate.
  - [ ] The audit export is audited.
- **Test plan:** integration test with content export off, manual script (export both and diff the columns).
- **Sources:** our design.
- **Baseline:** `[ ]` no export endpoints.
- **Arabic and RTL:** Each button label states its own scope in Arabic so the two are not confused.

### PRM-147 Retention on one item versus a workspace default

- **Parent / sub-features:** children PRM-147.1 (precedence), PRM-147.2 (shortening), PRM-147.3 (display)
- **What it does:** An item can carry its own retention value, and a workspace default applies only when the item has none, with a rule against shortening below a legal minimum.
- **Rules and edge cases:**
  - 1. The item value wins when present; the workspace default applies when absent; the product default applies when neither exists.
  - 2. An item value shorter than the workspace minimum is refused at save with a sentence naming the minimum.
  - 3. An item value longer than the workspace default is allowed, since keeping data longer is not a weakening in this model.
  - 4. Changing the workspace default does not rewrite existing item values, and a report lists items whose value is now below the new minimum.
  - 5. The item's effective retention is shown in its properties panel with its source.
  - 6. Deleting an item value returns it to the workspace default on the next evaluation.
- **Data:** `items.retention_days` (nullable, new column), `policies` row for the workspace default.
- **API and events:** `PATCH /api/items/:id` accepts `retention_days`; audit `item.retention_changed`.
- **UI:** A field in the properties panel with the source shown under it.
- **Repo placement:** `apps/web/src/app/(app)/items/[id]/properties/`, `packages/core/src/policies/retention.ts` (new).
- **Dependencies:** PRM-116, PRM-140.
- **Acceptance:**
  - [ ] Precedence is item, workspace, product default.
  - [ ] Shorter than minimum is refused.
  - [ ] Longer is allowed.
  - [ ] Changing the default does not rewrite items and produces the report.
- **Test plan:** unit tests for the three levels, manual script (set an item below the minimum).
- **Sources:** our design.
- **Baseline:** `[ ]` no retention column.
- **Arabic and RTL:** The source label is one of three fixed words in Arabic, not a generated sentence.

### PRM-148 Policy evaluation returns a trace

- **Parent / sub-features:** children PRM-148.1 (shape), PRM-148.2 (visibility), PRM-148.3 (no secrets)
- **What it does:** Every policy decision returns the inputs it used, in order, so an admin can answer "why can this person do that" without reading code.
- **Rules and edge cases:**
  - 1. The trace is an array of steps: `{dimension, source, value, outcome}` where source is `org`, `workspace`, `user`, `default` or `grant`.
  - 2. The trace is returned to owners and admins and to the affected person for their own decision, and to nobody else.
  - 3. The trace contains no secret and no item body, only ids, dimension names and values.
  - 4. The first refusing step is marked, and the trace stops there for that dimension while other dimensions still evaluate.
  - 5. The trace is stable across runs for the same inputs, which a test asserts by comparing two runs.
  - 6. A trace is not stored; it is computed on request, so it cannot drift from the live policy.
- **Data:** no new table.
- **API and events:** `GET /api/policies/explain?action=...&target=...` returns the trace for the caller's own decision; the admin variant accepts a person id.
- **UI:** An "Why" link beside each permission row in the admin member view.
- **Repo placement:** `packages/core/src/policies/explain.ts` (new), `apps/web/src/app/(admin)/members/`.
- **Dependencies:** PRM-141, PRM-086, PRM-078.
- **Acceptance:**
  - [ ] The trace shape is fixed.
  - [ ] Only owners, admins and the affected person see it.
  - [ ] No secrets or bodies appear.
  - [ ] Two runs with the same input match.
- **Test plan:** unit test on stability, integration test on visibility, manual script (open the Why link as a member).
- **Sources:** our design.
- **Baseline:** `[ ]` no explain endpoint.
- **Arabic and RTL:** Dimension and source words are translated as fixed labels, not sentences, so the trace reads the same in both languages.

### PRM-149 Surfacing a policy conflict to admins

- **Parent / sub-features:** children PRM-149.1 (detection), PRM-149.2 (message), PRM-149.3 (no silent resolution)
- **What it does:** When a saved policy makes an existing grant unusable, the admin page reports it instead of silently narrowing what people can do.
- **Rules and edge cases:**
  - 1. Detection runs when a policy is saved and compares the new value against live grants, counting grants that the new value makes ineffective.
  - 2. The count and up to five example grants are shown before saving, with a confirm step.
  - 3. Saving does not revoke grants; it makes them ineffective, and the member sees the policy refusal sentence.
  - 4. A member whose grant became ineffective gets one notification naming the policy, not one per grant.
  - 5. The admin page keeps a list of ineffective grants with a way to revoke them in bulk.
  - 6. A conflict is never resolved by deleting grants automatically, because a deleted grant cannot be restored.
- **Data:** no new table; the count is computed from `grants` (existing) and `policies`.
- **API and events:** `POST /api/admin/policies/:dimension/preview` returns the count and examples; audit `policy.saved_with_impact`.
- **UI:** A confirm dialog listing the count and examples.
- **Repo placement:** `apps/web/src/app/(admin)/policies/`, `packages/core/src/policies/impact.ts` (new).
- **Dependencies:** PRM-140, PRM-121, PRM-120.
- **Acceptance:**
  - [ ] Impact is previewed before saving.
  - [ ] Grants are not revoked automatically.
  - [ ] One notification per affected member.
  - [ ] Ineffective grants are listed with bulk revoke.
- **Test plan:** integration test with a seeded grant set, manual script (narrow sharing and confirm the preview count).
- **Sources:** our design.
- **Baseline:** `[ ]` no impact preview.
- **Arabic and RTL:** The confirm sentence uses a numeral and a policy name, both of which render in RTL without reordering.
