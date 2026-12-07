# 11. Permissions, roles, sharing and privacy

**Status:** reachable - `apps/web/app/settings/account/page.tsx` exists and the import graph reaches it; `apps/web/tests/use-access.test.ts` imports it; not driven in a browser.

Status legend: `[x]` exists in the repo today, `[~]` partly exists, `[ ]` not built. Paths in this file were checked against the tree at branch head `472d86fa` (`docs/product-spec-1`); baseline claims that predate it were checked at `37105ab`. Competitor behavior appears only with a research file reference. Any rule that rests on our own design and not on code or research is marked `proposal`.

## What the repo has today

- `packages/core/src/permissions/index.ts` is an OS and browser capability catalog. It defines `PERMISSION_IDS` (`notifications`, `push`, `exact_alarms`, `battery_optimization`), five statuses (`granted`, `denied`, `undetermined`, `manual`, `unsupported`), three user decisions (`ask_now`, `later`, `never`), a prompt throttle of three days (`PROMPT_THROTTLE_MS`) and the pure helpers `nextPermissionToAsk`, `permissionReadiness`, `mergeSnapshot` and `parsePermissionPrefs`. It is a device permission model, not a user role model.
- `packages/core/src/share/index.ts` holds the portable `lh-share/v1` envelope (`shareEnvelopeSchema`) with a checksum, a base64url codec and the `lh-stats/v1` friend stats schema. It carries no principal, grant or audience field.
- `packages/core/src/share-channels/` holds channel publishing: `engine.ts` (visibility `link` or `invite`, invite tokens with prefix `lh2.` and a minimum secret length of 8, manifest verification), `host-policy.ts` (pinned host check, `MAX_REDIRECT_HOPS = 3`), `bounded-body.ts` (body and node caps), `transport.ts`, `publish.ts`, `import.ts`, `proposals.ts`.
- `packages/core/src/guilds/index.ts` defines guild roles `leader`, `officer`, `member`. `packages/core/src/leagues/` holds signed league mutations and an authority reducer with rate limits. Both belong to the social learning layer and grant nothing over pages, files or settings.
- `packages/db/src/schema.ts` has 136 tables. None of them stores a workspace member, a role, a page grant, a share link or an audit event. The nearest rows are `online_identity` (device key and alias), `online_prefs` (`show_on_leaderboard`, `allow_buddy_requests`, `share_presence`) and `online_inbox`.
- The product today is single-user with optional cloud snapshot sync. Everything below describes the principal and grant model that has to exist before a page, deck or course is handed to a second account.

## 11.1 Principals

### PRM-001 Workspace ownership

- **Parent / sub-features:** root of 11.1, children PRM-001.1 (transfer request), PRM-001.2 (transfer accept), PRM-001.3 (abandoned transfer)
- **What it does:** A workspace has exactly one owner at any instant. The owner is the only principal that can delete the workspace, change billing and start a transfer. A transfer is a two-step handshake: the current owner proposes, the named successor accepts. Until acceptance the current owner keeps every owner capability and the workspace shows a pending transfer banner to both sides.
- **Rules and edge cases:**
  - 1. A workspace row has one `owner_principal_id` and the database refuses a second owner through a unique partial index.
  - 2. Starting a transfer requires the current owner's session to be less than 15 minutes old (`proposal`), so a stolen long-lived session cannot hand the workspace away silently.
  - 3. The transfer expires after 7 days; expiry notifies both sides once and leaves ownership unchanged.
  - 4. Accepting requires the successor to be an active member with a verified email; a pending or suspended member cannot accept.
  - 5. On acceptance the previous owner becomes `admin`, never `member`, so a mis-click cannot lock them out of support actions.
  - 6. An owner cannot transfer to themselves, to a guest, or to a service principal.
  - 7. Deleting the workspace during a pending transfer cancels the transfer first.
  - 8. A transfer proposal is revocable by the current owner at any time before acceptance.
- **Data:** `workspaces.owner_principal_id text not null`, `workspace_transfers(id, workspace_id, from_principal_id, to_principal_id, token_hash, created_at, expires_at, accepted_at, revoked_at)` in migration `040`. Unique partial index on `workspaces(owner_principal_id)` is not enough on its own; enforce one active transfer with a partial unique index on `workspace_transfers(workspace_id) where accepted_at is null and revoked_at is null`.
- **API and events:** `POST /api/workspace/transfer` (propose), `POST /api/workspace/transfer/:id/accept`, `DELETE /api/workspace/transfer/:id` (revoke). Events `workspace.transfer.proposed`, `workspace.transfer.accepted`, `workspace.transfer.expired`. CLI `lh workspace transfer --to <handle>`. MCP tool `workspace_transfer` behind the admin capability.
- **UI:** Settings, Members, row menu on the owner: `Transfer ownership`. Dialog names the successor, states the 7 day expiry and repeats that the current owner drops to admin. Pending state shows a banner on the workspace home for both principals. Error states: `owner_session_too_old`, `successor_not_eligible`, `transfer_already_pending`, `transfer_expired`.
- **Repo placement:** core `packages/core/src/permissions/ownership.ts` (new), repo `packages/db/src/repos/workspace.ts` (new), handler `apps/web/src/server/handlers/workspace/transfer/route.ts` (new), page `apps/web/app/settings/members/page.tsx` (new), tests `packages/core/tests/permissions-ownership.test.ts` (new).
- **Dependencies:** PRM-002, PRM-003, PRM-101, PRM-040 (audit), migration `040`.
- **Acceptance:**
  - [ ] One owner is enforced by the schema, not only by code.
  - [ ] A proposal expires at 7 days and cannot be accepted after expiry.
  - [ ] Acceptance demotes the previous owner to admin in the same transaction.
  - [ ] A pending transfer blocks workspace deletion until it is cancelled.
  - [ ] Every state change writes an audit event.
- **Test plan:** unit (state machine over propose, accept, revoke, expire), handler (403 for non-owner, 409 for a second proposal, 410 for an expired token), UI (banner and dialog states), manual script (two accounts, transfer both ways).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 1 (ownership confirmation flows per surface, `[V]` for Airtable, used as an idea only).
- **Baseline:** `[ ]` no owner, member or transfer row exists in `packages/db/src/schema.ts`.
- **Arabic and RTL:** The transfer dialog is mirrored in RTL, the successor handle stays LTR inside the sentence, and the countdown uses Arabic-Indic digits when the locale is `ar-EG` (see 13).

### PRM-002 Fixed role set

- **Parent / sub-features:** child of PRM-002 root area 11.1, children PRM-002.1 (superset rule), PRM-002.2 (no custom roles in release 1)
- **What it does:** Roles are a fixed ordered set: `owner` > `admin` > `editor` > `commenter` > `viewer`. The role a principal holds at a scope decides which capabilities it has, and nothing outside the capability table in PRM-003 is granted by holding a role.
- **Rules and edge cases:**
  - 1. Each role is a strict superset of the role below it; a test asserts the subset relation over the capability table.
  - 2. A role name is stored as an enum, never as free text.
  - 3. An unknown role string in stored data fails validation and is treated as no access, not as the nearest known role.
  - 4. Custom roles are out of scope for release 1; a request for one is recorded in the settings feedback path instead of being half-built.
  - 5. Guild roles (`leader`, `officer`, `member` in `packages/core/src/guilds/index.ts`) and league roles are separate vocabularies and never map onto workspace roles implicitly.
- **Data:** `workspace_members.role text not null check (role in ('owner','admin','editor','commenter','viewer'))`, same enum on `page_grants.role`, migration `041`.
- **API and events:** Role changes go through one route `PATCH /api/workspace/members/:principalId` with body `{ role }`. Event `workspace.member.role_changed` with `before` and `after`.
- **UI:** Members table column `Role` renders the role as a select limited to the roles the actor may grant (PRM-107). The `owner` row is read-only.
- **Repo placement:** core `packages/core/src/permissions/roles.ts` (new), db repo `packages/db/src/repos/workspace.ts` (new), handler `apps/web/src/server/handlers/workspace/members/route.ts` (new), component `apps/web/src/components/MembersTable.tsx` (new), test `packages/core/tests/permissions-roles.test.ts` (new).
- **Dependencies:** PRM-003, PRM-004, PRM-107.
- **Acceptance:**
  - [ ] The role enum is enforced in the schema and in the zod schema used by the handler.
  - [ ] A subset test over the capability table passes.
  - [ ] An unknown stored role resolves to deny.
  - [ ] Guild roles never appear in workspace role code paths.
- **Test plan:** unit (enum parsing, subset property), handler (invalid role returns 422), UI (select options per actor role).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` AppFlowy four levels) and section 7 (`[V]` AFFiNE two roles) as idea inputs only.
- **Baseline:** `[ ]` no role column exists in `packages/db/src/schema.ts`.
- **Arabic and RTL:** Role labels are translated (`مالك`, `مدير`, `محرر`, `معلّق`, `مشاهد`) and the select opens on the reading side in RTL.

### PRM-003 Capability table in one place

- **Parent / sub-features:** children PRM-003.1 (viewer set), PRM-003.2 (commenter set), PRM-003.3 (editor set), PRM-003.4 (admin set), PRM-003.5 (owner set)
- **What it does:** One exported constant maps every capability to the minimum role that has it. Server checks, UI hiding and documentation all read that constant, so a new capability cannot be added in one layer only.
- **Rules and edge cases:**
  - 1. `viewer`: read pages, read comments, read decks and courses, read the member list.
  - 2. `commenter`: viewer plus create a comment, resolve own comment.
  - 3. `editor`: commenter plus create, edit, move and delete pages and rows, create decks and cards.
  - 4. `admin`: editor plus manage members, manage share links, manage integrations, read the audit log, restore from trash.
  - 5. `owner`: admin plus billing, transfer ownership, delete workspace.
  - 6. A capability id is a dotted string (`page.read`, `member.manage`); a capability missing from the table is denied for every role.
  - 7. Adding a capability without a table row fails a unit test that compares the capability enum with the table keys.
- **Data:** no table; the table is a typed constant. Capability ids are stored in audit events as strings.
- **API and events:** exported as `CAPABILITY_MIN_ROLE` and `roleHas(role, capability)` from `@learning-hub/core/permissions`. No route of its own.
- **UI:** Every control bound to a capability uses one component `apps/web/src/ui/Can.tsx` (new) that reads the effective role from PRM-005. Hidden controls are still denied on the server.
- **Repo placement:** core `packages/core/src/permissions/capabilities.ts` (new), export added in `packages/core/package.json`, UI `apps/web/src/ui/Can.tsx` (new), test `packages/core/tests/permissions-capabilities.test.ts` (new).
- **Dependencies:** PRM-002, PRM-005, PRM-080.
- **Acceptance:**
  - [ ] Every capability in the enum has a table row.
  - [ ] `roleHas` is pure and table-tested for all 5 roles times all capabilities.
  - [ ] No handler hard-codes a role name comparison.
- **Test plan:** unit (exhaustive matrix), handler (a spot check per capability family), grep check in CI that role literals appear only in `permissions/`.
- **Sources:** our design; the capability split follows the roles described in `../research/gap1-permissions-roles-audit-logs.md` sections 1, 3 and 6 as ideas only.
- **Baseline:** `[ ]` no capability table exists; `packages/core/src/permissions/index.ts` covers device capabilities only.
- **Arabic and RTL:** Capability ids and role keys are never shown to users; their labels come from the i18n catalog in 13.

### PRM-004 Three scopes and narrowest wins

- **Parent / sub-features:** children PRM-004.1 (workspace scope), PRM-004.2 (page tree scope), PRM-004.3 (single page scope), PRM-004.4 (resolution order)
- **What it does:** A grant exists at exactly one of three scopes: the workspace, a page tree rooted at a page, or one page. The effective role for a principal on a page is the role from the narrowest scope that names that principal.
- **Rules and edge cases:**
  - 1. Scopes are checked page, then tree, then workspace; the first scope with a grant decides.
  - 2. A page grant may raise or lower the inherited role, including lowering an editor to viewer on one page.
  - 3. Lowering the workspace root is impossible: the root page cannot carry a narrower grant than the workspace role for the same principal.
  - 4. A grant on a page applies to its descendants through inheritance (PRM-036) unless a descendant sets its own grant.
  - 5. A grant that names a page in the trash is ignored and restored with the page.
  - 6. A grant with an expired `expires_at` is ignored at read time without waiting for a cleanup job.
- **Data:** `page_grants(id, workspace_id, page_id, principal_id, role, granted_by, created_at, expires_at)`, `workspace_members(workspace_id, principal_id, role, ...)`, migration `041`.
- **API and events:** `GET /api/pages/:id/access` returns the resolved role and the chain that produced it. `PUT /api/pages/:id/access` writes a page grant. Events `page.grant.added`, `page.grant.removed`, `page.grant.changed`.
- **UI:** The share dialog lists each principal with a source label (`from workspace`, `from parent page`, `set on this page`) and the resolved role. Lowering shows the previous inherited role struck through.
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts` (new), db repo `packages/db/src/repos/page-grants.ts` (new), handler `apps/web/src/server/handlers/pages/access/route.ts` (new), component `apps/web/src/components/ShareDialog.tsx` (new).
- **Dependencies:** PRM-002, PRM-005, PRM-036, PRM-037.
- **Acceptance:**
  - [ ] Resolution is a pure function with a table test over the three scopes.
  - [ ] A page grant can lower a role below the inherited one.
  - [ ] The workspace root rejects a narrowing grant.
  - [ ] Expired grants are ignored without a background job.
- **Test plan:** unit (scope resolution table), handler (grant write and read), UI (source labels), manual script (three accounts at three scopes).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` direct grant overrides parent in both directions) and section 1 (`[V]` Airtable max rule) as two candidate rules, resolved here in favor of the narrower-wins override.
- **Baseline:** `[ ]` no grant table exists.
- **Arabic and RTL:** Source labels are translated; the struck-through previous role keeps its LTR role key visible for support, with the Arabic label beside it.

### PRM-005 Effective role is one pure function

- **Parent / sub-features:** children PRM-005.1 (input shape), PRM-005.2 (deterministic output), PRM-005.3 (explanation payload)
- **What it does:** `effectiveRole(principal, page)` takes the principal id, the page id, the workspace role, the ordered ancestor grants and the page grant, and returns the role plus the id of the grant that decided it. Every server check and every UI hide reads its answer.
- **Rules and edge cases:**
  - 1. The function is pure: no database handle, no clock, no environment.
  - 2. Its input is a plain object so the same function runs in the web app, the MCP server and the CLI.
  - 3. The output is `{ role, source: 'page' | 'tree' | 'workspace' | 'none', grantId }`.
  - 4. A principal with no grant returns `role: null, source: 'none'`.
  - 5. An ancestor chain deeper than 64 pages fails with a typed error instead of looping.
  - 6. A cycle in the page tree returns the deny result and logs one warning.
- **Data:** none; input types `EffectiveRoleInput` and `EffectiveRoleResult`.
- **API and events:** exported from `@learning-hub/core/permissions`. The access route in PRM-004 returns its output verbatim.
- **UI:** Denied screens show `no access` without naming whether the page exists, so a probe cannot enumerate titles.
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts` (new), tests `packages/core/tests/permissions-effective-role.test.ts` (new), shared consumer in `apps/server/src/routes/shared.ts`.
- **Dependencies:** PRM-004, PRM-006, PRM-080.
- **Acceptance:**
  - [ ] The function has no I/O imports (checked by a lint rule).
  - [ ] Depth 64 and cycle cases are covered by tests.
  - [ ] Deny results never include a page title.
- **Test plan:** unit (table of 20 input cases), property test (adding a grant never changes a decision from another scope), handler (denied page returns the same body as a missing page).
- **Sources:** our design.
- **Baseline:** `[ ]` not present; `apps/server/src/routes/shared.ts` has no access helper today.
- **Arabic and RTL:** Denied and missing states use the same translated string in both directions, so the wording cannot leak existence.

### PRM-006 Explicit deny beats allow

- **Parent / sub-features:** children PRM-006.1 (deny row shape), PRM-006.2 (deny on a subtree), PRM-006.3 (deny and inheritance)
- **What it does:** A grant row may carry `effect: 'allow' | 'deny'`. A deny at a narrower scope beats an allow at a broader scope, and a deny at the same scope as an allow wins. This is how a workspace editor is kept out of one sensitive page without moving it.
- **Rules and edge cases:**
  - 1. Resolution order: page deny, page allow, tree deny, tree allow, workspace allow, default deny.
  - 2. A deny never expands access; it only removes it.
  - 3. A deny on a page tree hides the subtree from listings and search for that principal.
  - 4. A deny row for a principal that is not a member is allowed and has no effect until the principal joins.
  - 5. Removing the last allow while a deny exists leaves the principal denied; the UI says so before the edit is saved.
  - 6. Deny rows are visible only to admins in the share dialog.
- **Data:** `page_grants.effect text not null default 'allow' check (effect in ('allow','deny'))`, migration `042` (alter).
- **API and events:** `PUT /api/pages/:id/access` accepts `effect`. Event `page.grant.denied` distinct from `page.grant.added` so the audit log can be filtered.
- **UI:** Share dialog advanced section `Restrict access` with a lock icon; the row explains that the principal is a workspace member and will lose access to this page and its children.
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts`, db repo `packages/db/src/repos/page-grants.ts`, handler `apps/web/src/server/handlers/pages/access/route.ts`, test `packages/core/tests/permissions-deny.test.ts` (new).
- **Dependencies:** PRM-004, PRM-005, PRM-084.
- **Acceptance:**
  - [ ] A page deny beats a workspace allow.
  - [ ] A tree deny hides descendants from listings and search.
  - [ ] Same-scope deny beats same-scope allow.
  - [ ] Removing an allow under a deny leaves access denied and says so.
- **Test plan:** unit (precedence table), handler (deny then read returns 403 with no title), UI (restrict flow), manual script (editor denied on one page).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` explicit page grant lowers inherited access) supports the direction, not the deny row.
- **Baseline:** `[ ]` no effect column and no grant table.
- **Arabic and RTL:** The lock icon sits on the trailing edge in LTR and leading edge in RTL; the explanation string is mirrored.

### PRM-007 Guest principal

- **Parent / sub-features:** children PRM-007.1 (guest invite), PRM-007.2 (guest view), PRM-007.3 (guest removal)
- **What it does:** A guest is a principal with no workspace membership that can read or comment on named pages only. A guest sees those pages in a flat `Shared with you` list, never the workspace tree.
- **Rules and edge cases:**
  - 1. A guest holds page or tree grants only; the schema refuses a guest row in `workspace_members`.
  - 2. A guest cannot be granted `editor` on the workspace root.
  - 3. A guest's sidebar contains the shared pages and nothing else, and search runs only over those pages.
  - 4. Removing a guest deletes their grants and their pending invites in one transaction.
  - 5. A guest who later joins the workspace keeps their page grants and gains the workspace role, and the narrower grant still wins.
  - 6. Guest count is limited per workspace and the limit is shown in settings (PRM-106).
- **Data:** `principals.kind text not null check (kind in ('member','guest','service','anonymous'))`, `principals.workspace_id`, migration `041`.
- **API and events:** `POST /api/workspace/guests` (invite), `DELETE /api/workspace/guests/:id`. Events `guest.invited`, `guest.removed`.
- **UI:** Members page tab `Guests` with a count against the limit, per-guest page count, and a `Remove access` action.
- **Repo placement:** core `packages/core/src/permissions/principals.ts` (new), db repo `packages/db/src/repos/principals.ts` (new), handler `apps/web/src/server/handlers/workspace/guests/route.ts` (new), page `apps/web/app/settings/members/page.tsx`.
- **Dependencies:** PRM-004, PRM-100, PRM-106, PRM-029.
- **Acceptance:**
  - [ ] A guest row cannot exist in `workspace_members`.
  - [ ] Guest sidebar shows only shared pages.
  - [ ] Guest search scope is limited to shared pages.
  - [ ] Removal deletes grants and invites atomically.
- **Test plan:** unit (principal kind rules), handler (guest invite, guest read, guest denied on unshared page), UI (guests tab), manual script (guest account with two pages).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` guest editors never become members) as an idea.
- **Baseline:** `[ ]` no principal table.
- **Arabic and RTL:** `Shared with you` is translated and the guest list is a plain vertical list that mirrors without reordering.

### PRM-008 Group principal

- **Parent / sub-features:** children PRM-008.1 (group create), PRM-008.2 (group grant), PRM-008.3 (membership change)
- **What it does:** A workspace group is a named set of members that can hold one grant. Granting a page to a group grants it to the current members; a member who joins later gets the same access; a member who leaves loses it at the next resolution.
- **Rules and edge cases:**
  - 1. A group is resolved at read time, never copied into per-member rows.
  - 2. A group grant and a direct grant on the same page resolve to the higher role, and a direct deny beats the group grant.
  - 3. Nested groups are out of scope for release 1; a group cannot contain a group.
  - 4. Deleting a group removes its grants and writes one audit event listing the affected pages.
  - 5. A group name is unique per workspace, case-insensitive, and must not be blank after trimming.
- **Data:** `principal_groups(id, workspace_id, name, created_by)`, `principal_group_members(group_id, principal_id)`, `page_grants.principal_id` may point at a group principal id, migration `043`.
- **API and events:** `POST /api/workspace/groups`, `PATCH /api/workspace/groups/:id`, `PUT /api/workspace/groups/:id/members`. Events `group.created`, `group.member.added`, `group.member.removed`, `group.deleted`.
- **UI:** Settings, Groups: list with member count and shared page count. Share dialog offers groups above individual members.
- **Repo placement:** core `packages/core/src/permissions/groups.ts` (new), db repo `packages/db/src/repos/principal-groups.ts` (new), handler `apps/web/src/server/handlers/workspace/groups/route.ts` (new).
- **Dependencies:** PRM-004, PRM-006, PRM-009.
- **Acceptance:**
  - [ ] Group membership resolves at read time.
  - [ ] Direct deny beats group allow.
  - [ ] Nested groups are refused.
  - [ ] Deleting a group removes its grants.
- **Test plan:** unit (resolution with group plus direct grant), handler (group CRUD), UI (share dialog ordering), manual script (member added after the grant).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` workspace groups) as an idea only.
- **Baseline:** `[ ]` no group table; guilds in `packages/core/src/guilds/index.ts` are a social concept.
- **Arabic and RTL:** Group names may be Arabic; the list sorts by locale collation, not by byte order, so Arabic names do not sort after Latin ones.

### PRM-009 Service principal for automations and tokens

- **Parent / sub-features:** children PRM-009.1 (token create), PRM-009.2 (token scopes), PRM-009.3 (token revoke)
- **What it does:** An automation, the MCP server or the CLI can act with a token that belongs to a service principal. The principal has a role no higher than `editor` and a capability list that is a subset of that role.
- **Rules and edge cases:**
  - 1. A token is shown once at creation and stored only as a hash.
  - 2. A token carries an explicit capability list; a capability outside the list is denied even if the role would allow it.
  - 3. A token cannot hold `billing`, `member.manage` or `workspace.delete` in release 1.
  - 4. A token has an optional expiry and a mandatory label.
  - 5. Revoking a token takes effect on the next request, with no cache window.
  - 6. A token never appears in an audit event body, only its id and label.
  - 7. The last admin cannot be replaced by a service principal.
- **Data:** `api_tokens(id, workspace_id, principal_id, label, token_hash, capabilities text[], created_by, created_at, expires_at, revoked_at)`, migration `044`.
- **API and events:** `POST /api/workspace/tokens`, `DELETE /api/workspace/tokens/:id`, `GET /api/workspace/tokens` (metadata only). Events `token.created`, `token.revoked`.
- **UI:** Settings, Developer: table of tokens with label, capabilities, last used time and a revoke button. The creation dialog shows the secret once with a copy button and a warning that it cannot be shown again.
- **Repo placement:** core `packages/core/src/permissions/tokens.ts`, db repo `packages/db/src/repos/api-tokens.ts`, handler `apps/web/src/server/handlers/workspace/tokens/route.ts` and CLI `apps/cli/src/commands/token.ts` were all built and then deleted in S56 (#2148); migration 642 drops `api_tokens`, and `apps/web/tests/tokens-removed.test.ts` keeps them out. The credential system that exists is `api_keys`.
- **Dependencies:** PRM-003, PRM-040.
- **Acceptance:**
  - [ ] The secret is returned once and stored hashed.
  - [ ] Capability list is enforced on every request.
  - [ ] Revocation takes effect immediately.
  - [ ] Token secrets never reach the audit log.
- **Test plan:** unit (scope intersection), handler (create, use, revoke, use after revoke), UI (one-time reveal), manual script (CLI with a scoped token).
- **Sources:** our design.
- **Baseline:** `[ ]` no token table; `apps/mcp/src/tools/` and `apps/cli/src/commands/` run without authentication today.
- **Arabic and RTL:** Token labels may be Arabic; the secret itself is always LTR and selectable, and the copy button sits at the trailing edge.

### PRM-100 Anonymous principal for link visitors

- **Parent / sub-features:** children PRM-100.1 (anonymous read), PRM-100.2 (anonymous comment refusal), PRM-100.3 (rate limit)
- **What it does:** A visitor holding a share link is an anonymous principal with exactly the capability the link grants: read, or read and comment when the visitor is signed in. Nothing else is reachable.
- **Rules and edge cases:**
  - 1. Anonymous access is always scoped to the single page or tree the token names.
  - 2. An anonymous visitor cannot list siblings, open the workspace, or resolve a page id that the token does not name.
  - 3. Comments from an anonymous visitor are refused; commenting requires a signed-in principal, and the UI offers sign-in instead of an anonymous comment box.
  - 4. Anonymous reads are rate limited per token and per IP bucket.
  - 5. A token that names a page in the trash returns the same body as an unknown token.
  - 6. Anonymous reads never write to the page's `updated_at` or to any presence channel.
- **Data:** `share_links(id, page_id, token_hash, role, expires_at, created_by, revoked_at, last_used_at)`, migration `045`.
- **API and events:** `GET /s/:token` renders the page. Event `share_link.used` is sampled, not one row per request, to keep the audit log readable.
- **UI:** Public reader view with a header strip naming the workspace and a `Sign in to comment` button. No sidebar, no search box, no breadcrumb into the workspace.
- **Repo placement:** handler `apps/web/src/server/handlers/share/read/route.ts` (new), page `apps/web/app/s/[token]/page.tsx` (new), core `packages/core/src/permissions/anonymous.ts` (new).
- **Dependencies:** PRM-020, PRM-021, PRM-022, PRM-073.
- **Acceptance:**
  - [ ] Anonymous access reaches only the named page.
  - [ ] Anonymous comments are refused with a sign-in prompt.
  - [ ] Trash and unknown token bodies are identical.
  - [ ] Anonymous reads do not touch `updated_at`.
- **Test plan:** unit (capability set for anonymous), handler (sibling page 403, trashed page 404), UI (reader view), manual script (incognito visitor).
- **Sources:** our design.
- **Baseline:** `[ ]` no share link table or reader route.
- **Arabic and RTL:** The reader view sets `dir` from the page content language, keeps the token in the URL, and shows the workspace name in the page language.

### PRM-101 Principal identity binding

- **Parent / sub-features:** children PRM-101.1 (email verification), PRM-101.2 (handle), PRM-101.3 (identity merge)
- **What it does:** A principal is bound to one verified email and one handle. Invites, grants and audit events reference the principal id, never the raw email, so a later email change does not rewrite history.
- **Rules and edge cases:**
  - 1. An email can belong to one principal per workspace; a second invite to the same email updates the pending principal.
  - 2. A handle is unique per workspace, 3 to 32 characters, letters, digits and underscore, case-insensitive.
  - 3. Changing the email keeps the principal id and writes an audit event with the old and new hash.
  - 4. Two principals that turn out to be one person merge only by an explicit admin action that lists the grants to be moved.
  - 5. A merge is refused when the two principals hold grants that conflict on the same page.
  - 6. A principal row stores the email normalized to lowercase and trimmed.
- **Data:** `principals(id, workspace_id, kind, email, email_verified_at, handle, display_name, created_at, deactivated_at)`, migration `041`.
- **API and events:** `PATCH /api/me` for email and handle, `POST /api/workspace/principals/merge` for admins. Events `principal.email_changed`, `principal.handle_changed`, `principal.merged`.
- **UI:** Account settings shows the handle with a uniqueness check as the user types. Merge lives in Members, row menu, `Merge duplicate account`, behind an admin confirmation that lists grants.
- **Repo placement:** core `packages/core/src/permissions/principals.ts`, db repo `packages/db/src/repos/principals.ts`, handler `apps/web/src/server/handlers/workspace/principals/route.ts` (new), page `apps/web/app/settings/account/page.tsx`.
- **Dependencies:** PRM-007, PRM-029, PRM-040.
- **Acceptance:**
  - [ ] Handle uniqueness is enforced by a case-insensitive unique index.
  - [ ] Email change keeps the principal id.
  - [ ] Merge refuses conflicting grants.
  - [ ] Audit events store principal ids, not emails.
- **Test plan:** unit (normalization, handle validation), handler (duplicate handle 409, merge conflict 409), UI (inline uniqueness), manual script (email change then invite to the old address).
- **Sources:** our design; `packages/core/src/identity-crypto.ts` already signs payloads with an alias, which is why the handle is a stable display value.
- **Baseline:** `[~]` `online_identity` stores `user_id` and `alias` in `packages/db/src/schema.ts`; there is no workspace principal.
- **Arabic and RTL:** Handles stay LTR inside RTL text, Arabic display names are allowed, and the handle field uses `dir="ltr"` with `unicode-bidi: isolate`.

### PRM-102 Role change takes effect within one minute

- **Parent / sub-features:** children PRM-102.1 (cache key), PRM-102.2 (session revalidation), PRM-102.3 (downgrade notice)
- **What it does:** A role change is visible to the affected principal within 60 seconds, including on an open tab, and a downgrade that removes access to the page being viewed replaces it with the denied state.
- **Rules and edge cases:**
  - 1. The server caches the effective role per principal and page for at most 60 seconds and keys the cache by the member row's `updated_at`.
  - 2. A write that changes a role bumps a workspace revision counter that invalidates all cached roles for that workspace.
  - 3. The web client re-reads its access on window focus and on a server-sent invalidation event.
  - 4. A removed principal is signed out of the workspace immediately on the next request, not after the cache window.
  - 5. A downgrade from editor to viewer while an edit is open blocks the save with a message that names the new role.
- **Data:** `workspaces.access_revision bigint not null default 0`, migration `046`.
- **API and events:** Event `workspace.access.changed` on the workspace channel. `GET /api/me/access?pageId=` returns the current effective role.
- **UI:** A toast on downgrade: `Your role changed to viewer`. An open editor switches to read-only without losing local draft text.
- **Repo placement:** core `packages/core/src/permissions/cache.ts` (new), handler `apps/web/src/server/handlers/workspace/access/route.ts` (new), client hook `apps/web/src/lib/use-access.ts` (new).
- **Dependencies:** PRM-004, PRM-005, PRM-104.
- **Acceptance:**
  - [ ] Cache TTL is 60 seconds or less.
  - [ ] A role write bumps the revision counter.
  - [ ] Removed principals are refused on the next request.
  - [ ] A downgrade keeps the local draft.
- **Test plan:** unit (cache invalidation), handler (revision bump), UI (downgrade while editing), manual script (two tabs, role change).
- **Sources:** our design.
- **Baseline:** `[ ]` no access cache or revision column.
- **Arabic and RTL:** The downgrade toast is translated and appears at the top center in both directions, avoiding overlap with the RTL sidebar.

### PRM-103 Content reassignment on member removal

- **Parent / sub-features:** children PRM-103.1 (owned pages), PRM-103.2 (decks and courses), PRM-103.3 (choice of target)
- **What it does:** When a member is removed, their pages, decks and courses move to a principal the admin chooses, or to the workspace owner by default. Nothing is deleted and nothing is left owned by a principal with no access.
- **Rules and edge cases:**
  - 1. The removal dialog requires a target principal before the confirm button enables.
  - 2. Reassignment moves `created_by` and `owner_principal_id`, never the content ids, so links keep working.
  - 3. Shared links created by the removed member keep working; the share dialog shows the new owner.
  - 4. Reassignment is refused for content in another member's private section; that content is listed for a manual decision instead.
  - 5. The audit event lists counts per content type, not every id.
- **Data:** `pages.owner_principal_id`, `decks.owner_principal_id`, `courses.owner_principal_id`, migration `047`.
- **API and events:** `POST /api/workspace/members/:id/remove` with body `{ reassignTo }`. Event `member.removed` with a `reassigned` summary object.
- **UI:** Removal dialog with a principal picker, a count per content type and a link to the audit entry afterwards.
- **Repo placement:** core `packages/core/src/permissions/reassign.ts` (new), db repo `packages/db/src/repos/workspace.ts`, handler `apps/web/src/server/handlers/workspace/members/route.ts`.
- **Dependencies:** PRM-104, PRM-040, PRM-042.
- **Acceptance:**
  - [ ] Removal requires a reassignment target.
  - [ ] Content ids do not change.
  - [ ] Share links survive reassignment.
  - [ ] The audit event carries counts, not ids.
- **Test plan:** unit (reassignment plan), handler (removal with and without a target), UI (dialog gating), manual script (remove a member with a shared page).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 5 (`[V]` user deactivation with doc-ownership reassignment) as an idea.
- **Baseline:** `[ ]` no owner column on content tables.
- **Arabic and RTL:** The principal picker searches by display name with Arabic-aware matching and shows the handle LTR.

### PRM-104 Member removal semantics

- **Parent / sub-features:** children PRM-104.1 (session invalidation), PRM-104.2 (grant cleanup), PRM-104.3 (rejoin)
- **What it does:** Removing a member ends their sessions, deletes their grants and invites, keeps their audit trail, and allows a later re-invite that starts from no access.
- **Rules and edge cases:**
  - 1. Removal is immediate for authentication: the next request with the old session returns 401.
  - 2. Grants and pending invites are deleted in the same transaction.
  - 3. Audit events survive with the principal id and display name at the time of the event.
  - 4. Re-inviting the same email creates a new membership with no grants and reuses the principal id, so history stays continuous.
  - 5. The last admin cannot be removed; the request fails with a message naming the constraint.
  - 6. Removing the owner is impossible; the owner must transfer first (PRM-001).
- **Data:** `workspace_members.removed_at`, `principals.deactivated_at`, migration `041`.
- **API and events:** `DELETE /api/workspace/members/:id` with the reassignment body from PRM-103. Event `member.removed`.
- **UI:** Members table hides removed principals by default and offers a `Show removed` toggle that reads the audit trail.
- **Repo placement:** handler `apps/web/src/server/handlers/workspace/members/route.ts`, core `packages/core/src/permissions/principals.ts`, db repo `packages/db/src/repos/workspace.ts`.
- **Dependencies:** PRM-103, PRM-105, PRM-040.
- **Acceptance:**
  - [ ] Removal invalidates sessions on the next request.
  - [ ] Grants and invites are deleted in the same transaction.
  - [ ] Audit events survive removal.
  - [ ] Re-invite reuses the principal id with no grants.
  - [ ] The last admin cannot be removed.
- **Test plan:** unit (removal plan), handler (remove, then act with the old session), UI (show removed), manual script (remove, re-invite, confirm no access).
- **Sources:** our design.
- **Baseline:** `[ ]` no membership table.
- **Arabic and RTL:** `Show removed` and the removed state label are translated; the removed principal's name keeps its original script.

### PRM-105 Self-demotion and last-owner protection

- **Parent / sub-features:** children PRM-105.1 (self-demote), PRM-105.2 (last owner), PRM-105.3 (irreversibility notice)
- **What it does:** An admin or owner may lower their own role, but the workspace can never be left without an owner and never without at least one admin who can restore access.
- **Rules and edge cases:**
  - 1. Self-demotion from owner is refused while a transfer is pending; the user must cancel or complete the transfer.
  - 2. Self-demotion from admin is allowed unless they are the last admin, in which case the request returns a typed error naming the constraint.
  - 3. Self-demotion is immediate and the user loses the members page in the same request.
  - 4. Restoring the role requires another admin or owner.
  - 5. The confirmation dialog states that the change cannot be undone by the user who makes it.
- **Data:** no new table; constraints computed from `workspace_members`.
- **API and events:** same route as PRM-002 with a `self` flag in the audit event. Event `member.self_demoted`.
- **UI:** Members table, own row, `Change my role` with a dialog that lists what is lost.
- **Repo placement:** core `packages/core/src/permissions/roles.ts`, handler `apps/web/src/server/handlers/workspace/members/route.ts`, test `packages/core/tests/permissions-last-admin.test.ts` (new).
- **Dependencies:** PRM-001, PRM-002, PRM-104.
- **Acceptance:**
  - [ ] The last admin cannot demote themselves.
  - [ ] The owner cannot demote while a transfer is pending.
  - [ ] The dialog states irreversibility.
- **Test plan:** unit (constraint checks), handler (409 cases), UI (dialog copy), manual script (two admins, one demotes).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 9 (`[V]` Heptabase self-demotion irreversible without the owner) as an idea.
- **Baseline:** `[ ]` no membership table.
- **Arabic and RTL:** The dialog lists lost capabilities as translated rows, each with the role key in LTR parentheses for support.

### PRM-106 Seat and role limits

- **Parent / sub-features:** children PRM-106.1 (member limit), PRM-106.2 (guest limit), PRM-106.3 (limit display)
- **What it does:** Each workspace has a member limit and a guest limit. The limits are our own numbers marked `proposal`, shown in settings, and enforced before an invite is created rather than after acceptance.
- **Rules and edge cases:**
  - 1. Proposed defaults: 5 members and 5 guests on the free tier, 50 members and 50 guests on the paid tier (`proposal`, no vendor number adopted).
  - 2. The limit counts active members and pending invites, so a burst of invites cannot overshoot.
  - 3. A request over the limit returns 409 with `limit: 'members'` and the current count.
  - 4. Removing a member frees a seat immediately.
  - 5. The limit never applies to the owner.
  - 6. The settings page states the number and the current usage as `3 of 5`.
- **Data:** `workspaces.member_limit int`, `workspaces.guest_limit int`, migration `048`.
- **API and events:** enforced in the invite handler; event `workspace.limit.reached` once per day per workspace to avoid log spam.
- **UI:** Settings, Members header shows usage; the invite dialog disables submit at the limit with a link to plans.
- **Repo placement:** core `packages/core/src/permissions/limits.ts` (new), handler `apps/web/src/server/handlers/workspace/invites/route.ts` (new), page `apps/web/app/settings/members/page.tsx`.
- **Dependencies:** PRM-029, PRM-007, 15 (plans).
- **Acceptance:**
  - [ ] Pending invites count toward the limit.
  - [ ] Over-limit invites return 409 with the limit name.
  - [ ] Removing a member frees a seat at once.
  - [ ] The owner never counts against the limit.
- **Test plan:** unit (count function), handler (invite at limit), UI (disabled state), manual script (fill to the limit then invite).
- **Sources:** our design; limits are `proposal` numbers, no vendor limit is adopted.
- **Baseline:** `[ ]` no limit columns.
- **Arabic and RTL:** Usage strings use locale digits and the format `٣ من ٥` under `ar-EG`; the sentence order follows the translated template, not the English word order.

### PRM-107 Grant ceiling

- **Parent / sub-features:** children PRM-107.1 (role ceiling), PRM-107.2 (page grant ceiling), PRM-107.3 (token ceiling)
- **What it does:** A principal can grant only roles at or below its own role, and only on scopes where it holds `member.manage` or `share.manage`.
- **Rules and edge cases:**
  - 1. An admin can grant `admin`, `editor`, `commenter` and `viewer`, never `owner`.
  - 2. An editor with `share.manage` can grant `commenter` and `viewer` on pages they can read.
  - 3. A grant above the actor's role returns 403 with `grant_ceiling`.
  - 4. Editing a grant that is already above the actor's role is refused, and the dialog shows the row as read-only.
  - 5. A service token can grant nothing in release 1.
- **Data:** no new table; the check reads the actor's effective role at the target scope.
- **API and events:** enforced in every grant handler; event `grant.refused` with the reason code, sampled to one per minute per actor.
- **UI:** Share dialog limits the role select to the ceiling and shows a short line: `You can grant up to editor`.
- **Repo placement:** core `packages/core/src/permissions/ceiling.ts` (new), handler `apps/web/src/server/handlers/pages/access/route.ts`, component `apps/web/src/components/ShareDialog.tsx`.
- **Dependencies:** PRM-002, PRM-003, PRM-009.
- **Acceptance:**
  - [ ] A grant above the actor's role is refused.
  - [ ] Editing an over-ceiling grant is read-only.
  - [ ] The role select never offers a role above the ceiling.
  - [ ] Service tokens cannot grant.
- **Test plan:** unit (ceiling table), handler (403 cases), UI (select options), manual script (editor invites a viewer).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 1 (`[V]` no one grants higher than their own) as an idea.
- **Baseline:** `[ ]` no grant model.
- **Arabic and RTL:** The ceiling line is translated and keeps the role key in LTR, e.g. `يمكنك المنح حتى editor`.

### PRM-108 Deactivated principal states

- **Parent / sub-features:** children PRM-108.1 (pending), PRM-108.2 (suspended), PRM-108.3 (deleted account)
- **What it does:** A principal row always has a state: `pending`, `active`, `suspended` or `deleted`. The share dialog and members table render the state instead of a role when the state removes access, so nobody believes a pending invitee can read a page.
- **Rules and edge cases:**
  - 1. `pending`: invite sent, no access until accepted; the role column shows `Pending`.
  - 2. `active`: normal resolution.
  - 3. `suspended`: all access denied, grants kept for restore.
  - 4. `deleted`: grants removed, history kept, row rendered as `Deleted account` and not selectable.
  - 5. A state change writes an audit event with before and after.
  - 6. Re-inviting a suspended principal restores `active` and keeps grants.
- **Data:** `principals.state text not null check (state in ('pending','active','suspended','deleted'))`, migration `041`.
- **API and events:** `POST /api/workspace/principals/:id/suspend`, `POST /api/workspace/principals/:id/restore`. Events `principal.suspended`, `principal.restored`.
- **UI:** State chip in Members and in the share dialog row. The chip uses a distinct color per state and a tooltip that says what access remains.
- **Repo placement:** core `packages/core/src/permissions/principals.ts`, handler `apps/web/src/server/handlers/workspace/principals/route.ts`, component `apps/web/src/components/PrincipalChip.tsx` (new).
- **Dependencies:** PRM-101, PRM-104, PRM-040.
- **Acceptance:**
  - [ ] Every principal row has a state.
  - [ ] Suspended denies all access while keeping grants.
  - [ ] Deleted rows are not selectable.
  - [ ] State changes are audited.
- **Test plan:** unit (state to access map), handler (suspend then read), UI (chip states), manual script (suspend, restore).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 1 (`[V]` grayed-out collaborator statuses replace the permission level) as an idea.
- **Baseline:** `[ ]` no principal table.
- **Arabic and RTL:** State chips are translated single words that fit the chip in Arabic without truncation; the chip keeps a fixed height across scripts.
