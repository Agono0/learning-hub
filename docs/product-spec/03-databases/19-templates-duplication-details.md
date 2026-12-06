# 03.19 Template and duplication details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (templates as a concept, verified), `../research/appflowy-inventory-02-databases-views.md` (view and database concepts).

These entries fill the DBS-075 to DBS-084 range (previously unassigned between DBS-074 and DBS-090) with the database template and duplication specification. Earlier entries (DBS-023, DBS-230, DBS-240, DBS-245) reference DBS-078 for placeholder and duplication carry-over rules; DBS-078 here owns both.

### DBS-075 Database template model

- **Parent / sub-features:** DBS-001 (databases). Children: DBS-076 to DBS-084.
- **What it does:** a database template is a named, reusable package: schema, views, automations, and optional starter rows.
- **Rules and edge cases:**
  1. A template stores: property definitions (full configs per 02 and 12 files), view configs (DBS-040 family), automation rules (DBS-240), form configs (DBS-208), and an optional starter row set (proposal).
  2. A template does not store: permissions, locks, guest grants, or row history (proposal; these belong to an instance, not a shape).
  3. Templates are workspace objects with id, name, description, icon and a preview (first view's config plus row count) (proposal).
  4. Template storage is a new table `database_templates` (new migration, number assigned at implementation).
  5. A template created from an existing database snapshots at creation time; later edits to the source do not change it (snapshot semantics, proposal; no live link, DBS-082).
- **Data:** `database_templates (id, workspaceId, name, description?, icon?, payload JSON, createdBy, createdAt)`.
- **API and events:** `db.templates.*` CRUD (proposal); events `template.created`, `template.applied`.
- **UI:** template gallery entry points (DBS-081).
- **Repo placement:** core `packages/core/src/databases/templates.ts` (new), db repo `packages/db/src/repos/templates.ts` (new), tests `packages/core/tests/templates.test.ts` (new).
- **Dependencies:** DBS-001, DBS-040, DBS-208, DBS-240.
- **Acceptance:**
  - [ ] Payload completeness test (schema, views, automations round-trip).
  - [ ] Exclusion test (no permissions or history in the payload).
- **Test plan:** unit.
- **Sources:** database templates exist per `notion-inventory-01-databases.md` (verified as a concept); payload design proposal.
- **Baseline:** [x] core built: `packages/core/src/databases/templates.ts` (payload types, `TEMPLATE_SCHEMA_VERSION` 2, `TEMPLATE_FORBIDDEN_KEYS`, `templatePayloadOf`, `validateTemplatePayload`, `templatePreview`, `nextTemplateVersion`), storage in `packages/db/src/migrations/721-database-templates.ts` and `packages/db/src/repos/database-templates.ts`, routes `apps/web/src/server/handlers/database-templates/`. Payload round-trip and exclusion tests in `packages/core/tests/database-templates.test.ts`.
- **Arabic and RTL:** names and descriptions `dir="auto"`.

### DBS-076 Row templates

- **Parent / sub-features:** DBS-075. Children: DBS-230 (row duplication cousin).
- **What it does:** a row template pre-fills property values and page-body content for new rows.
- **Rules and edge cases:**
  1. A row template stores: property value map plus page-body blocks (02 lane block payloads, proposal).
  2. Row templates live on the database (a list, ordered, with one markable as default, DBS-077).
  3. Applying a row template sets its values as the row's initial values; the user can edit before or after, values are not locked (proposal).
  4. Template body blocks get new ids on application (copy semantics per BLK-222, not move).
  5. Deleting a row template does not touch rows created from it (proposal).
- **Data:** `row_templates (id, databaseId, name, values JSON, body JSON, isDefault, position)` (new migration, number assigned at implementation).
- **API and events:** `db.rowTemplates.*` CRUD (proposal).
- **UI:** template picker on new-row, template management in database settings.
- **Repo placement:** as DBS-075; UI `apps/web/src/components/database/RowTemplatePicker.tsx` (new).
- **Dependencies:** BLK-222, DBS-075, DBS-077, DBS-230.
- **Acceptance:**
  - [ ] Apply-then-edit flow tested.
  - [ ] Body block id freshness tested (two applications share no ids).
- **Test plan:** unit; UI.
- **Sources:** row templates exist as a concept per `notion-inventory-01-databases.md` (verified); rules proposal.
- **Baseline:** [x] core: `applyRowTemplate` (fresh block ids, nested children included) and `applyRowTemplateToRow` (fill-empty, `replace` option), `row_templates` table and repo, routes under `apps/web/src/server/handlers/databases/[id]/row-templates/`, UI `apps/web/src/components/databases/RowTemplatePicker.tsx`. Apply-then-edit and block-id freshness tested.
- **Arabic and RTL:** template names `dir="auto"`; body blocks keep their direction rules.

### DBS-077 Default templates and picker behavior

- **Parent / sub-features:** DBS-076. Children: DBS-208 (forms), DBS-244 (automation create_row).
- **What it does:** which template a new row starts from, per entry point.
- **Rules and edge cases:**
  1. The database's default row template applies automatically to rows created from the grid "new row" action (proposal).
  2. With more than one template and no default, the new-row action shows the picker (proposal; with zero templates it creates a blank row).
  3. Rows created by forms use the form's configured template or blank (DBS-208 config); rows created by automations use the rule's value map or a named template (DBS-244 `create_row` with `templateId`, proposal).
  4. Rows created by import never use templates (DBS-170 family; imported values are the content, proposal).
  5. Changing the default template does not affect existing rows (proposal).
- **Data:** `isDefault` per DBS-076; form config field per DBS-208.
- **API and events:** none new.
- **UI:** picker on new-row when required.
- **Repo placement:** as DBS-076.
- **Dependencies:** DBS-076, DBS-170, DBS-208, DBS-244.
- **Acceptance:**
  - [ ] Per-entry-point template selection matrix tested (grid, form, automation, import).
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] `newRowTemplateChoice` resolves per entry point (grid, form, automation, import); `setDefaultRowTemplate` keeps one default in core and the partial unique index `row_templates_default_idx ... WHERE is_default = 1` enforces it in the database. Selection matrix tested.
- **Arabic and RTL:** picker localizes and mirrors.

### DBS-078 Template placeholders, interpolation and duplication carry-over

- **Parent / sub-features:** DBS-076. Children: DBS-245 (notify content uses the same interpolation), DBS-080.
- **What it does:** placeholders like `{property}` and `{today}` in template text resolve at application time; duplication carries templates and automations with the database.
- **Rules and edge cases:**
  1. Supported placeholders in template text and values: `{property}` (the row's property), `{today}`, `{now}`, `{me}` (applying user), `{parent.<property>}` when created from a relation context (proposal set).
  2. Interpolation runs once at application; the result is plain content (no live binding, proposal; DBS-075 snapshot semantics at row level).
  3. `{today}` and `{now}` resolve in the applying user's timezone (CAL-004 display rules do not apply; this is a value, not a display, proposal).
  4. Unknown placeholder names are left as typed, not an error (proposal; braces in normal text are common).
  5. A placeholder referencing a missing property keeps the placeholder text as typed and flags the applied content with a one-time notice naming the property (proposal; this is the rule DBS-245 rule 5 references for notify content).
  6. Duplication carry-over: duplicating a database copies its row templates and automation rules (DBS-240 rule 5 references this entry); automation rules copy disabled with a "review and enable" notice (proposal; copied rules running immediately would double-fire against copied rows).
- **Data:** none new.
- **API and events:** none new.
- **UI:** the one-time missing-property notice; the review-and-enable notice on duplicated databases.
- **Repo placement:** core `packages/core/src/databases/interpolation.ts` (new), tests `packages/core/tests/interpolation.test.ts` (new).
- **Dependencies:** CAL-004, DBS-076, DBS-080, DBS-240, DBS-245.
- **Acceptance:**
  - [ ] Each placeholder kind tested, including the missing-property flag.
  - [ ] Unknown-name passthrough tested.
  - [ ] Duplication copies rules disabled with the notice.
- **Test plan:** unit.
- **Sources:** proposal; this entry owns the rules referenced by DBS-240 and DBS-245.
- **Baseline:** [x] `packages/core/src/databases/interpolation.ts` (`interpolate`, `interpolateValues`, `missingPropertyNotice`; `{property}`, `{today}`, `{now}`, `{me}`, `{parent.<property>}`; unknown names pass through untouched and come back in `missing`). `duplicateDatabase` carries row templates and automations disabled with the notice. Tested.
- **Arabic and RTL:** `{me}` resolves to the display name; date placeholders format per the applying user's locale.

### DBS-079 Applying templates to existing databases and rows

- **Parent / sub-features:** DBS-075, DBS-076. Children: DBS-273 (migration notices).
- **What it does:** templates apply to existing structures, not only fresh ones, with merge rules.
- **Rules and edge cases:**
  1. Applying a database template to an existing database adds missing properties and views; it never deletes or retypes existing properties (proposal; additive only).
  2. A property whose name matches but whose type differs is skipped with a conflict notice listing each skip (proposal; no silent type change).
  3. Applying a row template to an existing row fills empty properties only; set properties keep their values with a per-property "replace" option in the apply dialog (proposal).
  4. Applying starter rows to a non-empty database asks first (count shown, proposal).
  5. Every application writes a history entry (DBS-072 family) so it is undoable as one step (proposal).
- **Data:** none new.
- **API and events:** `template.applied` with the add and skip lists.
- **UI:** apply dialog with conflict list and per-property replace options.
- **Repo placement:** as DBS-075.
- **Dependencies:** DBS-072, DBS-075, DBS-076, DBS-273.
- **Acceptance:**
  - [ ] Additive-only and conflict-notice tested.
  - [ ] One-undo application tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] `applyDatabaseTemplate` is additive only and reports `added`/`existing`/`conflicts` instead of retyping, and `applyRowTemplateToRow` fills empty values; one-undo application is not built, there is no undo stack in core and the caller owns it. Additive and conflict cases tested.
- **Arabic and RTL:** notices localize.

### DBS-080 Duplicating databases

- **Parent / sub-features:** DBS-075. Children: DBS-078 rule 6.
- **What it does:** duplicating a database within a workspace: what carries and what resets.
- **Rules and edge cases:**
  1. Carries: schema, views, row templates, automations (disabled, DBS-078 rule 6), forms (with new public URLs, proposal), and optionally rows (user choice: structure only or structure plus rows, proposal).
  2. Does not carry: permissions (the copy gets the duplicator's default sharing), locks, history, comments, and relation backlinks (a two-way relation copies as one-way with a notice, proposal; the paired property on the other database cannot point at two copies).
  3. Self-relations copy as self-relations in the new database (proposal).
  4. Rollups referencing the original database keep referencing the original (the copy's rollups re-point only for self-relations, proposal; cross-database rollup retargeting is manual).
  5. The copy is named "<name> (copy)" with an immediate rename prompt (proposal).
- **Data:** none new.
- **API and events:** `db.duplicate` (proposal); the relation-notice in the response.
- **UI:** duplicate dialog with the row choice; rename prompt; relation notice.
- **Repo placement:** core `packages/core/src/databases/duplicate.ts` (new), tests with a relation fixture (new).
- **Dependencies:** DBS-020, DBS-021, DBS-075, DBS-078, DBS-208, DBS-240.
- **Acceptance:**
  - [ ] Carry and reset lists each tested.
  - [ ] Two-way to one-way notice tested.
  - [ ] Self-relation and rollup rules tested.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [x] `duplicateDatabase` returns the carried list (schema, views, row templates, automations disabled, forms, rows when asked) and the reset list (permissions, locks, history, comments, backlinks), with notices for two-way relations that copy one-way and rollups that keep pointing at the original. Tested.
- **Arabic and RTL:** "(copy)" suffix localizes.

### DBS-081 Workspace template gallery

- **Parent / sub-features:** DBS-075. Children: none.
- **What it does:** browsing and creating from templates: workspace templates and a built-in starter set.
- **Rules and edge cases:**
  1. The gallery shows workspace templates first, then the built-in starter set (proposal; no external marketplace in v1, nothing-paid rule).
  2. Built-in starters ship with the app, localized (proposal; starter content is content, so it translates like UI).
  3. Preview shows the template's first view config applied to its starter rows, read-only (proposal).
  4. Creating from a template is the apply flow (DBS-079) onto a fresh database.
  5. Religious-content starters, if any ship, are hidden unless the workspace opted into religious features (LANES rule, pinned).
- **Data:** built-ins as package data (new, path `packages/core/src/templates/builtins/`, proposal).
- **API and events:** list from `db.templates.*`.
- **UI:** gallery dialog with previews.
- **Repo placement:** web `apps/web/src/components/database/TemplateGallery.tsx` (new), core builtins (new), tests (new).
- **Dependencies:** DBS-075, DBS-079, LANES opt-in rules.
- **Acceptance:**
  - [ ] Ordering, preview and create-from flows tested.
  - [ ] Opt-in gating tested for religious starters.
- **Test plan:** UI tests.
- **Sources:** proposal; no marketplace (nothing-paid rule, LANES).
- **Baseline:** [~] `galleryEntries` and `localizedTemplateName` exist in core and `GET /api/database-templates` lists stored templates; no gallery page and no built-in starter set are wired, so the religious-starter opt-in gate has nothing to gate yet.
- **Arabic and RTL:** the gallery mirrors; built-ins localize.

### DBS-082 Template versioning

- **Parent / sub-features:** DBS-075. Children: none.
- **What it does:** templates are snapshots; there is no live update propagation to instances.
- **Rules and edge cases:**
  1. Editing a template creates a new version of the template; instances never change (proposal; propagation would be silent remote edits to user data, rejected, decision recorded).
  2. Template payloads carry a schema version; old payloads migrate on load with the view-config migration machinery (DBS-278) applied to their views and the property migration matrix (DBS-273) to their schema (proposal).
  3. An instance can be diffed against its origin template manually ("compare with template" lists added, removed and changed properties) as a support tool (proposal, v2 acceptable to cut).
- **Data:** `version` on template payloads; template history records (proposal).
- **API and events:** none new.
- **UI:** compare view (v2).
- **Repo placement:** as DBS-075.
- **Dependencies:** DBS-075, DBS-273, DBS-278.
- **Acceptance:**
  - [ ] Snapshot isolation tested (template edit, instance unchanged).
  - [ ] Old-payload migration tested with a fixture.
- **Test plan:** unit.
- **Sources:** proposal; snapshot-over-propagation decision recorded.
- **Baseline:** [x] snapshots: `templatePayloadOf` deep-copies, `TEMPLATE_SCHEMA_VERSION` 2 with `migrateTemplatePayload` for older payloads. Snapshot isolation and old-payload migration tested with fixtures.
- **Arabic and RTL:** compare view localizes (when built).

### DBS-083 Template permissions and sharing

- **Parent / sub-features:** DBS-075. Children: DBS-252.
- **What it does:** who can create, edit and apply templates.
- **Rules and edge cases:**
  1. Any member can create a template from a database they can read and apply templates they can see (proposal).
  2. Editing or deleting a template requires being its creator or a workspace admin (proposal).
  3. A template created from a database captures only structure; applying it never grants access to the source database's rows (proposal; the preview uses starter rows only, DBS-075 rule 3, so no source data leaks through the gallery).
  4. Templates are workspace-scoped; cross-workspace sharing is export and import of the template payload (JSON file, proposal; the DBS-170 family format list gains "template JSON").
- **Data:** `createdBy` per DBS-075.
- **API and events:** template export/import endpoints (proposal).
- **UI:** template menu actions per permission.
- **Repo placement:** as DBS-075.
- **Dependencies:** DBS-075, DBS-170, DBS-252, PRM entries.
- **Acceptance:**
  - [ ] Edit permission rules tested.
  - [ ] No-source-data-leak test (preview contains starter rows only).
- **Test plan:** unit; API integration.
- **Sources:** proposal.
- **Baseline:** [x] `canEditTemplate` (creator, or owner/admin) gates the template PATCH and DELETE routes; `TEMPLATE_FORBIDDEN_KEYS` keeps permissions, history and other non-payload keys out of a template, and `templatePreview` returns counts and starter rows only. Tested.
- **Arabic and RTL:** none beyond gallery.

### DBS-084 Template usage audit

- **Parent / sub-features:** DBS-075. Children: DBS-257 (audit patterns).
- **What it does:** template application is visible after the fact.
- **Rules and edge cases:**
  1. `template.applied` events record the template, the applier, the target database and the add/skip lists (DBS-079).
  2. The database's activity view shows template applications alongside other history (DBS-072 family presentation).
  3. Template authors see an application count on the gallery card (proposal; no per-user detail, counts only).
- **Data:** events per DBS-075; counts derived.
- **API and events:** as above.
- **UI:** gallery count, activity entries.
- **Repo placement:** as DBS-075.
- **Dependencies:** DBS-072, DBS-075, DBS-079, DBS-257.
- **Acceptance:**
  - [ ] Event fields tested; count accuracy tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] `templateAppliedEvent` builds the audit event (template, database, actor, counts) and its fields are tested; nothing consumes it into a usage counter yet.
- **Arabic and RTL:** counts per LAN-006.
