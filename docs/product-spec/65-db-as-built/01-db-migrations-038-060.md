# 65.1 Database migrations 038 to 060 (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from the 23 migration files under `packages/db/src/migrations/` read in full, the registry `packages/db/src/migrations/index.ts`, the runner `packages/db/src/migrations/runner.ts` and the `SKIP_TABLES` set in `packages/db/src/sync.ts`. The migration series in `26-local-sync-device-discovery/195-migrations-a.md` through `202-migrations-h.md` stops at 037, and `26-local-sync-device-discovery/120-db-migration-system.md` states "the registry ends at migration 037 today". On current main that sentence is stale: the registry continues to 060. These entries document 038 to 060 as they ship. Nothing here was executed; every rule was read in code.

Two facts apply to all 23 steps and are not repeated in every entry:

- Every step is additive and idempotent. Tables use `CREATE TABLE IF NOT EXISTS`, columns go through `ctx.addColumn` (which no-ops when the column or the table is missing), and indexes go through `ctx.createIndex` (`CREATE INDEX IF NOT EXISTS`, skipped when the table is missing). Fresh databases already have the shape from `schema.ts` through the runtime DDL, so these steps exist only to bring an older database up.
- The id in each file is the slot the integrator assigned at merge time, not a promise. Fifteen of the 23 headers carry a "numbering note" or a "provisional" line, and two of them name a different number in their first line than the id they export (045 and 046, below). The registry order in `index.ts` is the authority, and `assertMigrationOrder` fails a registry that is not strictly increasing.

### DBX-100 The chain as it stands: 038 to 060, and what is not in it

- **Parent / sub-features:** DBX. Children: DBX-101 to DBX-123.
- **What it does:** `packages/db/src/migrations/index.ts` imports 37 baseline migrations (001 to 037) and 23 later ones (038 to 060), then exports `MIGRATIONS` in that order. The runner records each applied id in `schema_migrations` and reports the highest applied version.
- **Rules and edge cases:**
  1. The chain is contiguous on main: ids 1 to 60, no gaps, no duplicate ids. `assertMigrationOrder` enforces strictly increasing order, and `packages/db/tests/migrations.test.ts` pins it.
  2. No migration after 037 creates a table that an older database would miss by another route: every table these steps create is also in `schema.ts`, which is what the runtime DDL reads. A table that exists only in a migration would break fresh installs.
  3. Device-local tables (in `SKIP_TABLES`) get their migrations like any other table. Being device-local only means the table is not exported or merged, never that the table is unversioned.
  4. Three headers describe a state that has since changed and should not be read as current: 045 opens with "046, saved ambient scenes" and 046 opens with "045, focus session records" (the slots swapped during merge order), and 049 says "database row persistence does not exist in the tree yet" while 047 in the same chain creates `db_rows`. The entries below record the shipped ids and shapes, not the header numbering.
- **Data:** `schema_migrations` (one row per applied id; local only, in `SKIP_TABLES`).
- **API and events:** No route applies the chain. `MIGRATIONS` is read by `packages/db/src/migrations/runner.ts`, which `getDb()` in `packages/db/src/index.ts` calls when the app opens the database, so a migration runs at open, never over HTTP.
- **UI:** N/A (storage layer, no screen reads `schema_migrations`).
- **Repo placement:** `packages/db/src/migrations/index.ts`, `packages/db/src/migrations/runner.ts`.
- **Dependencies:** DBX-101 to DBX-123.
- **Acceptance:**
  - [ ] `MIGRATIONS` ids are 1 to 60 in order with no gap.
  - [ ] Running the runner twice applies nothing the second time.
  - [ ] Every table created by a migration also appears in `schema.ts`.
- **Test plan:** `packages/db/tests/migrations.test.ts` (registry order, `assertMigrationOrder`), `packages/db/tests/sp-views-migration.test.ts` and `packages/db/tests/database-migration.test.ts` (per-step shapes).
- **Sources:** the 23 files below, `index.ts`, `runner.ts` (read); `sync.ts` `SKIP_TABLES` (read).
- **Baseline:** [x] shipped on main at `ada9df66`; the spec had no entry for any of the 23 before this file.
- **Arabic and RTL:** no direction-specific behavior; the only user-visible strings are column defaults, and none is rendered.

### DBX-101 038 `share-channel-invites.ts`: the host's hashed invite allowlist

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-102, the subscriber's copy of the token.
- **What it does:** Adds table `share_channel_invites` (`channel_id` TEXT NOT NULL, `token_hash` TEXT NOT NULL, `label` TEXT NOT NULL DEFAULT `''`, `created_at` TEXT NOT NULL, `revoked_at` TEXT), primary key `(channel_id, token_hash)`, index `share_channel_invites_channel_idx` on `channel_id`.
- **Rules and edge cases:**
  1. Only SHA-256 hashes of invite tokens are stored, so a database leak cannot be replayed as working invite links, and one invite can be revoked without rotating the creator's secret (header).
  2. Revocation is the `revoked_at` stamp on the row, not a delete, so an audit of issued invites survives.
  3. The table is not in `SKIP_TABLES`, so it merges between devices like the other channel tables.
- **Data:** `share_channel_invites`.
- **API and events:** No route names the table. `registerChannelInvite` and `revokeChannelInvite` in `packages/db/src/repos/share-channel-invites.ts` are called from `apps/web/src/server/handlers/share-channels/route.ts`; `hasActiveInvite` is read on the manifest path in `packages/db/src/share-channel-serve.ts`, served by `apps/web/src/server/handlers/share-channels/manifest-route.ts` and `apps/server/src/routes/share-channels.ts`.
- **UI:** `/api/share-channels` is called from `apps/web/app/shared/detail/page.tsx` through `apps/web/src/components/share/api.ts`; no screen is dedicated to invites.
- **Repo placement:** `packages/db/src/repos/share-channel-invites.ts` (DBR-153); consumed by `packages/db/src/share-channel-serve.ts` (DBR-154).
- **Dependencies:** DBX-100 (chain order); DBR-153 (the repo over this table).
- **Acceptance:**
  - [ ] A registered invite row holds only the hash; the plain token appears nowhere in it.
  - [ ] A revoked invite keeps its row with `revoked_at` set.
  - [ ] `hasActiveInvite` answers false for a revoked token and for an unknown one.
- **Test plan:** `packages/db/tests/share-channel-invites.test.ts` (register, revoke, `hasActiveInvite`); `apps/web/tests/share-channels-db-actions.test.ts`.
- **Sources:** `migrations/038-share-channel-invites.ts` (read); `repos/share-channel-invites.ts`, `share-channel-serve.ts` (read).
- **Cross-references:** the invite product rules live in folder 09 (shared channels); this entry covers storage only.
- **Baseline:** [x] shipped; `packages/db/tests/share-channel-invites.test.ts` covers register, revoke and `hasActiveInvite`.
- **Arabic and RTL:** None; tokens, hashes and labels are opaque strings that are never rendered as prose.

### DBX-102 039 `share-channel-subscription-invite-token.ts`: the subscriber's copy of the token

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-101.
- **What it does:** Adds column `share_channel_subscriptions.invite_token` TEXT, nullable.
- **Rules and edge cases:**
  1. Sync has to present the token the join link carried, including on a later background sync where no link is in hand, so the token lives with the subscription (header).
  2. This is the subscriber's copy. The host keeps only hashes (DBX-101).
  3. Additive and nullable: link channels keep NULL.
- **Data:** `share_channel_subscriptions`.
- **API and events:** `setSubscriptionInviteToken` and `getSubscriptionInviteToken` in `packages/db/src/repos/share-channels.ts` are the only readers and writers; `listSubscriptionSyncTargets` hands the token to `syncAllSubscriptions` in `packages/db/src/share-channel-sync.ts`, driven from `apps/web/src/server/handlers/share-channels/route.ts` and `apps/server/src/routes/share-channels.ts`.
- **UI:** No screen shows the token. The shared channel detail screen (`apps/web/app/shared/detail/page.tsx`) lists subscriptions, and the roster read never selects this column.
- **Repo placement:** `packages/db/src/repos/share-channels.ts` and `share-channel-host.ts` (existing).
- **Dependencies:** DBX-100; DBX-101 (the host's hashed copy of the same token).
- **Acceptance:**
  - [ ] A subscription created from an invite link still presents its token on a later sync with no link in hand.
  - [ ] A channel joined without a token keeps NULL and syncs as before.
  - [ ] A roster read returns the subscription without the token.
- **Test plan:** `apps/web/tests/share-channels-sync.test.ts`, `share-sync-pinned-fetch.test.ts`.
- **Sources:** `migrations/039-share-channel-subscription-invite-token.ts` (read); `repos/share-channels.ts` (read).
- **Baseline:** [x] shipped; covered indirectly by the share-channel suites.
- **Arabic and RTL:** None.

### DBX-103 040 `notes-import.ts`: three tables for import history

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-104 to DBX-123.
- **What it does:** Adds `import_jobs` (`source`, `status` DEFAULT `dry_run`, `fingerprint`, `file_name`, `report`, `mapping`, `payload`, `counts`, `requested_by` DEFAULT `local`, `created_at`, `confirmed_at`, `completed_at`, `rolled_back_at`, `failed_reason`), index `import_jobs_status_idx`; `import_mappings` (`name`, `source_kind`, `source_shape`, `mapping`, `created_at`, `updated_at`), unique index `import_mappings_name_idx`; `imported_objects` (`job_id`, `object_type`, `object_id`, `source_kind`, `source_key`, `imported_at`), indexes `imported_objects_job_idx` and `imported_objects_source_idx`.
- **Rules and edge cases:**
  1. The three tables are device-local (`SKIP_TABLES`): a job id or a source path from another device is meaningless on this one. Notes themselves still sync.
  2. Dropping the three tables loses import history only, never a note (header).
  3. `import_mappings.name` is unique, so a saved mapping is looked up by name rather than by id.
- **Data:** the three tables.
- **API and events:** `createImportJob`, `confirmImportJob` and `rollbackImportJob` in `packages/db/src/repos/notes-import.ts`, served by `apps/web/src/server/handlers/notes/import/route.ts` and `notes/import/[id]/confirm/route.ts`.
- **UI:** N/A (no page or component under `apps/web/app` or `apps/web/src/components` calls `/api/notes/import`; the import flow is HTTP only in this build).
- **Repo placement:** `packages/db/src/repos/notes-import.ts` (DBR-151); HTTP side in `50-handlers-as-built/04-notes-import-handlers.md`.
- **Dependencies:** DBX-100; DBR-151 (the repo over these three tables).
- **Acceptance:**
  - [ ] A dry run writes one `import_jobs` row and no note.
  - [ ] A confirm whose fingerprint differs from the dry run is refused.
  - [ ] Rollback removes only the rows listed in `imported_objects`.
- **Test plan:** `apps/web/tests/notes-transfer-api.test.ts`.
- **Sources:** `migrations/040-notes-import.ts` (read); `repos/notes-import.ts` (read).
- **Cross-references:** IPT-001 and IPT-004 in `15-plans-admin-export/06-import-and-migration.md`.
- **Baseline:** [x] shipped; exercised by `apps/web/tests/notes-transfer-api.test.ts`.
- **Arabic and RTL:** None in storage; imported titles keep whatever script the source file used.

### DBX-104 041 `designs.ts`: one row per design document

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-105.
- **What it does:** Adds `designs` (`id` INTEGER PK AUTOINCREMENT, `design_id` TEXT NOT NULL, `name`, `author` DEFAULT `''`, `license` DEFAULT `all-rights`, `doc` TEXT NOT NULL, `is_active` INTEGER DEFAULT 0, `archived_at`, `created_at`, `updated_at`), unique index `designs_design_id_idx`, index `designs_updated_idx`.
- **Rules and edge cases:**
  1. The unique index on `design_id` is what makes "one row per document id" hold under a double tap (header).
  2. The document is stored whole in `doc`; validation happens in the repo before the write, not in SQL.
  3. The table is not device-local, so designs merge; `sync.ts` keys a design row by `design:${design_id}`, a slug that never changes after creation.
- **Data:** `designs`.
- **API and events:** `apps/web/src/server/handlers/designs/route.ts` serves `listDesigns`, `createDesign` and `setActiveDesign` from `packages/db/src/repos/designs.ts`.
- **UI:** N/A (no page or component under `apps/web/app` or `apps/web/src/components` references `/api/designs`; verified by search).
- **Repo placement:** `packages/db/src/repos/designs.ts` (DBR-132).
- **Dependencies:** DBX-100; DBR-132; the `designs` natural key in `sync.ts`.
- **Acceptance:**
  - [ ] Two rows with one `design_id` cannot exist (unique index).
  - [ ] A row keeps the whole document in `doc`, with id and name lifted for listing.
- **Test plan:** `packages/db/tests/designs-repo.test.ts`.
- **Sources:** `migrations/041-designs.ts` (read); `repos/designs.ts` (read); `sync.ts` natural key for `designs` (read).
- **Cross-references:** folder 07 (design marketplace) for the product rules.
- **Baseline:** [x] shipped; `packages/db/tests/designs-repo.test.ts`.
- **Arabic and RTL:** None in storage; a design document carries its own typography and direction tokens.

### DBX-105 042 `plans-usage.ts`: five tables for entitlements and meters

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-106.
- **What it does:** Adds `workspace_entitlements` (unique index on `workspace_id`), `usage_meters` (unique index on `workspace_id`, `limit_key`, `window_start`, `member_id`), `usage_corrections` (index on `workspace_id`, `limit_key`), `limit_changes` (index on `limit_key`), `seat_count_snapshots` (index on `workspace_id`, `taken_at`).
- **Rules and edge cases:**
  1. `usage_corrections` is the only way a count changes after the fact (header). A meter value is otherwise monotonic within its window.
  2. All five are device-local: entitlement and meter state mirrored from another device would double-count usage and could resurrect an expired grant.
  3. `workspace_entitlements.workspace_id` defaults to `local`, the single-workspace id the repo uses before hosted tenancy exists.
- **Data:** the five tables.
- **API and events:** `apps/web/src/server/handlers/plans/current/route.ts`, `plans/limits/route.ts`, `plans/seats/route.ts`, `plans/trial/route.ts`, `plans/over-limit/route.ts` and `plans/downgrade-preview/route.ts` read and write these tables through `repos/plans-usage.ts`.
- **UI:** N/A (no page or component under `apps/web/app` or `apps/web/src/components` references `/api/plans/`; verified by search).
- **Repo placement:** `packages/db/src/repos/plans-usage.ts` (DBR-133).
- **Dependencies:** DBX-100; DBR-133; DBX-106 (the warnings fired from these meters).
- **Acceptance:**
  - [ ] A meter value changes only through a write that records its reason in `usage_corrections`.
  - [ ] A second `workspace_entitlements` row for one workspace fails on the unique index.
  - [ ] `workspace_id` defaults to `local` when the writer sends none.
- **Test plan:** `apps/web/tests/plan-lifecycle-api.test.ts` exercises the plan routes over these tables.
- **Sources:** `migrations/042-plans-usage.ts` (read); `repos/plans-usage.ts` (read).
- **Cross-references:** folder 15 (plans, admin, export); the code cites USE-001 and USE-005.
- **Baseline:** [x] shipped; exercised by `apps/web/tests/plan-lifecycle-api.test.ts` and the plans handlers.
- **Arabic and RTL:** None; limits and counters are numbers and keys.

### DBX-106 043 `plan-lifecycle.ts`: six tables for limits, warnings and notices

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-105.
- **What it does:** Adds `limit_versions` (index `limit_versions_key_from_idx`), `limit_warnings` (unique index on `workspace_id`, `limit_key`, `share`, `cycle`), `warning_dismissals` (unique index on `workspace_id`, `member_id`, `limit_key`, `share`, `cycle`), `notice_sends` (index on `change_key`, `workspace_id`), `notice_dismissals` (unique index on `workspace_id`, `admin_id`, `change_key`), `over_limit_events` (index on `workspace_id`, `at`).
- **Rules and edge cases:**
  1. The two unique indexes are what stop a repeated fire: a warning fires once per workspace, limit, share and cycle, and a dismissal is once per member per threshold per cycle.
  2. `over_limit_events` stores enter and clear events; the over-limit state itself is computed, not stored (header, DGL-001).
  3. All six are device-local: merging would double-notify or resurrect a fired warning.
  4. The header records that slot 043 was contested with the other agent's bundle at the time; the shipped id is 43.
- **Data:** the six tables.
- **API and events:** `apps/web/src/server/handlers/plans/limits/history/route.ts`, `plans/over-limit/route.ts`, `usage/warnings/route.ts` and `usage/warnings/dismiss/route.ts` serve `repos/plan-lifecycle.ts`.
- **UI:** N/A (no page or component references `/api/usage/`; verified by search).
- **Repo placement:** `packages/db/src/repos/plan-lifecycle.ts` (DBR-134).
- **Dependencies:** DBX-100; DBR-134; DBR-133 (the meter writers that fire a warning).
- **Acceptance:**
  - [ ] A second warning for the same workspace, limit, share and cycle is refused by the unique index.
  - [ ] A dismissal is one row per member per threshold per cycle.
  - [ ] Over-limit state is computed from the events, never stored.
- **Test plan:** `apps/web/tests/plan-lifecycle-api.test.ts`.
- **Sources:** `migrations/043-plan-lifecycle.ts` (read); `repos/plan-lifecycle.ts` (read).
- **Cross-references:** folder 15, limit changes and warnings.
- **Baseline:** [x] shipped; `apps/web/tests/plan-lifecycle-api.test.ts`.
- **Arabic and RTL:** None; keys, cycles and counters only.

### DBX-107 044 `pages-workspaces.ts`: the page tree, bodies, aliases and links

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-108 to DBX-123.
- **What it does:** Adds `page_workspaces`, `workspace_pages`, `workspace_page_bodies`, `workspace_page_aliases`, `workspace_page_links`; indexes `workspace_pages_tree_idx` (`workspace_id`, `parent_id`, `position`), unique `workspace_page_legacy_note_idx` on `workspace_page_aliases.legacy_note_id`, `workspace_page_links_target_idx` on `workspace_page_links.target_page_id`.
- **Rules and edge cases:**
  1. `workspace_pages` carries its own soft delete: `deleted_at` plus `deleted_root_id`, so a trashed subtree is recoverable as a unit.
  2. `workspace_page_bodies.page_id` is the primary key, so a page has exactly one JSON body row.
  3. `workspace_page_aliases` maps a workspace and alias to a page and optionally to the legacy note id, with a unique index on that legacy id so a note can be projected exactly once.
  4. `workspace_page_links` is keyed by `(source_block_id, occurrence)`, which is what lets a block hold the same link twice and still be addressable.
  5. All five tables are device-local (`SKIP_TABLES`), the local page projection is not enrolled in sync.
- **Data:** the five tables.
- **API and events:** `apps/web/src/server/handlers/pages/route.ts`, `pages/[id]/route.ts`, `pages/[id]/move/route.ts`, `pages/[id]/restore/route.ts` and `pages/daily/route.ts` serve these tables through `repos/pages.ts`, `workspaces.ts` and `page-links.ts`.
- **UI:** The page screen: `apps/web/app/p/page.tsx` renders `apps/web/src/components/pages/PageWorkspace.tsx`, whose client is `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `packages/db/src/repos/pages.ts`, `workspaces.ts`, `page-links.ts` (DBR-101, 102, 103).
- **Dependencies:** DBX-100; DBR-101, DBR-102 and DBR-103; DBX-110 and DBX-119 build on these tables.
- **Acceptance:**
  - [ ] A trashed subtree keeps `deleted_at` and `deleted_root_id` and restores as a unit.
  - [ ] One page has at most one body row (`page_id` is its primary key).
  - [ ] The unique index on `workspace_page_aliases.legacy_note_id` lets a note be projected once.
- **Test plan:** `packages/db/tests/pages-migration.test.ts`, `pages-repo.test.ts`, `pages-note-bridge.test.ts`.
- **Sources:** `migrations/044-pages-workspaces.ts` (read); `repos/pages.ts`, `workspaces.ts`, `page-links.ts` (read).
- **Cross-references:** folder 04 (pages and workspace); the product entries describe a synced page tree, which is not what ships.
- **Baseline:** [x] shipped; `packages/db/tests/pages-migration.test.ts`, `pages-repo.test.ts`.
- **Arabic and RTL:** None in storage. Titles and bodies are stored as given, so Arabic text keeps its script.

### DBX-108 045 `scenes.ts`: saved ambient scenes

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-109.
- **What it does:** Adds `scenes` (`id` TEXT PK, `name`, `document` TEXT NOT NULL, `built_in` INTEGER DEFAULT 0, `created_at`, `updated_at`, `deleted_at`), index `scenes_updated_idx`.
- **Rules and edge cases:**
  1. One row per saved scene holding the whole core `Scene` document as JSON, with id and name lifted for listing (header). The 64 KB cap is enforced by `validateScene` in the repo, not by SQL.
  2. Deletes are the `deleted_at` tombstone, which is what sync propagates.
  3. The header's first line says "046" and its numbering note says the spec assigns 046 to this table. The shipped id is 45 and the registry slot is 045.
- **Data:** `scenes` (not device-local, so scenes merge).
- **API and events:** `apps/web/src/server/handlers/scenes/route.ts` serves `listScenes` and `saveScene` from `packages/db/src/repos/scenes.ts`.
- **UI:** `apps/web/app/scene/page.tsx` with `apps/web/src/components/ambient/SceneSwitcher.tsx` and `MixerPanel.tsx`; `apps/web/app/settings/storage/page.tsx` also reads `/api/scenes`.
- **Repo placement:** `packages/db/src/repos/scenes.ts` (DBR-144); HTTP side in `50-handlers-as-built/03-scenes-handler.md`.
- **Dependencies:** DBX-100; DBR-144.
- **Acceptance:**
  - [ ] A scene over the 64 KB cap is refused before the insert.
  - [ ] A deleted scene keeps its row with `deleted_at` set and leaves the list.
- **Test plan:** No dedicated package test: `packages/db/tests` has no scenes file and `apps/web/tests` has none for `/api/scenes` (verified by search).
- **Sources:** `migrations/045-scenes.ts` (read); `repos/scenes.ts` (read).
- **Cross-references:** AMB-001.2 in `08-ambient-focus/01-ambient-focus-space.md`.
- **Baseline:** [x] shipped; covered through the scenes handler tests.
- **Arabic and RTL:** None; a scene document is opaque JSON and its name is free text.

### DBX-109 046 `focus-sessions.ts`: the privacy-safe session record

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-108.
- **What it does:** Adds `focus_session_records` (`id` TEXT PK, `started_at`, `ended_at`, `local_date`, `planned_minutes`, `focused_seconds`, `breaks` DEFAULT 0, `task_id`, `task_label`, `course_id`, `rating`, `room_id`, `note_id`, `corrected_at`, `deleted_at`, `created_at`), indexes on `local_date` and `task_id`.
- **Rules and edge cases:**
  1. There is no column for window titles, app names, paths or keystrokes, and there will not be one: the privacy rule is expressed as an absent column (header, AMB-900 rule 5).
  2. `local_date` freezes the session's local calendar date, so a time zone change never moves history (AMB-902 rule 6).
  3. Durations are stored in seconds; rounding is display-only (AMB-907 rule 5).
  4. `corrected_at` marks an edit made outside the 7-day window (AMB-900 rule 4).
  5. A deleted task clears the link and the session keeps its `task_label` copy (rule 7).
  6. The header opens with "045" while the shipped id is 46; 045 is scenes.
- **Data:** `focus_session_records` (not device-local; session records are shared data).
- **API and events:** `apps/web/src/server/handlers/sessions/route.ts` (`insertSessionRecord`, `listSessionRecords`), with `metrics/focus/route.ts` and `metrics/streak/route.ts` reading the list.
- **UI:** `apps/web/src/components/focus/FocusLifecycle.tsx` and `SessionHistory.tsx`, with `apps/web/src/components/metrics/FocusMetricsSection.tsx` over `/api/metrics/focus`.
- **Repo placement:** `packages/db/src/repos/sessions.ts` (DBR-141).
- **Dependencies:** DBX-100; DBR-141; DBX-115, DBX-116 and DBX-121 add columns to this table.
- **Acceptance:**
  - [ ] No column of this table can hold a window title, an app name or a path.
  - [ ] `local_date` stays the day the session started after a time zone change.
  - [ ] A deleted task leaves `task_id` pointing at nothing and `task_label` intact.
- **Test plan:** `apps/web/tests/study-session-api.test.ts`, `focus-session-store.test.ts`.
- **Sources:** `migrations/046-focus-sessions.ts` (read); `repos/sessions.ts` (read).
- **Cross-references:** `08-ambient-focus/08-session-records-and-stats.md`.
- **Baseline:** [x] shipped; covered through the sessions handler tests.
- **Arabic and RTL:** None in storage; `local_date` is an ISO date and labels are stored as given.

### DBX-110 047 `databases.ts`: five tables behind every database view

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-107 and DBX-112.
- **What it does:** Adds `databases` (`workspace_id` FK, `page_id` UNIQUE FK, `default_view_id`), `db_properties`, `db_rows` (`page_id` UNIQUE FK), `db_values` (PK `row_id`, `property_id`), `db_views`; indexes `db_properties_collection_idx`, `db_rows_collection_idx`, `db_views_collection_idx`, each on `(database_id, position)`.
- **Rules and edge cases:**
  1. A database is a page: `databases.page_id` and `db_rows.page_id` are both UNIQUE foreign keys into `workspace_pages`, so a row is addressable as a page and gets page features for free.
  2. `db_values` is keyed by `(row_id, property_id)`, so one row holds at most one value per property, and an absent row means empty.
  3. The header says only "slot 047 is provisional until the integrator fixes merge order".
  4. All five tables are device-local (`SKIP_TABLES`), so databases do not sync in this build.
- **Data:** the five tables.
- **API and events:** `apps/web/src/server/handlers/databases/route.ts` and `databases/[id]/route.ts` serve `repos/databases.ts`; the row, view, cell and query routes sit under `databases/[id]/`.
- **UI:** `apps/web/app/databases/page.tsx` renders `apps/web/src/components/databases/DatabaseWorkspace.tsx`, whose client is `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `packages/db/src/repos/databases.ts` (DBR-111).
- **Dependencies:** DBX-100; DBR-111; DBX-107 (the page tables it references).
- **Acceptance:**
  - [ ] A database row is also a page: deleting its page leaves `row_page_missing`, not an empty row.
  - [ ] One row holds at most one value per property (`db_values` primary key).
  - [ ] A database and its row cannot be read from another workspace.
- **Test plan:** `packages/db/tests/databases-repo.test.ts`, `database-migration.test.ts`.
- **Sources:** `migrations/047-databases.ts` (read); `repos/databases.ts`, `database-rows.ts`, `database-views.ts` (read).
- **Cross-references:** folder 03 (databases) for the product rules; `50-handlers-as-built/09-database-cells-handler.md` for the cell route.
- **Baseline:** [x] shipped; `packages/db/tests/databases-repo.test.ts`, `database-migration.test.ts`.
- **Arabic and RTL:** None; property names and cell values are stored as given.

### DBX-111 048 `workspace-admin.ts`: nine tables for tenancy and admin

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-112 to DBX-114.
- **What it does:** Adds `workspaces` (unique index `workspaces_slug_idx` on `slug`), `workspace_slug_redirects` (PK `old_slug`, index on `workspace_id`), `workspace_members` (unique index on `(workspace_id, email)`, index on `workspace_id`), `workspace_roles` (unique index on `(workspace_id, name)`), `workspace_invites` (unique index on `token_hash`, index on `(workspace_id, email)`), `workspace_settings` (PK `(workspace_id, key)`), `workspace_domains` (unique index on `(workspace_id, domain)`), `workspace_deletions` (index on `workspace_id`), `workspace_audit_log` (index on `(workspace_id, at)`).
- **Rules and edge cases:**
  1. Invite tokens are stored only as `token_hash` with a unique index, the same rule as channel invites (INV-001 rule 8).
  2. `workspace_members` is unique per workspace and email, which is what makes "one seat per person" enforceable in SQL rather than in a check.
  3. `workspaces_slug_idx` is unique, and the repo's availability check also reads `workspace_slug_redirects`, so a slug cannot be reissued while a redirect is live (WCR-002 rules 2 and 8).
  4. `workspace_audit_log` is append-only by convention: the repo writes it in the same transaction as the action it records (ADX-001 rule 10).
  5. All nine are device-local until hosted semantics exist (header and `SKIP_TABLES`).
- **Data:** the nine tables.
- **API and events:** `apps/web/src/server/handlers/admin/members/route.ts`, `admin/members/role/route.ts`, `admin/members/remove/route.ts`, `admin/roles/route.ts`, `admin/settings/route.ts`, `admin/ownership/transfer/route.ts` and the `admin/workspace/delete*` routes serve `repos/workspace-admin.ts`.
- **UI:** N/A (no page or component under `apps/web/app` or `apps/web/src/components` references `/api/admin/`; verified by search).
- **Repo placement:** `packages/db/src/repos/workspace-admin.ts` (DBR-152).
- **Dependencies:** DBX-100; DBR-152.
- **Acceptance:**
  - [ ] Two invites with one `token_hash` cannot exist (unique index).
  - [ ] Two members with one email in one workspace cannot exist (unique index).
  - [ ] A slug held by a live redirect cannot be issued again.
- **Test plan:** `packages/db/tests/workspace-admin-repo.test.ts`, `apps/web/tests/workspace-admin-api.test.ts`.
- **Sources:** `migrations/048-workspace-admin.ts` (read); `repos/workspace-admin.ts` (read).
- **Cross-references:** folder 15, workspace creation and defaults.
- **Baseline:** [x] shipped; `packages/db/tests/workspace-admin-repo.test.ts`.
- **Arabic and RTL:** None in storage; workspace and member names are free text and slugs are ASCII by rule.

### DBX-112 049 `forms.ts`: nine tables for forms and responses

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-113 and DBX-114.
- **What it does:** Adds `forms` (indexes on `database_id`, `workspace_id`, `public_id`), `form_fields` (index on `(form_id, position)`), `form_versions` (index on `(form_id, created_at)`), `form_submission_keys` (index on `(form_id, key_hash)`), `form_submission_tokens` (PK `token_hash`, index on `row_id`), `form_drafts` (index on `token_hash`), `form_abuse_events` (index on `(form_id, day)`), `form_uploads` (indexes on `form_id` and `hash`), `form_submissions` (indexes on `(form_id, created_at)` and `database_id`).
- **Rules and edge cases:**
  1. A form belongs to a database (`forms.database_id`) and a workspace, so responses can be mirrored into the database as rows; the side table `form_submissions` holds them until database row persistence is wired (header).
  2. Idempotency keys and submitter tokens are stored as hashes (`key_hash`, `token_hash`), never as the value the client holds.
  3. Abuse counters are per form per day (`form_abuse_events`), not per submitter.
  4. Every forms table is device-local (`SKIP_TABLES`): public links, tokens, drafts and abuse counters are secrets or per-device readings, and responses belong to the owner's server.
  5. The header's claim that "database row persistence does not exist in the tree yet" is stale: 047 creates `db_rows` and `db_values` in the same chain.
- **Data:** the nine tables named above. The owner tools of 050 and the upload blobs of 051 are separate steps (DBX-113, DBX-114).
- **API and events:** `apps/web/src/server/handlers/forms/route.ts`, `forms/[id]/route.ts`, `f/[publicId]/route.ts`, `f/[publicId]/submit/route.ts` and the sibling routes under `forms/[id]/` serve `repos/forms.ts`.
- **UI:** `apps/web/app/forms/page.tsx` renders `apps/web/src/components/forms/FormsWorkspace.tsx`; the public form is `apps/web/src/components/forms/PublishedForm.tsx` over `/api/f/`.
- **Repo placement:** `packages/db/src/repos/forms.ts` (DBR-131).
- **Dependencies:** DBX-100; DBR-131; DBX-113 and DBX-114 extend this batch.
- **Acceptance:**
  - [ ] An idempotency key is stored as a hash, never as the value the client sent.
  - [ ] A submitter token is stored as `token_hash`; the plain token is not kept.
  - [ ] One abuse counter row exists per form, kind and day.
- **Test plan:** `packages/db/tests/forms-repo.test.ts`, `apps/web/tests/forms-api.test.ts`, `forms-abuse-api.test.ts`.
- **Sources:** `migrations/049-forms.ts` (read); `repos/forms.ts` (read).
- **Cross-references:** `14-forms-sites-automations` (FFM and FRS rules); `50-handlers-as-built/08-form-fields-and-submission-handlers.md`.
- **Baseline:** [x] shipped; `packages/db/tests/forms-repo.test.ts`.
- **Arabic and RTL:** None in storage; form labels and answers are JSON strings and the direction is a UI concern.

### DBX-113 050 `forms-owner-tools.ts`: deletion requests and the forms audit log

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-112.
- **What it does:** Adds `form_deletion_requests` (`form_id`, `submission_id`, `status` DEFAULT `open`, `created_at`, `resolved_at`, `resolved_by`), index `form_deletion_requests_form_idx` on `(form_id, status)`; `form_audit_log` (`form_id`, `actor`, `action`, `detail`, `created_at`), index `form_audit_log_form_idx` on `(form_id, created_at)`.
- **Rules and edge cases:**
  1. A deletion request is a row with a status, not an immediate delete, so an owner can resolve it later and the trail survives.
  2. The audit log is per form and ordered by time; the repo writes an entry for each owner action.
  3. Device-local, like the rest of the forms batch.
- **Data:** the two tables.
- **API and events:** `apps/web/src/server/handlers/forms/[id]/deletion-requests/route.ts` and `forms/[id]/deletion-requests/[requestId]/route.ts` serve `requestDeletion` and `resolveDeletionRequest`; the audit rows are written by `logFormAction` from the same repo.
- **UI:** `apps/web/src/components/forms/FormSettingsPanel.tsx` and `FormResponses.tsx` call `/api/forms`, where the deletion request and the log are shown.
- **Repo placement:** `packages/db/src/repos/forms.ts` (`requestDeletion`, `resolveDeletionRequest`, `logFormAction`, `listFormLog`).
- **Dependencies:** DBX-100; DBX-112 (the forms tables it belongs to); DBR-131.
- **Acceptance:**
  - [ ] A deletion request writes a row with status `open` and deletes nothing.
  - [ ] Resolving sets `status`, `resolved_at` and `resolved_by` and keeps the row.
  - [ ] An owner action writes exactly one `form_audit_log` row.
- **Test plan:** `apps/web/tests/forms-owner-api.test.ts`.
- **Sources:** `migrations/050-forms-owner-tools.ts` (read); `repos/forms.ts` (read).
- **Baseline:** [x] shipped; forms suite.
- **Arabic and RTL:** None; statuses and actions are fixed identifiers.

### DBX-114 051 `forms-upload-blobs.ts`: uploaded bytes in the database

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-112.
- **What it does:** Adds `form_upload_blobs` (`hash` TEXT PK, `mime`, `bytes`, `data_base64`, `created_at`).
- **Rules and edge cases:**
  1. Blobs are content addressed by `hash` and stored base64 in the row, so the webview build needs no filesystem for form uploads (the same reason `images.data` exists in the baseline).
  2. `hash` as the primary key means a repeated upload of the same file stores one copy.
  3. Device-local, like the rest of the forms batch.
- **Data:** `form_upload_blobs`.
- **API and events:** `apps/web/src/server/handlers/f/[publicId]/upload/route.ts` stores a blob through `storeUpload` in `repos/forms.ts`.
- **UI:** `apps/web/src/components/forms/PublishedForm.tsx` is the only caller of the upload route.
- **Repo placement:** `packages/db/src/repos/forms.ts` (`storeUpload`, `getUploadBlob`, `purgeOrphanUploads`).
- **Dependencies:** DBX-100; DBX-112; DBR-131.
- **Acceptance:**
  - [ ] Uploading the same bytes twice stores one row (hash is the primary key).
  - [ ] The stored row holds base64 bytes, so no filesystem path is needed.
- **Test plan:** `apps/web/tests/forms-api.test.ts` covers the upload route.
- **Sources:** `migrations/051-forms-upload-blobs.ts` (read); `repos/forms.ts` `storeUpload` (read).
- **Baseline:** [x] shipped; forms suite.
- **Arabic and RTL:** None; blobs are opaque bytes.

### DBX-115 052 `session-notes.ts`: interruption facts and session notes

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-109 and DBX-116.
- **What it does:** Adds five columns on `focus_session_records` (`interruption_count`, `total_away_seconds`, `longest_away_seconds`, `restored` DEFAULT 0, `interruptions_untracked` DEFAULT 0) and table `focus_session_notes` (`id` TEXT PK, `session_id` nullable, `kind` DEFAULT `note`, `body`, `offset_seconds` DEFAULT 0, `in_break` DEFAULT 0, `subject_kind`, `subject_id`, `subject_label`, `created_at`, `edited_at`, `deleted_at`), indexes on `session_id` and `created_at`.
- **Rules and edge cases:**
  1. Old session rows read as "no interruptions recorded": every added column is nullable or defaulted.
  2. `session_id` is null for a note written in a session that was discarded; the note is kept unattached rather than deleted (AMB-2602).
  3. Deletes are tombstones, so the 10 second undo is a plain update.
  4. There is no column for analysis of the note text (AMB-2606).
- **Data:** `focus_session_records` (five columns), `focus_session_notes` (synced).
- **API and events:** `apps/web/src/server/handlers/session-notes/route.ts` (`createSessionNote`) and `sessions/route.ts` for the interruption columns.
- **UI:** `apps/web/src/components/focus/SessionNotes.tsx` over `/api/session-notes`, rendered inside `FocusLifecycle.tsx`.
- **Repo placement:** `packages/db/src/repos/session-notes.ts` (DBR-142).
- **Dependencies:** DBX-100; DBX-109 (the session table it extends); DBR-142.
- **Acceptance:**
  - [ ] A note from a discarded session is kept with a null `session_id`.
  - [ ] A deleted note keeps its row with `deleted_at` set, so undo is an update.
  - [ ] An older session row reads as no interruptions recorded.
- **Test plan:** `packages/db/tests/session-notes-repo.test.ts`, `apps/web/tests/session-notes-client.test.ts`.
- **Sources:** `migrations/052-session-notes.ts` (read); `repos/session-notes.ts` (read).
- **Cross-references:** `08-ambient-focus` files 26 and 29 (AMB-2600/2601, AMB-2905/2906).
- **Baseline:** [x] shipped; `packages/db/tests/session-notes-repo.test.ts`.
- **Arabic and RTL:** None; note bodies keep their script and the search match is core's.

### DBX-116 053 `session-history.ts`: the scene name and the ended-early flag

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-115.
- **What it does:** Adds `focus_session_records.scene_name` TEXT, `focus_session_records.ended_early` INTEGER NOT NULL DEFAULT 0, index `focus_session_records_scene_idx` on `scene_name`.
- **Rules and edge cases:**
  1. The scene is copied by name, so a later scene pack update never rewrites history (AMB-4000 rule 5).
  2. Scene version is deliberately not recorded: the session draft does not carry one (header).
  3. Both columns are nullable or defaulted, so old rows read as "no scene" and "not flagged".
- **Data:** `focus_session_records` (two columns, one index).
- **API and events:** `apps/web/src/server/handlers/sessions/route.ts` writes and reads both columns through `repos/sessions.ts`.
- **UI:** `apps/web/src/components/focus/SessionHistory.tsx` shows the scene name and the ended-early flag.
- **Repo placement:** `packages/db/src/repos/sessions.ts` (DBR-141).
- **Dependencies:** DBX-100; DBX-109; DBR-141.
- **Acceptance:**
  - [ ] A session row keeps the scene name it started with after a scene pack update.
  - [ ] An old row reads as no scene and not flagged.
- **Test plan:** `apps/web/tests/study-session-api.test.ts`.
- **Sources:** `migrations/053-session-history.ts` (read); `repos/sessions.ts` (read).
- **Baseline:** [x] shipped; sessions handler tests.
- **Arabic and RTL:** None; a scene name is free text.

### DBX-117 054 `habit-plans.ts`: plans and check-ins beside the legacy tables

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-121.
- **What it does:** Adds `habit_plans` (`habit_id` INTEGER PK REFERENCES `habits`(id), `schedule` DEFAULT `{"type":"daily"}`, `target`, `paused_from`, `paused_to`, `reminder_minutes`, `stack_after`, `week_start` DEFAULT 1, `late_night` DEFAULT 0, `created_on`, `updated_at`); `habit_entries` (`habit_id`, `local_date`, `state` DEFAULT `done`, `value` REAL, `source` DEFAULT `app`, `created_at`), unique index `habit_entries_day_idx` on `(habit_id, local_date)`.
- **Rules and edge cases:**
  1. `habits` and `habit_logs` are untouched. A habit without a `habit_plans` row reads as a daily habit with defaults (header).
  2. The unique index makes one check-in per habit per day a database fact, not a convention.
  3. `local_date` is a date string, never a UTC instant, so a check-in stays on the day the learner marked it.
  4. Legacy `habit_logs` rows are merged in on read, and a `habit_entries` row for the same day wins.
  5. Both tables are synced.
- **Data:** `habit_plans`, `habit_entries`.
- **API and events:** `apps/web/src/server/handlers/habits/[id]/plan/route.ts`, `habits/[id]/entries/route.ts` and `habits/practice-off/route.ts` serve `repos/habit-plans.ts`.
- **UI:** `apps/web/app/habits/page.tsx` with `apps/web/src/components/habits/HabitPlanEditor.tsx` and `HabitInsights.tsx`.
- **Repo placement:** `packages/db/src/repos/habit-plans.ts` (DBR-143); HTTP side in `50-handlers-as-built/07-habit-entries-and-plan-handlers.md`.
- **Dependencies:** DBX-100; DBR-143; DBX-121 links a session to one of these habits.
- **Acceptance:**
  - [ ] A second entry for one habit and one day replaces the first (unique index).
  - [ ] A habit with no plan row reads as daily with defaults.
  - [ ] `local_date` stays the day the learner marked, never a UTC instant.
- **Test plan:** `packages/db/tests/habit-plans-repo.test.ts`.
- **Sources:** `migrations/054-habit-plans.ts` (read); `repos/habit-plans.ts` (read).
- **Baseline:** [x] shipped; `packages/db/tests/habit-plans-repo.test.ts`.
- **Arabic and RTL:** None; dates are ISO strings and habit names are free text.

### DBX-118 055 `database-import-audit.ts`: import runs and export audit

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-122.
- **What it does:** Adds `database_import_runs` (`database_id`, `workspace_id`, `source`, `created_database` DEFAULT 0, `row_ids`, `property_ids`, `options`, `stamp` INTEGER, `created_at`, `rolled_back_at`), index `database_import_runs_db_idx`; `database_export_audit` (`database_id`, `workspace_id`, `format`, `row_count`, `created_at`), index `database_export_audit_db_idx`.
- **Rules and edge cases:**
  1. A run records exactly what one import created: row ids, property ids, the select options it added, whether it created the whole database, and the timestamp stamped on its rows. Rollback removes exactly those (DBS-314).
  2. The stamp is what lets rollback detect a row the user edited after the import and refuse to remove it.
  3. Both tables are device-local: a run id means nothing on another device, and an audit row describes an export that happened here.
- **Data:** the two tables.
- **API and events:** `apps/web/src/server/handlers/databases/[id]/import/route.ts`, `databases/[id]/import/rollback/route.ts` and `databases/[id]/export-audit/route.ts` serve the run and audit rows through `repos/database-import-runs.ts`.
- **UI:** `apps/web/src/components/databases/DatabaseTransferHistory.tsx` lists runs and audits over the database routes.
- **Repo placement:** `packages/db/src/repos/database-import-runs.ts` (DBR-120).
- **Dependencies:** DBX-100; DBR-119 and DBR-120.
- **Acceptance:**
  - [ ] A run records the row ids, property ids and select options its import created.
  - [ ] Rollback refuses a row the user edited after the import.
  - [ ] An export writes exactly one audit row.
- **Test plan:** `packages/db/tests/database-migration.test.ts`, `apps/web/tests/database-import-rollback-api.test.ts`.
- **Sources:** `migrations/055-database-import-audit.ts` (read); `repos/database-import-runs.ts` (read).
- **Cross-references:** `03-databases/22-import-source-details.md` (DBS-314, DBS-177).
- **Baseline:** [x] shipped; `packages/db/tests/database-migration.test.ts` and the import/export route tests.
- **Arabic and RTL:** None; formats, counts and ids only.

### DBX-119 056 `blocks.ts`: per-block rows and the lazy copy marker

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-107 and DBX-123.
- **What it does:** Adds `workspace_blocks` (`page_id` FK, `parent_id`, `type`, `props`, `text`, `position`, `created_at`, `updated_at`, `deleted_at`, PK `(page_id, id)`); column `workspace_page_bodies.blocks_migrated_at` INTEGER; indexes `workspace_blocks_page_parent_pos_idx` and `workspace_blocks_page_deleted_idx`.
- **Rules and edge cases:**
  1. The primary key is `(page_id, id)`, so a block id is unique per page, not globally, and a copied page can reuse block ids.
  2. `blocks_migrated_at` is the marker for the lazy copy of the JSON body: null means the page has not been copied into rows yet. The migration adds the column and never touches the JSON.
  3. The table is device-local (`SKIP_TABLES`) like the page tables it belongs to.
- **Data:** `workspace_blocks`, one column on `workspace_page_bodies`.
- **API and events:** No route imports `repos/blocks.ts` directly. It is reached through `repos/pages.ts`, which the `pages` routes serve.
- **UI:** Block rows are behind the page screen: `apps/web/app/p/page.tsx` through `apps/web/src/components/pages/PageWorkspace.tsx`.
- **Repo placement:** `packages/db/src/repos/blocks.ts` (DBR-107).
- **Dependencies:** DBX-100; DBX-107 (the page tables it belongs to); DBR-107.
- **Acceptance:**
  - [ ] A block id is unique per page, so two pages may hold the same id.
  - [ ] `blocks_migrated_at` null means the JSON body has not been copied into rows.
  - [ ] The migration never rewrites `workspace_page_bodies.blocks`.
- **Test plan:** `packages/db/tests/blocks-repo.test.ts`.
- **Sources:** `migrations/056-blocks.ts` (read); `repos/blocks.ts` (read).
- **Cross-references:** folder 02 (editor blocks).
- **Baseline:** [x] shipped; `packages/db/tests/blocks-repo.test.ts`.
- **Arabic and RTL:** None; block text is stored as given.

### DBX-120 057 `capture-triage.ts`: the only migration with a backfill

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-117.
- **What it does:** Adds five columns on `quick_captures`: `triage_state` INTEGER DEFAULT 0, `deferred_until`, `accepted_at`, `accepted_ref`, `discarded_at`. On the run that adds `triage_state`, rows with `processed = 1` become state 1 with a NULL `accepted_ref`.
- **Rules and edge cases:**
  1. `triage_state` is nullable with DEFAULT 0 on purpose: the generic sync merge binds NULL for a column an older device's row does not carry, and NOT NULL would fail that whole merge. NULL reads as 0, new.
  2. The backfill runs only when the column was just added (`addColumn` returns true), so a second run touches no row.
  3. Rows already processed become state 1 with no destination, because the destination was never recorded.
  4. The legacy `processed` column is kept and stays in step with the state, so the HUD capture API keeps its behavior.
  5. `quick_captures` is a synced table; this is the one migration in the range that writes user rows rather than only schema.
- **Data:** `quick_captures` (five columns).
- **API and events:** `apps/web/src/server/handlers/capture/items/route.ts` and the `accept`, `defer`, `discard` and `restore` routes serve `repos/capture-inbox.ts` over these columns.
- **UI:** `apps/web/app/inbox/page.tsx` is the triage screen over `/api/capture/items`.
- **Repo placement:** `packages/db/src/repos/capture-inbox.ts` (DBR-145).
- **Dependencies:** DBX-100; DBR-145.
- **Acceptance:**
  - [ ] The backfill runs only on the run that adds `triage_state`.
  - [ ] A row with `processed = 1` becomes state 1 with a null `accepted_ref`.
  - [ ] `triage_state` stays nullable so an older device's row still merges.
- **Test plan:** `packages/db/tests/capture-triage-migration.test.ts`, `apps/web/tests/capture-inbox-api.test.ts`.
- **Sources:** `migrations/057-capture-triage.ts` (read); `repos/capture-inbox.ts` (read).
- **Cross-references:** `17-capture/14-inbox-triage.md` (ITG-002, 004, 005).
- **Baseline:** [x] shipped; `packages/db/tests/capture-triage-migration.test.ts` pins the backfill.
- **Arabic and RTL:** None; capture text is stored as given.

### DBX-121 058 `habit-session-link.ts`: the habit a session started from

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-109 and DBX-117.
- **What it does:** Adds `focus_session_records.habit_id` INTEGER, index `focus_session_records_habit_idx`.
- **Rules and edge cases:**
  1. The link is by id, never by name, so renaming a habit keeps its past time (header).
  2. Nullable, so old rows read as "no habit".
- **Data:** `focus_session_records` (one column, one index).
- **API and events:** `apps/web/src/server/handlers/sessions/route.ts` writes `habit_id` through `repos/sessions.ts`; `apps/web/src/server/handlers/habits/session-time/route.ts` reads sessions by habit.
- **UI:** `apps/web/src/components/habits/HabitSceneLinkPanel.tsx` and `SessionHistory.tsx` show the linked habit.
- **Repo placement:** `packages/db/src/repos/sessions.ts` (DBR-141).
- **Dependencies:** DBX-100; DBX-109; DBR-141.
- **Acceptance:**
  - [ ] Renaming a habit keeps its past sessions' link (the link is by id).
  - [ ] An old session row reads as no habit.
- **Test plan:** No dedicated test: the column is exercised through `apps/web/tests/study-session-api.test.ts`.
- **Sources:** `migrations/058-habit-session-link.ts` (read); `repos/sessions.ts` (read).
- **Baseline:** [x] shipped; sessions handler tests.
- **Arabic and RTL:** None.

### DBX-122 059 `database-import-mappings.ts`: remembered import mappings

- **Parent / sub-features:** DBX. Parent DBX-100. Siblings DBX-118 and DBX-119.
- **What it does:** Adds `database_import_mappings` (`database_id`, `workspace_id`, `signature`, `columns`, `updated_at`, PK `(database_id, signature)`).
- **Rules and edge cases:**
  1. One row per database and source signature: the last column-to-property mapping used for an import with those column names (DBS-312).
  2. The mapping stores the property name and type at save time, so a later property change is detected instead of mis-filing data.
  3. Device-local, remembered per device like the runs it comes from.
- **Data:** `database_import_mappings`.
- **API and events:** `apps/web/src/server/handlers/databases/[id]/import/mappings/route.ts` saves, recalls and clears a mapping through `repos/database-import-mappings.ts`.
- **UI:** `apps/web/src/components/databases/DatabaseImportNew.tsx` shows the remembered mapping before an import.
- **Repo placement:** `packages/db/src/repos/database-import-mappings.ts` (DBR-121).
- **Dependencies:** DBX-100; DBR-121; DBX-118 (the runs a remembered mapping comes from).
- **Acceptance:**
  - [ ] One row exists per database and source signature.
  - [ ] The stored mapping keeps the property name and type as they were at save time.
- **Test plan:** `apps/web/tests/database-import-mappings-api.test.ts`.
- **Sources:** `migrations/059-database-import-mappings.ts` (read); `repos/database-import-mappings.ts` (read).
- **Baseline:** [x] shipped; covered through the import routes.
- **Arabic and RTL:** None; column names are matched as strings, so Arabic headers work the same way.

### DBX-123 060 `page-history.ts`: snapshots and restores

- **Parent / sub-features:** DBX. Parent DBX-100. Sibling DBX-119.
- **What it does:** Adds `page_snapshots` (`id` TEXT PK, `page_id` FK, `version`, `parent_version`, `kind`, `blocks_json`, `removed_ids_json` DEFAULT `[]`, `props_json`, `content_hash`, `checksum`, `bytes`, `author_id` DEFAULT `local`, `reason`, `schema_version` DEFAULT 1, `pinned` DEFAULT 0, `name`, `created_at`), unique index `page_snapshots_page_version_idx` on `(page_id, version)`, index `page_snapshots_page_created_idx`; `history_restores` (`page_id`, `from_version`, `to_version`, `scope_json`, `actor_id` DEFAULT `local`, `created_at`).
- **Rules and edge cases:**
  1. Versions are per page and unique: `(page_id, version)` is unique, so two snapshots can never claim one version.
  2. A snapshot stores the block JSON, the props JSON, the ids it removed and two digests (`content_hash`, `checksum`), which is what makes a diff and an integrity check possible without re-reading the live page.
  3. Both tables are device-local (`SKIP_TABLES`, and the outbound strip list in `cloud-sync.ts`): history is per device, like the page bodies it snapshots.
- **Data:** the two tables.
- **API and events:** `apps/web/src/server/handlers/pages/[id]/history/route.ts`, `pages/[id]/history/[id]/pin/route.ts` and `pages/[id]/history/diff/route.ts` serve `repos/page-history.ts`; `pages/[id]/history/[id]/restore/route.ts` records a restore.
- **UI:** `apps/web/src/lib/history-api.ts` is the client, rendered by `apps/web/src/components/history/VersionList.tsx` inside the page screen.
- **Repo placement:** `packages/db/src/repos/page-history.ts` (DBR-105).
- **Dependencies:** DBX-100; DBX-107; DBR-105.
- **Acceptance:**
  - [ ] Two snapshots of one page cannot claim one version (unique index).
  - [ ] A restore writes a `history_restores` row as well as the new body.
  - [ ] Neither table appears in the outbound cloud payload.
- **Test plan:** `packages/db/tests/page-history-migration.test.ts`, `page-history-repo.test.ts`.
- **Sources:** `migrations/060-page-history.ts` (read); `repos/page-history.ts` (read); `cloud-sync.ts` strip list (read).
- **Cross-references:** folder 12 (history and sync).
- **Baseline:** [x] shipped; `packages/db/tests/page-history-migration.test.ts`, `page-history-repo.test.ts`.
- **Arabic and RTL:** None; snapshots are opaque JSON.
