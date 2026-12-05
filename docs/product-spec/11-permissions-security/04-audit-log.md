# 11.4 Audit log

**Status:** reachable - `apps/web/app/settings/security/page.tsx` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

The audit log answers who changed what, when and from which surface. It is append-only, readable only by principals with `audit.read`, and separate from the content history in 12. Paths checked at branch head `472d86fa`. No audit table exists in `packages/db/src/schema.ts`.

### PRM-040 Append-only audit events

- **Parent / sub-features:** children PRM-040.1 (event list), PRM-040.2 (event fields), PRM-040.3 (write path)
- **What it does:** Every security-relevant change writes one event row that no later request can edit or delete. Events are written in the same transaction as the change they describe, so a change without an event cannot commit.
- **Rules and edge cases:**
  - 1. The recorded event types are: `member.added`, `member.removed`, `member.role_changed`, `member.self_demoted`, `invite.sent`, `invite.revoked`, `share_link.enabled`, `share_link.disabled`, `share_link.rotated`, `page.published`, `page.unpublished`, `grant.changed`, `token.created`, `token.revoked`, `export.started`, `export.completed`, `import.completed`, `workspace.deleted`, `integration.connected`, `integration.disconnected`, `audit.reads_enabled`.
  - 2. Each event stores `actor_principal_id`, `target_type`, `target_id`, `before_json`, `after_json`, `surface`, `created_at` in UTC and `workspace_id`.
  - 3. `surface` is one of `web`, `native`, `cli`, `mcp`, `worker`, `system`; it is a closed enum.
  - 4. IP address and user agent are not stored by default; when a workspace turns on `audit.client_meta`, both are stored hashed and the setting says so.
  - 5. The write helper takes the transaction handle, so a caller cannot write an event outside the change's transaction.
  - 6. A failed change writes nothing.
  - 7. An event row has no update or delete path in the repository layer; the schema has no `updated_at`.
- **Data:** `audit_events(id, workspace_id, type, actor_principal_id, target_type, target_id, before_json, after_json, surface, client_meta_json, created_at)`, migration `057`. Append-only trigger rejects UPDATE and DELETE.
- **API and events:** `GET /api/workspace/audit?type=&actor=&from=&to=`. The log itself emits no events, to avoid a feedback loop.
- **UI:** Settings, Security, Audit log table with columns time, actor, action, target. Row expansion shows the before and after diff as a two-column table.
- **Repo placement:** core `packages/core/src/permissions/audit.ts` (new), db repo `packages/db/src/repos/audit.ts` (new), handler `apps/web/src/server/handlers/workspace/audit/route.ts` (new), page `apps/web/app/settings/security/page.tsx` (new).
- **Dependencies:** PRM-003, PRM-039, PRM-041, migration `057`.
- **Acceptance:**
  - [ ] Every listed event type has a writer and a test.
  - [ ] Events commit with their change or not at all.
  - [ ] The trigger rejects UPDATE and DELETE.
  - [ ] Client metadata is off by default.
- **Test plan:** unit (event payload per type), handler (change plus event in one transaction), migration test (trigger refuses update and delete), UI (table and diff).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 2 (`[V]` audit CSV column list, admin-only access) as an idea for fields, with no vendor limit adopted.
- **Baseline:** `[~]` `workspace_audit_log` exists (migration 048); the read, filter and export rules are new here.
- **Arabic and RTL:** The table mirrors, timestamps render in the workspace timezone with locale digits, and the before and after columns swap sides in RTL without changing which is before.

### PRM-041 Audit export and retention

- **Parent / sub-features:** children PRM-041.1 (export formats), PRM-041.2 (retention window), PRM-041.3 (export limits)
- **What it does:** An admin can export the audit log as CSV or JSON over a date range, and the workspace states how long events are kept.
- **Rules and edge cases:**
  - 1. CSV and JSON carry the same fields; CSV uses ISO 8601 timestamps and a UTF-8 BOM for spreadsheet compatibility.
  - 2. Export requires `audit.read` and is itself an audited event (`audit.exported`).
  - 3. Retention is a workspace setting in days, default 90 (`proposal`), minimum 30, maximum 730.
  - 4. A retention job deletes whole days, never partial days, and writes one summary event per run with the deleted count.
  - 5. An export is capped at 100,000 rows per file (`proposal`); a larger range is refused with `range_too_large` and the current maximum.
  - 6. A JSON export includes a schema version field so a later reader can migrate it.
- **Data:** `workspaces.audit_retention_days int not null default 90`, migration `058`.
- **API and events:** `POST /api/workspace/audit/export` with `{ format, from, to }`, `GET /api/workspace/audit/export/:id`. Events `audit.exported`, `audit.retention_run`.
- **UI:** Audit log header actions `Export CSV` and `Export JSON`, with a retention line `Events are kept for 90 days` and an edit control for the owner.
- **Repo placement:** core `packages/core/src/permissions/audit-export.ts` (new), handler `apps/web/src/server/handlers/workspace/audit/export/route.ts` (new), worker job `apps/worker/src/audit-retention.ts` (new).
- **Dependencies:** PRM-040, PRM-035, 15.
- **Acceptance:**
  - [x] CSV and JSON carry identical fields.
  - [x] Export is audited.
  - [ ] Retention deletes whole days and records the count.
  - [x] Over-cap ranges are refused with the maximum.
  - [x] JSON carries a schema version.
- **Test plan:** unit (row mapping, cap), handler (export, over-cap), worker test (retention deletes whole days), UI (retention line).
- **Sources:** our design; retention numbers are our `proposal` values, no vendor retention is adopted.
- **Baseline:** `[~]` `workspace_audit_log` shipped in migration 048 with `workspace_settings`; there is no retention job and no retention setting yet.
- **Arabic and RTL:** Exported JSON keeps field names in English; CSV headers are English with a translated display name in the UI only, so a script that reads the export does not break per locale.

### PRM-042 Deleting a page keeps the audit trail

- **Parent / sub-features:** children PRM-042.1 (page delete), PRM-042.2 (workspace delete), PRM-042.3 (account delete)
- **What it does:** Deleting content never deletes the events about it. The event keeps the target id and a title snapshot, so a reader later can tell what the event referred to without the page existing.
- **Rules and edge cases:**
  - 1. A page delete writes `page.deleted` with `target_id` and `title_snapshot`.
  - 2. Purging a trashed page writes `page.purged` and keeps every earlier event.
  - 3. Deleting a workspace keeps its audit events until the retention window ends, then deletes them with the workspace.
  - 4. Deleting an account keeps the principal id in events and replaces the display name with `deleted account`.
  - 5. An event never stores page content, only ids and the title snapshot.
  - 6. A title snapshot is capped at 200 characters and stored as plain text.
- **Data:** `audit_events.target_title text`, migration `057`.
- **API and events:** covered by the delete routes in 12 and PRM-014.
- **UI:** Audit rows for deleted targets render the snapshot with a `deleted` chip and no link.
- **Repo placement:** core `packages/core/src/permissions/audit.ts`, handler `apps/web/src/server/handlers/pages/trash/route.ts` (new), component `apps/web/src/components/AuditRow.tsx` (new).
- **Dependencies:** PRM-040, PRM-026, 12.
- **Acceptance:**
  - [ ] Deletes keep prior events.
  - [ ] The title snapshot is stored and capped.
  - [ ] Account deletion anonymizes the display name only.
  - [ ] Events never store content.
- **Test plan:** unit (snapshot cap), handler (delete then read the log), UI (deleted chip), manual script (delete a page, inspect the event).
- **Sources:** our design.
- **Baseline:** `[~]` `workspace_audit_log` exists (migration 048); the read, filter and export rules are new here.
- **Arabic and RTL:** The title snapshot keeps its original script and is wrapped in a bidi isolate inside the Arabic row.

### PRM-043 Event immutability and hash chaining

- **Parent / sub-features:** children PRM-043.1 (chain field), PRM-043.2 (verify endpoint), PRM-043.3 (broken chain state)
- **What it does:** Each event stores a hash of the previous event in its workspace, so a deleted or edited row is detectable. The verify action reports the first break instead of pretending the log is intact.
- **Rules and edge cases:**
  - 1. `prev_hash` is the hex SHA-256 of the previous event's canonical JSON in the same workspace.
  - 2. The first event of a workspace uses 64 zeros.
  - 3. `POST /api/workspace/audit/verify` walks the chain and returns `{ ok, firstBreakId }`.
  - 4. A break is reported to the owner with the event id and the two hashes; the UI never auto-repairs.
  - 5. Verification is capped at the last 50,000 events per run (`proposal`) and says so.
  - 6. Hash chaining is tamper evidence, not tamper prevention, and the settings text says that in one line.
- **Data:** `audit_events.prev_hash text not null`, migration `057`.
- **API and events:** verify route above. Event `audit.chain_broken` when a break is found.
- **UI:** Audit log footer `Verify integrity` action and a result line `Last 12,480 events verified on 12 Nov`.
- **Repo placement:** core `packages/core/src/permissions/audit-chain.ts` (new), handler `apps/web/src/server/handlers/workspace/audit/verify/route.ts` (new).
- **Dependencies:** PRM-040, `packages/core/src/crypto-sync.ts` (`sha256Hex`, `canonicalJson`).
- **Acceptance:**
  - [ ] The chain covers every event in a workspace.
  - [ ] A break reports the first bad id.
  - [ ] The cap is stated in the result.
  - [ ] The UI never repairs automatically.
- **Test plan:** unit (chain over 100 events, break detection), handler (verify), UI (result line), manual script (edit a row in a test database, verify).
- **Sources:** our design; the hash and canonical JSON helpers already exist in `packages/core/src/crypto-sync.ts` and are reused, not reimplemented.
- **Baseline:** `[~]` `sha256Hex` and `canonicalJson` exist in `packages/core/src/crypto-sync.ts`; no audit chain exists.
- **Arabic and RTL:** Hash values render LTR in a monospace span with an ellipsis in the middle so both ends stay readable in RTL layout.

### PRM-044 Actor attribution across surfaces

- **Parent / sub-features:** children PRM-044.1 (human actor), PRM-044.2 (service actor), PRM-044.3 (system actor)
- **What it does:** Every event names an actor: a principal, a service token, or the system. An action taken by a token is attributed to the token and to the principal that created it.
- **Rules and edge cases:**
  - 1. A human action stores `actor_principal_id` and `surface`.
  - 2. A token action stores `actor_token_id` plus `on_behalf_of_principal_id`.
  - 3. A scheduled job stores `actor_type = 'system'` and the job name in `surface_detail`.
  - 4. An event with no actor fails schema validation and is rejected at write time.
  - 5. Impersonation by an admin for support is not supported in release 1; if it is added later, the event must name both principals.
  - 6. The audit table renders a token actor with the token label and the creator name.
- **Data:** `audit_events.actor_type text not null check (actor_type in ('principal','token','system'))`, `actor_token_id text`, `on_behalf_of_principal_id text`, migration `057`.
- **API and events:** part of the write helper in PRM-040.
- **UI:** Actor column renders `Dana (token: nightly export)` or `System (retention job)`.
- **Repo placement:** core `packages/core/src/permissions/audit.ts`, component `apps/web/src/components/AuditRow.tsx`.
- **Dependencies:** PRM-040, PRM-009, PRM-041.
- **Acceptance:**
  - [ ] Every event has an actor type.
  - [ ] Token events name the creator.
  - [ ] System events name the job.
  - [ ] A missing actor is rejected.
- **Test plan:** unit (actor shapes), handler (token action event), UI (actor rendering), manual script (CLI token makes a change).
- **Sources:** our design.
- **Baseline:** `[~]` `workspace_audit_log` exists (migration 048); the read, filter and export rules are new here.
- **Arabic and RTL:** Actor strings combine a translated role word with a name, so the Arabic template puts the name first and the role in parentheses.

### PRM-045 Filtering and searching the log

- **Parent / sub-features:** children PRM-045.1 (filters), PRM-045.2 (pagination), PRM-045.3 (saved filters)
- **What it does:** An admin can filter the log by actor, event type, target and date range, and page through results without changing the underlying order.
- **Rules and edge cases:**
  - 1. Filters combine with AND; the event type filter accepts several values.
  - 2. Results are ordered by `created_at` descending, then `id` descending for stability.
  - 3. Pagination uses a keyset cursor on `(created_at, id)`, never an offset, so new events do not shift pages.
  - 4. A date range longer than the retention window is clamped to it and the UI says so.
  - 5. A saved filter is a named query stored per principal; it stores no results.
  - 6. An empty result distinguishes `no events in this range` from `filters exclude everything`, using the count of unfiltered events in the range.
- **Data:** `audit_saved_filters(id, principal_id, name, filter_json)`, migration `059`.
- **API and events:** `GET /api/workspace/audit?cursor=`, `POST /api/workspace/audit/filters`.
- **UI:** Filter bar above the table with chips per active filter and a `Save filter` action.
- **Repo placement:** core `packages/core/src/permissions/audit-query.ts` (new), handler `apps/web/src/server/handlers/workspace/audit/route.ts`, component `apps/web/src/components/AuditFilters.tsx` (new).
- **Dependencies:** PRM-040, PRM-041.
- **Acceptance:**
  - [x] Keyset pagination is used.
  - [x] Range clamping is visible.
  - [ ] Saved filters store no results.
  - [x] Empty states are distinguished.
- **Test plan:** unit (cursor encoding), handler (paging with inserts between pages), UI (chips, save), manual script (page through 500 events while another session writes).
- **Sources:** our design.
- **Baseline:** `[~]` `workspace_audit_log` exists (migration 048); the read, filter and export rules are new here.
- **Arabic and RTL:** Filter chips mirror and the date range picker opens the calendar at the correct reading edge in RTL.

### PRM-046 Who may read the log

- **Parent / sub-features:** children PRM-046.1 (admin read), PRM-046.2 (member self view), PRM-046.3 (denied state)
- **What it does:** Admins read the whole log; a member reads only events where they are the actor or the target; everyone else is denied.
- **Rules and edge cases:**
  - 1. `audit.read` is required for the full log and is held by admin and owner.
  - 2. A member request returns rows where `actor_principal_id` or `target_id` refers to them, with the same shape as the admin view.
  - 3. A viewer with no matching rows gets an empty list, not a 403, so the page does not confirm that other events exist.
  - 4. A guest has no audit access at all and the settings entry is hidden.
  - 5. The self view hides `client_meta_json` even when the workspace records it.
  - 6. A denied request writes nothing to the log; only successful reads of the full log are recorded when read auditing is on.
- **Data:** none beyond PRM-040.
- **API and events:** `GET /api/workspace/audit` checks `audit.read`; `GET /api/me/audit` returns the self view.
- **UI:** Settings, Security is visible only with `audit.read`; the account menu shows `Your activity`.
- **Repo placement:** core `packages/core/src/permissions/audit.ts`, handler `apps/web/src/server/handlers/workspace/audit/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-003, PRM-040, PRM-039.
- **Acceptance:**
  - [x] The full log requires `audit.read`.
  - [x] The self view is filtered, not denied.
  - [ ] Guests see no audit entry point.
  - [ ] The self view hides client metadata.
- **Test plan:** unit (row filter for self view), handler (403 for editor, empty for viewer), UI (visibility), manual script (member opens the account menu).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 2 (`[V]` audit logs are admin-only) as an idea.
- **Baseline:** `[~]` `workspace_audit_log` exists (migration 048); the read, filter and export rules are new here.
- **Arabic and RTL:** `Your activity` is translated and the table in the account menu reuses the same row component, mirrored.

### PRM-047 Audit events for denied attempts

- **Parent / sub-features:** children PRM-047.1 (sensitive actions), PRM-047.2 (sampling), PRM-047.3 (no read noise)
- **What it does:** A denied attempt on a sensitive action is recorded with the permission decision that refused it, so an admin can see a pattern of probing without the log filling with every refused page read.
- **Rules and edge cases:**
  - 1. Sensitive actions are: export, publish, member change, token creation, workspace delete, grant change.
  - 2. The event stores the capability id, the resolved role and the source of the decision from PRM-005.
  - 3. Denied page reads are not recorded.
  - 4. Denied attempts are sampled to at most one event per actor per capability per minute.
  - 5. Five denials of the same capability by the same actor in ten minutes raises one `denials.repeated` event.
  - 6. The event never stores the request body.
- **Data:** `audit_events` rows with `type = 'denied'` and `capability_id`, migration `057`.
- **API and events:** written by the enforcement helper in PRM-080.
- **UI:** Audit filter preset `Denied attempts` and a banner on the security page when repeated denials exist in the last 24 hours.
- **Repo placement:** core `packages/core/src/permissions/audit.ts`, handler `apps/web/src/server/handlers/workspace/audit/route.ts`, component `apps/web/src/components/SecurityBanner.tsx` (new).
- **Dependencies:** PRM-040, PRM-080, PRM-085.
- **Acceptance:**
  - [ ] Only sensitive actions record denials.
  - [ ] The event names the capability and the decision source.
  - [ ] Sampling is enforced.
  - [ ] No request bodies are stored.
- **Test plan:** unit (sampling window), handler (denied export writes one event), UI (preset and banner), manual script (ten denied exports, one banner).
- **Sources:** our design.
- **Baseline:** `[~]` `workspace_audit_log` exists (migration 048); the read, filter and export rules are new here.
- **Arabic and RTL:** The banner text is translated and names the capability in an LTR key inside the Arabic sentence.
