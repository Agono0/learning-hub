# 22.5 Retention, backups and account deletion

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-101..508. Nothing in the repo implements a backup, a retention job or a deletion job today; the schema in `packages/db/src/schema.ts` was read for the table names used here, and every entry states plainly what is not built. No paid service is assumed: storage is the app's own database and object store.

### REL-601 A retention schedule per kind of data

- **Parent / sub-features:** area 22 retention. Children REL-604 (deletion), REL-605 (logs).
- **What it does:** Every kind of row has a stated retention period and a stated reason, and one job enforces it, so data is not kept forever by inattention.
- **Rules and edge cases:**
  - 1. The schedule is a table in code: kind, table, period, reason, and whether it is deleted or anonymised.
  - 2. The periods are: card answers 24 months, session records 24 months, telemetry events 90 days, support reports 24 months, access logs 12 months, incident records 24 months, and drafts 12 months after last edit (`proposal` for each).
  - 3. A row inside an open incident, a live grant or an open support case is exempt until that case closes, and the exemption is recorded on the row.
  - 4. Deletion runs in batches with a stated batch size so a large delete does not lock a table.
  - 5. Every run records the kind, the count and the time, and the record keeps no row content.
  - 6. Anonymising means the row stays for aggregate counts with the user link removed, and the schedule says which kinds are anonymised rather than deleted.
  - 7. A certificate record is kept while the course exists, because a learner may need to prove it, and the schedule says so.
  - 8. The schedule is checked by a test that every table with a user reference appears in it, so a new table cannot be added and forgotten.
- **Data:** `retention_runs` (`new`): kind, deleted_count, anonymised_count, ran_at, error.
- **API and events:** `GET /api/admin/retention/runs`. Events: `retention.ran` (`new`).
- **UI:** internal console list of runs.
- **Repo placement:** `packages/core/src/retention/schedule.ts` (`new`, the table as data), job in `apps/worker/src/retention.ts` (`new`).
- **Dependencies:** REL-101, REL-604, REL-605.
- **Acceptance:**
  - [ ] Every table with a user reference appears in the schedule, enforced by a test.
  - [ ] Deletion runs in batches and records counts.
  - [ ] An exempt row is skipped and says why.
  - [ ] A certificate is not deleted while its course exists.
- **Test plan:** a schema walk test that compares tables against the schedule; a batch test with a fake clock; an exemption test with an open case.
- **Sources:** our design; the table names are read from `packages/db/src/schema.ts`. The periods are proposals and are marked unverified against any legal requirement, which no one has reviewed.
- **Baseline:** `[x]` `RETENTION_SCHEDULE`, `planRetention` and `uncoveredTables` in `packages/core/src/data-lifecycle`: batches, exemptions, certificate rule. `[ ]` the worker job and `retention_runs` table are not built.
- **Arabic and RTL:** Internal only, English; no RTL work is claimed.

### REL-602 What a backup covers, and what it cannot

- **Parent / sub-features:** REL-601, REL-507. Children REL-603 (drill).
- **What it does:** The backup covers the database and the object store, and the page states what a restore would and would not bring back, so no one promises a user something the backup cannot do.
- **Rules and edge cases:**
  - 1. The backup is a daily full copy of the database plus the object store, kept for 14 days (`proposal`), and the schedule is stated.
  - 2. A backup covers rows and files, and does not cover in-flight work: a request that had not committed at the backup point is gone.
  - 3. A backup does not cover anything an outside service holds, because nothing in this app depends on one for user data.
  - 4. The backup is encrypted with a key that is not stored beside it, and the key's location is named in the runbook, not in this file.
  - 5. A backup is verified by a checksum at write time and the checksum is recorded, so a truncated file is caught before a restore is attempted.
  - 6. A failed backup alerts the same way as an S2 incident (REL-501) after two consecutive failures.
  - 7. The backup job never runs in the same process as the app's request path, so a crash cannot take both.
  - 8. The page states plainly that the recovery point is up to 24 hours old, because that is what a daily backup means.
- **Data:** `backup_runs` (`new`): started_at, finished_at, size_bytes, checksum, state, error.
- **API and events:** none public. Events: `backup.failed` (`new`).
- **UI:** internal console list.
- **Repo placement:** `apps/worker/src/backup.ts` (`new`); runbook under `docs/` (not in this spec's folders).
- **Dependencies:** REL-601, REL-501, REL-507.
- **Acceptance:**
  - [ ] The stated recovery point matches the actual daily schedule.
  - [ ] A checksum is recorded for every backup.
  - [ ] Two consecutive failures raise an S2.
  - [ ] The backup process is separate from the request path.
- **Test plan:** a job test with a fake store asserting the checksum and the size; a failure test that two misses raise the alert; a test that the schedule constant is the one the page reads.
- **Sources:** our design; no backup exists in the repo, so the periods and the recovery point are proposals marked unverified.
- **Baseline:** `[x]` `BACKUP_POLICY`, `validateBackupRun`, `backupAlert` in `packages/core/src/data-lifecycle`. `[ ]` no backup job exists.
- **Arabic and RTL:** Internal only, English.

### REL-603 A restore drill, and what it actually proves

- **Parent / sub-features:** REL-602. Children none.
- **What it does:** The team restores a backup into a scratch environment on a schedule and records what came back, because an untested backup is a guess.
- **Rules and edge cases:**
  - 1. A drill runs monthly (`proposal`) and is recorded with the date, the backup used and the outcome.
  - 2. The drill restores into a scratch database and checks a fixed list: row counts per table, a sample of object files readable, and one known record present with its fields.
  - 3. The drill records the time it took to restore, so a real incident has a measured figure instead of a hope.
  - 4. A failed drill is an S2 incident, because a broken backup is a live risk.
  - 5. The drill never runs against production data without the same access controls, and it uses a copy, not the live database.
  - 6. The result states what was not checked, so a partial drill is not reported as a full one.
  - 7. The last drill date and outcome are shown on the internal page next to the backup list.
  - 8. A drill that has not run for 45 days is flagged on the page, so a skipped month is visible.
- **Data:** `restore_drills` (`new`): ran_at, backup_run_id, duration_seconds, checks (jsonb), outcome.
- **API and events:** none public.
- **UI:** internal console.
- **Repo placement:** `apps/worker/src/restore-drill.ts` (`new`), run as a manual job.
- **Dependencies:** REL-602, REL-501, REL-202.
- **Acceptance:**
  - [ ] A drill records the date, the backup and the duration.
  - [ ] The result states what was not checked.
  - [ ] A failed drill raises an S2.
  - [ ] A drill older than 45 days is flagged.
- **Test plan:** a drill job test against a scratch database fixture; a test that the flag appears at 45 days with a fake clock; a test that the result carries the not-checked list.
- **Sources:** our design; no drill exists, so the monthly cadence is a proposal.
- **Baseline:** `[x]` `reportDrill` and `drillIsStale` in `packages/core/src/data-lifecycle`. `[ ]` no drill job exists.
- **Arabic and RTL:** Internal only, English.

### REL-604 Account deletion: what goes, what stays, and when

- **Parent / sub-features:** REL-601, SOC-606. Children REL-606 (export).
- **What it does:** A user can delete their account, and the app states exactly what is deleted at once, what is deleted within 30 days, and what is kept and why.
- **Rules and edge cases:**
  - 1. The deletion screen lists three groups: deleted immediately, deleted within 30 days, and kept with the reason.
  - 2. Deleted immediately: profile, cards, decks, notes, sessions, blocks, tasks, community items, badges and grants.
  - 3. Deleted within 30 days: backups that contain the rows, which age out on the schedule in REL-602.
  - 4. Kept: an anonymised record of a certificate issued and a count of completed sessions, because a course may need to show a completion, and neither carries the user's name.
  - 5. The user must confirm by typing their account email, and the confirm states that deletion cannot be undone.
  - 6. Deletion is refused while the user owns a course with other authors, and the screen says which courses and asks them to hand over ownership first.
  - 7. The deletion job runs within one hour of confirmation (`proposal`) and the user is told when it has run, in app and by email if they gave one.
  - 8. A deleted account's shared community items are withdrawn (SOC-701), and copies others made stay with them.
- **Data:** `deletion_requests` (`new`): user_id, requested_at, confirmed_at, completed_at, kept_kinds (jsonb).
- **API and events:** `POST /api/account/deletion`, `DELETE /api/account/deletion`. Events: `account.deletion_requested`, `account.deletion_completed` (`new`).
- **UI:** `apps/web/app/settings/account/delete/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/account/deletion.ts` (`new`), job in `apps/worker/src/account-deletion.ts` (`new`).
- **Dependencies:** SOC-606, REL-601, REL-602, SOC-701.
- **Acceptance:**
  - [ ] The screen lists the three groups with the kept reason.
  - [ ] Confirmation requires the account email.
  - [ ] Ownership of a shared course blocks deletion with the course named.
  - [ ] The kept records carry no name.
- **Test plan:** unit tests for the ownership refusal and the kept set; a job test that the listed tables are emptied and the kept rows survive without a name; a test that a shared item is withdrawn.
- **Sources:** our design; the kept set follows SOC-606 in this spec. The 30 day window is a proposal and is marked unverified against any legal requirement.
- **Baseline:** `[x]` `deletionScreen`, `checkDeletion`, `anonymiseKeptRecord` in `packages/core/src/data-lifecycle`. `[ ]` no deletion path, route or screen exists.
- **Arabic and RTL:** The deletion screen reads right to left and states each group in the user's language; the typed confirmation accepts the email in Latin characters left to right.

### REL-605 Log retention and who may read logs

- **Parent / sub-features:** REL-601, REL-101. Children none.
- **What it does:** Application logs are kept for a stated time, hold no user content, and are readable only by a stated group with every read recorded.
- **Rules and edge cases:**
  - 1. Logs are kept for 30 days (`proposal`) and the retention job in REL-601 enforces it.
  - 2. Log lines carry an event name, a request id, a duration and an outcome, and never a card body, a message body, an email address or a token.
  - 3. A log line that would carry user text is written with a length instead, and the sanitiser from `apps/web/src/lib/telemetry.ts` is the one used.
  - 4. Reading logs requires the internal console role, and each query is recorded with the actor, the time and the query text.
  - 5. A query that returns another user's rows is not offered in the console; a user-scoped lookup goes through the support grant path in REL-508.
  - 6. Logs are searchable by request id, so a user's report reference can be followed without searching by email.
  - 7. A log export for an incident is recorded like a read and is deleted when the incident record is closed.
  - 8. A log line is never used to reconstruct a user's study content, and no feature depends on that being possible.
- **Data:** `log_queries` (`new`): actor_id, query_text, ran_at, result_count.
- **API and events:** none public.
- **UI:** internal console.
- **Repo placement:** `packages/core/src/observability/log-policy.ts` (`new`), the sanitiser reused from `apps/web/src/lib/telemetry.ts`.
- **Dependencies:** REL-101, REL-508, REL-601.
- **Acceptance:**
  - [ ] Log retention is 30 days and enforced by the retention job.
  - [ ] No log line carries user text, checked by a test over fixture payloads.
  - [ ] Every console query is recorded.
  - [ ] There is no console path that returns another user's rows without a grant.
- **Test plan:** a fixture test that a payload with card text logs a length; a test that every console query writes a record; an access test that the unscoped lookup is refused.
- **Sources:** the sanitiser is read from `apps/web/src/lib/telemetry.ts`; the 30 day period is a proposal.
- **Baseline:** `[ ]` no log policy exists.
- **Arabic and RTL:** Internal only, English.

### REL-606 Export everything on request

- **Parent / sub-features:** REL-604. Children none.
- **What it does:** A user can ask for a copy of everything the app holds about them, and the copy states what it contains and what it leaves out.
- **Rules and edge cases:**
  - 1. The export contains profile, cards and decks, sessions, blocks, tasks, community items, badges, support reports and grants, in readable files plus one machine readable file.
  - 2. It states what it leaves out: internal notes about the account, other users' data, and anything already deleted under REL-601.
  - 3. The export runs as a job, is ready within 24 hours (`proposal`), and the user is told in app when it is.
  - 4. The file is available for 7 days and then deleted, and the screen says so before the request.
  - 5. A second request within 7 days reuses the ready file rather than building another.
  - 6. The export is delivered as a download by the user, never emailed as an attachment.
  - 7. Card text and answers are included, because they are the user's own content, and the screen says so plainly.
  - 8. A request is recorded with the counts of each kind included, and the user sees the same counts.
- **Data:** `export_requests` (`new`): user_id, requested_at, ready_at, expires_at, counts (jsonb).
- **API and events:** `POST /api/account/export`, `GET /api/account/export/:id`. Events: `account.export_ready` (`new`).
- **UI:** account settings export section.
- **Repo placement:** `packages/core/src/account/export.ts` (`new`), job in `apps/worker/src/account-export.ts` (`new`).
- **Dependencies:** REL-604, REL-601, PLN-173.
- **Acceptance:**
  - [ ] The export lists what it leaves out.
  - [ ] The file expires after 7 days and the screen says so first.
  - [ ] A repeat request within 7 days reuses the file.
  - [ ] The counts shown to the user equal the recorded counts.
- **Test plan:** unit tests for the included set and the reuse rule; a fake clock test for expiry; a test that the file is never emailed.
- **Sources:** our design; the per-surface exports in PLN-173 are reused rather than duplicated.
- **Baseline:** `[x]` `buildExportManifest` and `reusableExport` in `packages/core/src/data-lifecycle`. `[ ]` no export job, route or screen exists.
- **Arabic and RTL:** The export screen reads right to left; file names are ASCII; the machine readable file carries UTF-8 text.

### REL-607 Where the data lives, and what is not verified

- **Parent / sub-features:** REL-602, REL-601. Children none.
- **What it does:** The spec states where rows and files are stored and marks plainly that the hosting region and any residency requirement are not verified in the repo.
- **Rules and edge cases:**
  - 1. Rows live in the app's own database and files in the app's own object store, both addressed by the app's configuration; no user data is sent to a third party for storage.
  - 2. The region is whatever the deployment sets, and the app does not pin one today, which is stated rather than assumed.
  - 3. No feature requires a cross-region read, so a single region deployment is enough for the current design.
  - 4. A residency requirement is not established anywhere in the repo, and this entry marks it unknown rather than choosing a region.
  - 5. Telemetry is stored in the app's own database, matching `apps/worker/src/telemetry.ts`, and is not forwarded to a third party.
  - 6. Media is stored with the app's storage adapter (LMS-072), so its location follows the same configuration.
  - 7. A change of region would require a migration and a new backup, and this entry says so rather than treating a region as a setting.
  - 8. The entry is revisited when a deployment region is actually chosen, and until then nothing in the spec depends on one.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** configuration only; no new code.
- **Dependencies:** REL-602, REL-101, LMS-072.
- **Acceptance:**
  - [ ] The spec states that no region is pinned.
  - [ ] No feature depends on a specific region.
  - [ ] Telemetry is stored in the app's own database.
  - [ ] The unknown residency requirement is marked unknown.
- **Test plan:** a configuration test that no region constant is hard coded in the app; a review that no feature reads a region value.
- **Sources:** `apps/worker/src/telemetry.ts` was read in the repo; residency requirements are marked unverified.
- **Baseline:** `[~]` telemetry is stored in the app database; region and residency are `[ ]` and unverified.
- **Arabic and RTL:** No user surface.

### REL-608 Schema changes without downtime

- **Parent / sub-features:** REL-401, REL-601. Children none.
- **What it does:** A schema change ships in steps so the app keeps serving while the database changes, and a change that cannot be done in steps is named as such before it ships.
- **Rules and edge cases:**
  - 1. Every change follows expand then migrate then contract: add the new column or table, write both, read the new one, then remove the old.
  - 2. A migration is forward only, and a rollback is a new migration rather than a down script, because a down script is rarely run and rarely right.
  - 3. A migration that rewrites a large table is split into batches with a stated batch size, and it never runs inside a request.
  - 4. A column is only made non null after a backfill has run and been checked, and the check is a recorded count.
  - 5. The app reads the old and new shapes during the expand window, so a rollback of the app does not break on the new column.
  - 6. A migration is tested against a copy of production-shaped data before it runs, and the test records the time it took.
  - 7. A change that cannot be done in steps, such as a type change on a large table, is listed in the release notes with its expected downtime before it ships.
  - 8. The schema version the app expects is checked at boot, and a mismatch stops the app with a stated error rather than serving against a wrong shape.
- **Data:** `migration_runs` (`new`): name, started_at, finished_at, batch_count, rows_touched.
- **API and events:** none public.
- **UI:** internal console list of runs.
- **Repo placement:** `packages/db/src/migrations/` (existing folder, new files), policy in `packages/db/src/migration-policy.ts` (`new`).
- **Dependencies:** REL-401, REL-402, REL-602.
- **Acceptance:**
  - [ ] A migration is forward only and has no down script.
  - [ ] A large rewrite is batched and never runs inside a request.
  - [ ] A non null column is added only after a checked backfill.
  - [ ] A boot with a mismatched schema version stops with a stated error.
- **Test plan:** a migration test against a fixture database with production-shaped rows, asserting the batch count and the time; a boot test with a wrong version; a test that the app reads both shapes during the expand window.
- **Sources:** our design; the existing migrations folder was seen in the repo and the policy is new. The production-shaped copy is not available in the repo and is marked unverified.
- **Baseline:** `[~]` a migrations folder exists; the policy, the batching rule and the boot check are `[ ]`.
- **Arabic and RTL:** Internal only, English.
