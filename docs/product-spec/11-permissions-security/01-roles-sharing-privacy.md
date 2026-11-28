# 11. Permissions, roles, sharing and privacy

Status legend: `[x]` exists in the repo today, `[~]` partly exists, `[ ]` not built. Baseline claims were checked against `packages/core/src` and `packages/db/src` at commit 37105ab. Competitor behavior is not asserted here. Where an entry leans on a competitor idea it points to the research file, and any claim not backed by research is marked `[unverified]`.

## 11.0 What the repo has today

- `packages/core/src/permissions/index.ts` is an OS and browser capability catalog (notifications, push, exact alarms, battery optimization). It is a device permission model, not a user role model. Decisions ("ask now", "later", "never") are stored locally per device.
- `packages/core/src/share/index.ts` has a share envelope with a checksum and an encode and decode path.
- `packages/core/src/share-channels/` has host policy, bounded body reads, publish, import, proposals and transport. `host-policy.ts` and `bounded-body.ts` are the pinned-fetch and size guards.
- `packages/core/src/guilds` and `leagues/authority.ts` hold group concepts. They are for the learning social layer, not for page sharing.
- There is no workspace member, role, page ACL, row-level rule or audit log in the database schema.

The product today is single-user with an optional cloud snapshot sync. The entries below describe what multi-user sharing needs before any page is shared with a second account.

## 11.1 Principals and roles

- **PRM-001** A workspace has exactly one owner. Ownership transfer needs the current owner to confirm and the new owner to accept.
  - [ ] Owner is stored on the workspace row.
  - [ ] Transfer is a two-step action with an expiry of 7 days.
  - [ ] The previous owner becomes an admin after transfer, not a member.
- **PRM-002** Roles are a fixed ordered set: owner, admin, editor, commenter, viewer.
  - [ ] Each role is a strict superset of the one below it.
  - [ ] A role never grants a capability outside the table in PRM-003.
  - [ ] No custom roles in the first release. Revisit only after real requests exist. `[unverified]` whether competitors need custom roles for our target users.
- **PRM-003** Capability table, enforced in one place in `packages/core`.
  - [ ] viewer: read pages, read comments.
  - [ ] commenter: viewer plus add and resolve own comments.
  - [ ] editor: commenter plus create, edit, move, delete pages and rows.
  - [ ] admin: editor plus manage members, manage shares, manage integrations, view audit log.
  - [ ] owner: admin plus billing, transfer, delete workspace.
- **PRM-004** Roles apply at three scopes: workspace, page tree and single page. The narrowest scope wins.
  - [ ] A page-level role can raise or lower access relative to the workspace role.
  - [ ] Lowering below the workspace role is allowed only for the page tree, not for the workspace root.
  - [ ] The effective role is computed by a pure function `effectiveRole(principal, page)` with table tests.
- **PRM-005** Guests are principals with no workspace membership and access to named pages only.
  - [ ] A guest never sees the sidebar tree outside the shared pages.
  - [ ] A guest cannot be added to a workspace-level role.
  - [ ] Guest count has a limit that is shown in settings.

## 11.2 Share links and invitations

- **PRM-010** A share link is private by default and must be turned on per page.
  - [ ] Creating a page never creates a link.
  - [ ] The link token has at least 128 bits of entropy and is stored hashed.
  - [ ] Turning sharing off invalidates the token.
- **PRM-011** Share links have a role (viewer or commenter) and an optional expiry.
  - [ ] Expiry options: 1 day, 7 days, 30 days, never.
  - [ ] An expired link returns the same response as a revoked link, so expiry does not leak existence.
- **PRM-012** Invitations are by email or by existing account handle.
  - [ ] An invite shows the inviter's name, the page title and the role before it is accepted.
  - [ ] Pending invites can be revoked.
  - [ ] An invite to an unregistered email creates a pending principal that binds to the account at sign-up.
- **PRM-013** Link sharing and public publishing are two different features.
  - [ ] Public publishing (see 14.2) needs an explicit second confirmation that names the audience as "anyone on the internet".
  - [ ] The UI never uses the word "public" for an anyone-with-link share.
- **PRM-014** Sub-pages inherit the parent share by default, with an explicit indicator, and the user can break inheritance.
  - [ ] A shared parent shows the inherited count in the share dialog.
  - [ ] Moving a page under a shared parent shows a warning that it becomes visible to that audience.
  - [ ] Moving a page out of a shared parent drops inherited access immediately.
- **PRM-015** Databases share as a unit. Row-level exposure rules are PRM-030 to PRM-033.

## 11.3 Row-level and view-level exposure

- **PRM-030** A filtered view is not a security boundary.
  - [ ] The docs and UI never describe a filtered or personal view as hiding data.
  - [ ] Source: the Coda and Airtable research notes in `research/coda-inventory-01-tables-formulas.md` and `research/airtable-inventory-01-views-automations-interfaces.md`, which say viewer-dependent filters are not row-level security.
- **PRM-031** If row-level rules are built, they are evaluated on the server and the client never receives hidden rows.
  - [ ] Rules are a boolean expression over the row's properties and the principal.
  - [ ] A rule failure hides the row from search, relations, rollups and exports.
  - [ ] Rollups over hidden rows are computed on the server using only visible rows, and say so.
- **PRM-032** Property-level hiding is not supported in the first release. `[unverified]` whether users need it.
- **PRM-033** Linked databases show only what the viewer may see in the source database.

## 11.4 Audit log

- **PRM-040** The audit log is append-only and records who, what, when and from where (surface, not IP by default).
  - [ ] Events: login, member add and remove, role change, share on and off, publish on and off, export, import, delete workspace, integration connect and disconnect.
  - [ ] Each event stores actor id, target id, before and after role where relevant, and a UTC timestamp.
  - [ ] Admins can filter by actor, event and date range.
- **PRM-041** The log is exportable as CSV and JSON and is retained for a fixed window that is shown in settings.
  - [ ] Retention window is a plan setting, default 90 days. `[unverified]` what competitors use.
- **PRM-042** Deleting a page does not delete the audit events about it.

## 11.5 Privacy defaults

- **PRM-050** Local-first data stays local unless the user turns on sync or sharing.
  - [x] Cloud sync is opt-in through providers in `packages/db/src/cloud-sync.ts`.
  - [~] The device-local table list (`DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts`) keeps device state out of backups. Add a test that lists each table and states why it is local.
- **PRM-051** AI provider secrets never enter a backup or a share.
  - [x] `holdsAiSecret` and `aiSettingsOverlay` in `backup.ts` exist for this.
  - [ ] Add a test that fails if any new column named like a key, token or secret is added without being listed.
- **PRM-052** Share envelopes carry no email addresses and no device ids.
  - [~] Check `shareEnvelopeSchema` fields and add a schema test that rejects extra keys.
- **PRM-053** Analytics about the user (stats, streaks) are never visible to a collaborator unless the user shares a stats card.
  - [ ] Stats pages show an explicit "only you" label.
- **PRM-054** Account deletion removes server-side data within 30 days and says what is not removed (backups, audit entries held for legal reasons). `[unverified]` legal requirements per country.

## 11.6 Device permissions (existing catalog)

- **PRM-060** Keep the catalog as the only source of permission copy.
  - [x] `PERMISSION_IDS`, statuses and decisions are defined once.
  - [x] Denial is a supported state with a documented fallback.
- **PRM-061** Add camera and microphone entries before any capture feature ships.
  - [ ] Catalog entries with a "what keeps working without it" line.
  - [ ] No prompt until the user taps the feature.
- **PRM-062** Add clipboard and file access entries only where a platform needs a runtime grant. `[unverified]` per platform.

## 11.7 Threat notes for sharing

- **PRM-070** Share import is hostile input. Treat every envelope as untrusted.
  - [x] `bounded-body.ts` caps remote bodies and `host-policy.ts` limits hosts.
  - [~] Redirects are returned as 3xx by the pinned fetch (PR #209). Spec entry: the importer must never follow a redirect without re-checking the host policy.
- **PRM-071** Imported content never runs scripts.
  - [x] `html-scan.ts` exists in core. Spec entry: document which tags it removes and add a table test.
- **PRM-072** A link preview must not fetch from the user's device with credentials.
- **PRM-073** Rate-limit invites and share-link creation per user. `[unverified]` limits.

## 11.8 Enforcement rules (acceptance criteria)

Research input: `../research/gap1-permissions-roles-audit-logs.md` (docs only, nothing tested, row-level security not found in the pages fetched). These are tests for our design, not claims about any vendor.

- **PRM-080** Deny by default. A principal with no grant gets no access, and a missing rule never means allow.
  - [ ] A table test enumerates every route and operation with an anonymous principal and expects deny.
- **PRM-081** Every check runs on the server. The client may hide controls but never decides access.
  - [ ] A test calls each mutating endpoint with a viewer token and expects a 403 and no change.
- **PRM-082** Grant precedence is written as one rule and tested: narrower scope wins over broader (PRM-004), and an explicit deny at a narrower scope beats an allow at a broader one. `[unverified]` whether we want explicit deny at all.
- **PRM-083** Locks are not security. A locked page or database blocks accidental edits by editors and says so. It never claims to hide or protect content from a role that can still read it.
- **PRM-084** Inheritance limits: a child can narrow access from its parent only within what PRM-004 allows. The share dialog shows the source of each effective permission ("from workspace", "from parent page", "set on this page").
- **PRM-085** Audit entries (PRM-040) record the permission decision source for denied attempts on sensitive actions (export, publish, member change), not for every read.
- **PRM-086** Roles change takes effect on existing sessions within a bounded time (for example one minute). `[unverified]` target.
