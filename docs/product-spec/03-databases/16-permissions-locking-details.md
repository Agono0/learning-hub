# 03.16 Database permissions and locking details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (view sharing and personal view concepts, verified where cited), `../research/notion-inventory-01-databases.md` (database locking exists as a concept). Repo anchors: `packages/core/src/permissions/index.ts` (verified anchor; permission core) and `apps/web/app/boards` for board-level checks.

These entries expand DBS-071 (short entry: structure lock refuses property add, delete, rename and type change from every path; sub-features DBS-071.1 structure lock, DBS-071.2 full lock). Database-level permission roles themselves belong to the PRM lane; these entries define what the roles mean for database operations and how locks interact with every write path.

### DBS-250 Structure lock

- **Parent / sub-features:** DBS-071, DBS-071.1. Children: none.
- **What it does:** freezes the database schema (properties, views, sorts, filters saved to views) while rows stay editable.
- **Rules and edge cases:**
  1. Refused while structure-locked: property add, delete, rename, retype, option add/remove/rename on select properties, view create, delete, and changes to a saved view's config (pinned from DBS-071 acceptance plus the per-operation enumeration).
  2. Allowed while structure-locked: row create, edit, delete, reorder; cell edits; temporary (unsaved) filter and sort changes that exist only for the current viewer session (proposal).
  3. Every write path enforces the lock: UI, import (DBS-170), API, plugins, automations (DBS-244 actions that change schema fail with `schema_locked`), and AI suggestions (09 lane) (pinned from DBS-071 acceptance: "from every path").
  4. Locking and unlocking requires structure-admin permission (DBS-252); the action records who and when (DBS-259).
  5. A lock indicator shows on the database header; hovering lists what is frozen (proposal).
- **Data:** `structure_locked: bool`, `locked_by`, `locked_at` on the database record (new columns, new migration, number assigned at implementation).
- **API and events:** lock state in database reads; `database.locked` and `database.unlocked` events.
- **UI:** header indicator, disabled structure controls with a reason tooltip ("Locked by <name>").
- **Repo placement:** core checks in `packages/core/src/databases/locks.ts` (new) using `packages/core/src/permissions/index.ts` (verified anchor), enforcement middleware in `packages/db/src/repos` (verified dir), tests `packages/core/tests/database-locks.test.ts` (new).
- **Dependencies:** DBS-001, DBS-071, DBS-170, DBS-240, DBS-252, DBS-259.
- **Acceptance:**
  - [ ] Each refused operation tested through UI and API paths.
  - [ ] Temporary per-session filter/sort allowed and not persisted.
  - [ ] Lock audit record written.
- **Test plan:** unit; API integration.
- **Sources:** structure lock per `notion-inventory-01-databases.md` (verified as a concept); per-operation enumeration proposal.
- **Baseline:** [x] `packages/core/src/databases/structure-lock.ts` (`DatabaseLockLevel`, `checkStructureChange`, `assertStructureChange`) with `apps/web/src/components/databases/DatabaseLockControl.tsx` and route `[id]/lock`; covered by `packages/core/tests/database-structure-lock.test.ts`.
- **Arabic and RTL:** tooltips and indicator text localize.

### DBS-251 Full lock

- **Parent / sub-features:** DBS-071, DBS-071.2. Children: none.
- **What it does:** makes the whole database read-only: the finished-archive state.
- **Rules and edge cases:**
  1. Refused while fully locked: everything DBS-250 refuses plus all row writes (create, edit, delete, reorder) and comment creation is allowed (comments are discussion, not data, proposal; 09 lane coordinate).
  2. Reads, exports (DBS-176 rule 4 pattern: locking is about edits), copies and template creation stay available.
  3. Automations on a fully locked database pause automatically and resume on unlock (proposal; their runs would all fail otherwise).
  4. Full lock implies structure lock; unlocking full returns to structure-locked if that was set before (two independent flags, proposal).
  5. Row pages of a fully locked database open read-only (DBS-231 rule 6 pattern).
- **Data:** `full_locked: bool` alongside the structure flag.
- **API and events:** as DBS-250.
- **UI:** banner "This database is locked" with the unlock action for permitted users.
- **Repo placement:** as DBS-250.
- **Dependencies:** DBS-070, DBS-071, DBS-176, DBS-231, DBS-240, DBS-250.
- **Acceptance:**
  - [ ] Row write refusal tested through every path.
  - [ ] Automation pause and resume tested.
  - [ ] Flag independence tested (full off, structure stays on).
- **Test plan:** unit; integration.
- **Sources:** full lock per DBS-071.2 (short entry, authority LANES and parent); details proposal.
- **Baseline:** [x] the `full` level is in `DatabaseLockLevel` (`packages/core/src/databases/structure-lock.ts:17`) and refuses every row edit through `checkRowEdit`; covered by `packages/core/tests/database-structure-lock.test.ts` and `apps/web/tests/database-lock-api.test.ts`.
- **Arabic and RTL:** banner localizes and mirrors.

### DBS-252 Database permission roles

- **Parent / sub-features:** DBS-071. Children: PRM lane (role definitions live there; this entry pins the database-operation mapping only, coordinate).
- **What it does:** maps permission roles to database operations, so every write path checks one matrix.
- **Rules and edge cases:**
  1. Roles for a database: `structure_admin` (schema and locks), `editor` (rows), `commenter` (rows read plus comments), `viewer` (read). Mapping is data with a conformance test (proposal; the PRM lane owns where roles come from).
  2. Per-operation matrix: structure changes need `structure_admin`; row writes need `editor`; comments need `commenter`; reads need `viewer`. The matrix is the single check used by UI, API, import, automations and plugins (proposal; same pattern as BLK-113's per-path rule).
  3. A user's effective role is the highest granted by any path (workspace role, database grant, group grant); grants are additive, never subtractive (proposal, coordinate PRM).
  4. View-only users never see editing affordances: controls are hidden, not just disabled (proposal; disabled controls invite confusion, hidden ones do not).
  5. Permission checks happen server-side on every request; the UI matrix is a mirror for affordance hiding, never the enforcement (proposal, pinned as security rule).
- **Data:** grants storage per the PRM lane (`unknown`); the operation matrix in core as data.
- **API and events:** permission evaluation helpers in `packages/core/src/permissions/index.ts` (verified anchor).
- **UI:** hidden affordances per role; a "you have view access" notice where an editor would see controls.
- **Repo placement:** core matrix `packages/core/src/permissions/database-matrix.ts` (new), tests `packages/core/tests/database-matrix.test.ts` (new).
- **Dependencies:** DBS-071, DBS-250, DBS-251, PRM entries, `packages/core/src/permissions/index.ts`.
- **Acceptance:**
  - [ ] Matrix conformance test over all operations and roles.
  - [ ] Server-side enforcement test with a forged client request.
  - [ ] Hidden-not-disabled UI test per role.
- **Test plan:** unit; API integration; UI.
- **Sources:** role concepts per `airtable-inventory-01-views-automations-interfaces.md` (per-view collaboration typing, verified as a concept); matrix design proposal.
- **Baseline:** [~] every database route requires a principal and the family check is tested in `apps/web/tests/databases-family-principal.test.ts`; there is no per-database role model (reader, editor, owner), so access is all-or-nothing.
- **Arabic and RTL:** notices localize.

### DBS-253 Per-view collaboration settings

- **Parent / sub-features:** DBS-040 (views). Children: DBS-252.
- **What it does:** a view can be collaborative, locked, or personal, changing who sees and edits it.
- **Rules and edge cases:**
  1. Three view modes: collaborative (everyone with database access sees and permitted users edit), locked (visible to all, editable only by structure admins), personal (visible and editable only by its creator) (Airtable documents these three, verified as concepts; names proposal).
  2. A personal view never appears in other users' view lists, API responses, or exports (proposal; the Airtable research's sync-time filter analogy: not-shared means not delivered, not just hidden).
  3. Personal view count is capped at 20 per user per database (proposal; overflow refuses create with a reason).
  4. Converting a personal view to collaborative is allowed by its creator; converting collaborative to personal is refused (shared state cannot become private, proposal).
  5. A locked view's config changes require structure admin; viewers can still apply temporary session filters (DBS-250 rule 2 pattern).
- **Data:** `collaboration_mode` and `owner_id` on the view record (new columns, new migration, number assigned at implementation).
- **API and events:** mode in view reads; filtered from list responses per rule 2.
- **UI:** mode badge on the view tab; mode picker in view settings.
- **Repo placement:** core `packages/core/src/databases/views.ts` (new), tests `packages/core/tests/view-modes.test.ts` (new).
- **Dependencies:** DBS-040, DBS-250, DBS-252.
- **Acceptance:**
  - [ ] Personal-view exclusion from lists, API and export tested.
  - [ ] Conversion rules tested (allowed and refused directions).
  - [ ] Cap refusal tested.
- **Test plan:** unit; API integration.
- **Sources:** personal, locked and collaborative views per `airtable-inventory-01-views-automations-interfaces.md` (verified as concepts); caps and conversion rules proposal.
- **Baseline:** [ ] no per-view collaboration settings: a view's config carries no sharing or presence fields (`packages/core/src/databases/view-config.ts`).
- **Arabic and RTL:** badges and picker localize.

### DBS-254 Permissions across API, export, import and automations

- **Parent / sub-features:** DBS-252. Children: DBS-250, DBS-251.
- **What it does:** one enforcement story for every non-UI path.
- **Rules and edge cases:**
  1. API tokens act as their owning user: a viewer's token cannot write rows (proposal; per-token scope narrowing is v2, INT lane).
  2. Export requires viewer access to the database; exported content is exactly what that user could read, filtered the same way (personal views excluded per DBS-253, row visibility per PRM).
  3. Import into a database requires editor access plus structure admin when the import adds properties (DBS-170 family; the mapping step refuses otherwise with a reason).
  4. Automations run as their owner (DBS-240 rule 4): an automation whose owner lost editor access pauses with a "permission lost" status and notifies the owner (proposal).
  5. Plugins declare required capabilities; a plugin requesting write on a database where the installing user is a viewer refuses at install with a reason (proposal, 09/INT lane coordinate).
- **Data:** none new.
- **API and events:** `automation.paused` with reason `permission_lost` (DBS-246 event family).
- **UI:** paused-automation notice; install refusal dialog.
- **Repo placement:** enforcement in `packages/db/src/repos` middleware (verified dir) and core checks (DBS-252).
- **Dependencies:** DBS-170, DBS-176, DBS-240, DBS-246, DBS-252, PRM entries.
- **Acceptance:**
  - [ ] Token-as-user test (viewer token write refused).
  - [ ] Import structure refusal tested.
  - [ ] Permission-lost automation pause and notify tested.
- **Test plan:** API integration.
- **Sources:** proposal; grounded on the matrix (DBS-252) and export rules (DBS-176).
- **Baseline:** [~] the API, export and import paths all require a principal and export is audited (`[id]/export-audit/route.ts`); automations do not exist, so that part has nothing to permission.
- **Arabic and RTL:** notices localize.

### DBS-255 Guests on databases

- **Parent / sub-features:** DBS-252. Children: PRM lane (guest model lives there, coordinate), BLK-063 (page guests).
- **What it does:** guests get database access scoped to exactly the databases they were granted, nothing more.
- **Rules and edge cases:**
  1. A guest's grant names databases explicitly; workspace-level "all databases" access for guests does not exist (proposal; same scoping rule as BLK-063 for pages).
  2. Guests can be editor or viewer, never structure admin (proposal; schema changes are member operations).
  3. Guests never see the automation list or run history of a database (operational detail is member-facing, proposal).
  4. Guest access expires per the PRM lane's expiry rules (`unknown` until that lane lands); expired grants vanish from lists without an error state.
  5. A guest's person id works in people properties, filters (DBS-118) and mentions (BLK-205) while the grant is active.
- **Data:** grants per the PRM lane.
- **API and events:** as BLK-063 patterns.
- **UI:** grant dialog with database picker; guest badge.
- **Repo placement:** as BLK-063 for the dialog (new, 05 lane owns pages; coordinate), core checks per DBS-252.
- **Dependencies:** BLK-063, BLK-205, DBS-118, DBS-252, PRM entries.
- **Acceptance:**
  - [ ] Explicit-grant scoping tested (unganted database invisible).
  - [ ] Structure-admin refusal for guests tested.
  - [ ] People property and filter interplay tested.
- **Test plan:** API integration; UI.
- **Sources:** guest concepts per `airtable-inventory-01-views-automations-interfaces.md` (interface layer for teammates, verified as a concept); scoping rules proposal.
- **Baseline:** [ ] no guest access model for databases: nothing in `packages/core/src/databases` or the handlers names a guest or an anonymous reader, and a form is the only public surface.
- **Arabic and RTL:** badges and dialogs localize and mirror.

### DBS-256 Lock and permission error surfaces

- **Parent / sub-features:** DBS-250, DBS-251, DBS-252. Children: none.
- **What it does:** every refusal from a lock or permission check produces a specific, actionable error.
- **Rules and edge cases:**
  1. Error codes: `schema_locked`, `database_locked`, `insufficient_role (required, actual)`, `personal_view_only`, `guest_scope` (proposal set; the matrix of operation to error is data with a test).
  2. Errors carry the who-locked or who-to-ask information when available ("Locked by Sara, ask her or a structure admin"), localized (proposal).
  3. UI shows errors as inline toasts with the reason, never generic "forbidden" text (proposal).
  4. API errors use HTTP 403 with the code in the body; import surfaces them per DBS-177 (row-level failure records).
  5. Repeated identical errors within a session collapse into one toast with a count (proposal; bulk operations would otherwise flood).
- **Data:** none new.
- **API and events:** error codes in API responses.
- **UI:** toast system with collapse.
- **Repo placement:** core error codes in `packages/core/src/databases/errors.ts` (new), tests there.
- **Dependencies:** DBS-177, DBS-250, DBS-251, DBS-252.
- **Acceptance:**
  - [ ] Error-code matrix test.
  - [ ] Toast collapse tested.
  - [ ] API 403 body shape tested.
- **Test plan:** unit; API integration.
- **Sources:** proposal.
- **Baseline:** [x] lock and permission refusals are typed and messaged: `LockCode`, `lockMessage` and `assertRowEdit` in `packages/core/src/databases/structure-lock.ts`; covered by `packages/core/tests/database-structure-lock.test.ts`.
- **Arabic and RTL:** every message localizes; names render `dir="auto"`.

### DBS-257 Permission change audit

- **Baseline:** [ ] no permission change audit: nothing records a lock or access change beyond the export audit route in `apps/web/src/server/handlers/databases/[id]/export-audit/route.ts`.

### DBS-259 Database activity log

- **Parent / sub-features:** DBS-001. Children: DBS-257 (permission-specific audit), HIS lane (global history lives there, coordinate).
- **What it does:** a per-database record of structural and administrative actions: who, when, what.
- **Rules and edge cases:**
  1. Recorded events: lock and unlock (DBS-250, DBS-251), permission role changes (DBS-252, detail per DBS-257), property create/delete/type-change, view create/delete, automation enable/disable (DBS-240 family), bulk operations (DBS-225 family) (proposal set; each entry: actor, timestamp, action, target id, before/after summary).
  2. Cell edits are NOT in this log (proposal; per-cell history is HIS lane's page history, too high-volume for the admin log).
  3. Retention: 90 days of entries, then compaction to monthly summaries (proposal; count limit 10,000 entries per database, whichever hits first).
  4. The log is append-only: no entry is editable or deletable by any role, including owners (proposal; an admin log that can be edited is decoration). Database deletion deletes the log with it (DBS-267 rules).
  5. Export: the log exports as CSV with the same columns, from the database menu, permission-gated to structure-admins (DBS-252) (proposal).
- **Data:** new migration, number assigned at implementation: `database_activity` table (database id, actor id, action, target, summary json, created at) (new).
- **API and events:** `GET .../activity` paginated (proposal); new entries emit change events so an open log view updates live.
- **UI:** an Activity tab in database settings, newest first, filter by actor and action type.
- **Repo placement:** core repo `packages/db/src/repos/databaseActivity.ts` (new), web tab (new), tests (new).
- **Dependencies:** DBS-001, DBS-225, DBS-240, DBS-250, DBS-251, DBS-252, DBS-257, DBS-267.
- **Acceptance:**
  - [ ] Each recorded event family tested end to end.
  - [ ] Append-only test (no update or delete path exists in the repo layer).
  - [ ] Retention compaction test.
- **Test plan:** unit repo tests; UI tab tests.
- **Sources:** audit log concepts per `airtable-inventory-01-views-automations-interfaces.md` (ideas); rules proposal.
- **Baseline:** [ ] no database activity log: the only per-database history table is `database-import-runs` (`packages/db/src/repos/database-import-runs.ts`).
- **Arabic and RTL:** the tab localizes and mirrors; timestamps format per locale.

- **Parent / sub-features:** DBS-252, DBS-259 family. Children: HIS lane.
- **What it does:** role grants, revocations and lock changes are recorded.
- **Rules and edge cases:**
  1. Records: `{ actor, action ('grant' | 'revoke' | 'lock' | 'unlock' | 'mode_change'), targetUser?, role?, databaseId, at, details }` (proposal).
  2. The audit list is visible to structure admins of the database (proposal; it is not workspace-wide audit, which the HIS/admin lanes own).
  3. Retention follows the workspace history policy (DBS-072 family; 90-day live then compaction, aligned with DBS-247 rule 4).
  4. Revoking access takes effect immediately for reads too (cached reads expire on revocation, proposal; a revoked user never keeps reading through a stale cache).
- **Data:** `database_permission_audit` table (new migration, number assigned at implementation).
- **API and events:** `db.permissions.audit.list` (proposal).
- **UI:** audit tab in database settings.
- **Repo placement:** db repo `packages/db/src/repos/permissionAudit.ts` (new), UI `apps/web/src/components/database/PermissionAudit.tsx` (new), tests (new).
- **Dependencies:** DBS-072, DBS-247, DBS-252, HIS entries.
- **Acceptance:**
  - [ ] Each action type recorded and listed.
  - [ ] Immediate read revocation tested (no stale cache).
- **Test plan:** unit; API integration.
- **Sources:** proposal.
- **Baseline:** [ ] no database activity log: the only per-database history table is `database-import-runs` (`packages/db/src/repos/database-import-runs.ts`).
- **Arabic and RTL:** the audit view localizes and mirrors.

### DBS-258 Lock versus automation and import conflict cases

- **Parent / sub-features:** DBS-250, DBS-251. Children: DBS-240, DBS-170.
- **What it does:** the explicit behavior when scheduled or bulk work meets a locked database.
- **Rules and edge cases:**
  1. An automation action that needs a schema change (none in v1, DBS-244) would fail `schema_locked`; row actions on a structure-locked database run normally (proposal; structure lock does not stop automations).
  2. Row actions on a fully locked database fail `database_locked`; the run records the failure, and 3 consecutive lock failures pause the rule with a notice to the owner (proposal; avoids daily-cap burn on a locked archive).
  3. Import into a structure-locked database with new columns refuses at the mapping step with the lock reason and names who locked it (DBS-256 rule 2).
  4. Import of rows only (no schema change) into a structure-locked database proceeds; into a fully locked database refuses at start (proposal).
  5. Date-reached triggers (DBS-242) on a fully locked database keep firing and their runs fail per rule 2 until the rule pauses; the pause notice suggests disabling or unlocking (proposal).
- **Data:** none new.
- **API and events:** pause event with reason `database_locked`.
- **UI:** pause notice with the two suggested actions.
- **Repo placement:** as DBS-240 and DBS-250; tests in both suites.
- **Dependencies:** DBS-170, DBS-240, DBS-242, DBS-244, DBS-250, DBS-251, DBS-256.
- **Acceptance:**
  - [ ] Automation pause after 3 lock failures tested.
  - [ ] Import mapping-step refusal with lock reason tested.
  - [ ] Rows-only import into structure-locked proceeds, tested.
- **Test plan:** integration.
- **Sources:** proposal; grounded on the lock and automation entries.
- **Baseline:** [ ] no conflict cases to resolve: automations do not exist and the import path does not consult `structure-lock.ts`.
- **Arabic and RTL:** notices localize.
