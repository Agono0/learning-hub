# 04.43 Page and workspace audit log

A log of sensitive actions for admins: who shared, published, exported, deleted or changed roles. The activity feed (PGS-371) is for collaborators; this log is for accountability and is separate, with its own retention and access.

Research: `../research/notion-inventory-04-sharing.md` (audit log concept), `../research/anytype-inventory-03-collaboration-sharing.md` (member changes), `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (recovery needs a record). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No audit log exists. Several entries in this folder say an action is logged in the audit log; this file defines it.

### PGS-540 [ ] Event catalog

- **Parent / sub-features:** parent PGS-540. Children .1 kinds, .2 fields, .3 versions.
- **What it does:** A closed list of audit events with fields.
- **Rules and edge cases:**
  1. Kinds include share change, link access change, publish, unpublish, export, bulk action, delete, purge, restore, role change, member removal, ownership transfer, hold, backup and restore.
  2. Each event has actor, time, workspace, target kind, target id and a short payload of ids and counts.
  3. Payloads never hold page text or titles.
  4. The catalog is a constant with a version number.
  5. A new kind needs an entry and a test.
  6. Events are written in the same transaction as the action.
  7. A failed action writes no event.
  8. Times are stored in UTC.
- **Data:** `audit_events(id, workspace_id, kind, actor_id, target_kind, target_id, payload_json, at)`. New migration, number assigned at implementation.
- **API and events:** server side; emits none.
- **UI:** none.
- **Repo placement:** `packages/core/src/audit/catalog.ts` (new).
- **Dependencies:** PGS-540.
- **Acceptance:**
  - [ ] No text in payloads.
  - [ ] Same transaction as action.
  - [ ] Failed actions write nothing.
- **Test plan:** catalog and transaction tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our event list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Event labels are translated.

### PGS-541 [ ] Audit viewer

- **Parent / sub-features:** parent PGS-540. Children .1 list, .2 filter, .3 detail.
- **What it does:** Admins browse and filter the log.
- **Rules and edge cases:**
  1. The list shows time, actor, kind and target, newest first.
  2. Filters are kind, actor, date range and target.
  3. A detail panel shows the payload as labeled fields.
  4. Titles are looked up live for readable targets and shown as Unavailable otherwise.
  5. The list loads 50 per page with a cursor.
  6. Only admins can open the viewer.
  7. A viewer access is itself logged.
  8. The list is read only.
- **Data:** none new.
- **API and events:** `GET /api/audit?kind=&actor=&from=&to=`.
- **UI:** a log viewer.
- **Repo placement:** `apps/web/src/components/settings/AuditViewer.tsx` (new).
- **Dependencies:** PGS-540.
- **Acceptance:**
  - [ ] Viewer access is logged.
  - [ ] Titles looked up live.
  - [ ] Read only.
- **Test plan:** filter tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our event list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar.

### PGS-542 [ ] Retention and export of the log

- **Parent / sub-features:** parent PGS-540. Children .1 keep, .2 export, .3 delete.
- **What it does:** The log has a stated retention and can be exported.
- **Rules and edge cases:**
  1. Retention is 12 months by default, from 3 to 36 months.
  2. Older events are deleted by a daily job.
  3. Export is CSV or JSON for a date range, up to 100000 events per file.
  4. An export is itself logged.
  5. Events cannot be edited or deleted individually.
  6. A workspace deleted by its owner keeps its log for 30 days for the owner.
  7. A person's id is replaced by Someone on account deletion, keeping the event.
  8. Retention changes apply from the next daily job.
- **Data:** `workspaces.audit_retention_months`. New migration, number assigned at implementation.
- **API and events:** `GET /api/audit/export`.
- **UI:** export and retention settings.
- **Repo placement:** `packages/core/src/audit/retention.ts` (new).
- **Dependencies:** PGS-540.
- **Acceptance:**
  - [ ] No single event edits.
  - [ ] Export is logged.
  - [ ] Range is 3 to 36 months.
- **Test plan:** retention test with a fake clock.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our event list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV has a byte order mark.

### PGS-543 [ ] Alerts on sensitive events

- **Parent / sub-features:** parent PGS-540. Children .1 rules, .2 recipients, .3 quiet.
- **What it does:** Admins can be told about selected events.
- **Rules and edge cases:**
  1. Rules are on or off per kind, with defaults on for publish, export of a whole space and role change to admin.
  2. Recipients are admins who chose to receive them.
  3. An alert has the kind, actor name, target kind and count, and no titles.
  4. Alerts batch within 5 minutes.
  5. Alerts respect quiet hours except role change to admin.
  6. A person never gets an alert for their own action.
  7. Alerts link to the event in the viewer.
  8. Rules are logged when changed.
- **Data:** `audit_alert_rules(workspace_id, kind, enabled)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/audit/alerts`.
- **UI:** alert settings.
- **Repo placement:** `packages/core/src/audit/alerts.ts` (new).
- **Dependencies:** PGS-540, PGS-393.
- **Acceptance:**
  - [ ] No titles in alerts.
  - [ ] Own actions excluded.
  - [ ] 5 minute batching.
- **Test plan:** rule tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our event list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Alerts are translated.

### PGS-544 [ ] Audit and privacy

- **Parent / sub-features:** parent PGS-540. Children .1 minimum, .2 personal view, .3 admin limits.
- **What it does:** The log records the minimum and members can see their own entries.
- **Rules and edge cases:**
  1. Only listed kinds are recorded; reading a page is never recorded here.
  2. A member can see events where they are the actor in their own view.
  3. Admins cannot see private page titles through the log.
  4. Exports exclude payload fields marked private in the catalog.
  5. The log is not available to guests.
  6. A privacy notice in settings states what is recorded and for how long.
  7. The log is excluded from published pages and public APIs.
  8. A member data export includes their own events.
- **Data:** none.
- **API and events:** `GET /api/me/audit`.
- **UI:** a personal view.
- **Repo placement:** `apps/web/src/components/settings/MyAudit.tsx` (new).
- **Dependencies:** PGS-540.
- **Acceptance:**
  - [ ] Reads are not recorded.
  - [ ] Members see own events.
  - [ ] Notice is shown.
- **Test plan:** privacy tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our event list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notice is translated and reviewed.

### PGS-545 [ ] Audit integrity

- **Parent / sub-features:** parent PGS-540. Children .1 chain, .2 verify, .3 gaps.
- **What it does:** The log shows tampering or gaps.
- **Rules and edge cases:**
  1. Each event stores a hash of its content and the previous event hash in the workspace chain.
  2. A verify action recomputes the chain and reports the first break.
  3. A missing sequence number is reported as a gap.
  4. Verification runs weekly and on demand and notifies admins of a break.
  5. Hashes use SHA-256.
  6. The chain restarts after retention deletion with a marker event.
  7. Backups include the log and its hashes.
  8. A break never blocks use of the app.
- **Data:** `audit_events.seq`, `hash`, `prev_hash`.
- **API and events:** `POST /api/audit/verify`.
- **UI:** a verify button.
- **Repo placement:** `packages/core/src/audit/chain.ts` (new).
- **Dependencies:** PGS-540, PGS-541.
- **Acceptance:**
  - [ ] Break is reported at first position.
  - [ ] SHA-256 is used.
  - [ ] Use is not blocked.
- **Test plan:** tamper test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our event list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
