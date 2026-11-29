# 11.26 Automations and scheduled jobs

An automation acts without a person watching. These entries set who it acts as, what it may reach, and how it stops.

### PRM-300 An automation acts as its owner

- **Parent / sub-features:** children PRM-301 (scope), PRM-303 (failure), PRM-306 (audit)
- **What it does:** A scheduled job runs with the permissions of the person who created it, and it cannot exceed them at run time.
- **Rules and edge cases:**
  - 1. The job stores its owner id and resolves permissions for that person on every run, not at creation.
  - 2. A role change for the owner takes effect on the next run, so a downgrade narrows the job automatically.
  - 3. A job whose owner leaves the workspace is disabled with reason `owner_removed`, and the workspace owners are told once.
  - 4. A job cannot be reassigned to another person; the new owner creates their own, since inheriting an automation hides what it does.
  - 5. A job never runs as a service principal with broader rights than its owner.
  - 6. A test asserts that a job created by an admin fails when the owner is downgraded to viewer.
- **Data:** `automations` (new): `id`, `workspace_id`, `owner_id`, `kind`, `schedule`, `config`, `state`, `created_at`.
- **API and events:** `POST /api/workspaces/:id/automations`; audit `automation.created`, `automation.disabled`.
- **UI:** The automation list with the owner column.
- **Repo placement:** `packages/core/src/automations/index.ts` (new), `apps/web/src/app/(admin)/automations/` (new).
- **Dependencies:** PRM-009, PRM-102, PRM-104.
- **Acceptance:**
  - [ ] Permissions resolve at run time.
  - [ ] Role changes apply on the next run.
  - [ ] Owner removal disables with a reason.
  - [ ] No reassignment exists.
  - [ ] No broader service principal.
  - [ ] The downgrade test exists.
- **Test plan:** the downgrade test in CI, manual script (create a job and downgrade its owner).
- **Sources:** our design.
- **Baseline:** `[ ]` no automations.
- **Arabic and RTL:** The owner column shows names as authored with an Arabic heading.

### PRM-301 What an automation may do

- **Parent / sub-features:** children PRM-301.1 (allowed), PRM-301.2 (forbidden), PRM-301.3 (caps)
- **What it does:** An automation may create, move and update items and post a comment, and may never share, invite, export, publish, delete in bulk or change a setting.
- **Rules and edge cases:**
  - 1. Allowed actions: create item, update item, move item, add a comment, and send a notification to the owner.
  - 2. Forbidden: any share, invite, export, publish, bulk delete, membership change, setting change, token creation and vault access.
  - 3. A run is capped at 200 item changes (`proposal`), and a run that would exceed the cap stops and reports.
  - 4. A job may not touch an item it did not create unless the owner has access to it at run time, which the resolver checks per item.
  - 5. A job cannot create another job, since a chain would be invisible to the owner.
  - 6. A test asserts that every forbidden action returns a denial for an automation principal.
- **Data:** `automation_runs` (new): `automation_id`, `started_at`, `finished_at`, `changed_count`, `outcome`.
- **API and events:** runs go through the normal handlers with the automation principal.
- **UI:** The action picker showing only the five allowed actions.
- **Repo placement:** `packages/core/src/automations/index.ts`, `packages/core/src/permissions/index.ts`.
- **Dependencies:** PRM-300, PRM-009, PRM-003.
- **Acceptance:**
  - [ ] Five allowed actions.
  - [ ] Eight forbidden actions.
  - [ ] The 200 change cap.
  - [ ] Per-item access is checked at run time.
  - [ ] No chained jobs.
  - [ ] The denial test exists.
- **Test plan:** the denial test in CI, manual script (build a job with a share step and expect a refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no automations.
- **Arabic and RTL:** The five actions are five Arabic verbs.

### PRM-302 The schedule

- **Parent / sub-features:** children PRM-302.1 (kinds), PRM-302.2 (timezone), PRM-302.3 (overlap)
- **What it does:** A job runs on a stated schedule in the workspace timezone, and a run that overruns does not start a second copy.
- **Rules and edge cases:**
  - 1. Schedules: hourly, daily at a chosen hour, weekly on a chosen day and hour, and a manual run.
  - 2. The timezone is the workspace timezone and is shown on the job, and a workspace timezone change applies to the next run.
  - 3. A job that is still running when the next fire time arrives is skipped, and the skip is recorded with a count.
  - 4. Three consecutive skips disable the job with reason `overrun` and notify the owner.
  - 5. A manual run of a running job is refused with the same reason.
  - 6. A test asserts that a job with a 2 hour run time on an hourly schedule skips instead of stacking.
- **Data:** `automations.schedule`, `automation_runs`.
- **API and events:** the scheduler.
- **UI:** The schedule row with the timezone shown.
- **Repo placement:** `packages/core/src/automations/schedule.ts` (new).
- **Dependencies:** PRM-300, PRM-188, PRM-220.
- **Acceptance:**
  - [ ] Four schedule kinds.
  - [ ] The timezone is the workspace's and shown.
  - [ ] Overlap is skipped and counted.
  - [ ] Three skips disable with a reason.
  - [ ] Manual runs respect the same rule.
  - [ ] The overlap test exists.
- **Test plan:** the overlap test in CI, manual script (run a slow job on an hourly schedule).
- **Sources:** our design.
- **Baseline:** `[ ]` no scheduler.
- **Arabic and RTL:** The timezone is shown as a name in Latin with an Arabic label.

### PRM-303 When a run fails

- **Parent / sub-features:** children PRM-303.1 (retry), PRM-303.2 (stop), PRM-303.3 (report)
- **What it does:** A failed run retries twice, then the job is disabled and the owner is told what failed in one line.
- **Rules and edge cases:**
  - 1. A failure retries after 1 minute and then after 10 minutes, and the third failure disables the job.
  - 2. The failure line names the action that failed and the item count reached, with no item titles.
  - 3. A failure caused by a permission denial does not retry, since the outcome will not change, and the job is disabled immediately with reason `denied`.
  - 4. A run that partially completed reports the count it reached and leaves the changes it made, since rolling back a person's content is worse than a partial run.
  - 5. The owner can re-enable a disabled job, which resets the failure count.
  - 6. A test asserts that a denied run disables without retries and a transient failure retries twice.
- **Data:** `automation_runs.outcome`.
- **API and events:** the runner; audit `automation.disabled` with reason.
- **UI:** The failure line and the re-enable action.
- **Repo placement:** `packages/core/src/automations/runner.ts` (new).
- **Dependencies:** PRM-301, PRM-189, PRM-167.
- **Acceptance:**
  - [ ] Two retries with stated delays.
  - [ ] The failure line names the action and the count.
  - [ ] Denials disable without retries.
  - [ ] Partial runs are kept and reported.
  - [ ] Re-enable resets the count.
  - [ ] Both behaviors are tested.
- **Test plan:** the two tests in CI, manual script (force a denial and a timeout).
- **Sources:** our design.
- **Baseline:** `[ ]` no runner.
- **Arabic and RTL:** The failure line is one Arabic sentence with the action name as a verb.

### PRM-304 Editing a running automation

- **Parent / sub-features:** children PRM-304.1 (allowed), PRM-304.2 (effect), PRM-304.3 (record)
- **What it does:** A job can be edited while enabled, and the edit applies to the next run without touching the run in flight.
- **Rules and edge cases:**
  - 1. Editable: name, schedule, config and enabled state.
  - 2. An edit during a run applies to the next run, and the running run finishes with the configuration it started with.
  - 3. The edit writes a version on the job, and each run records the version it used.
  - 4. A change to the action set of a job is an edit, not a new job, so the history stays in one place.
  - 5. Disabling during a run stops the run at the next item boundary rather than mid-item.
  - 6. A test asserts that a run started before an edit records the older version.
- **Data:** `automations.version`.
- **API and events:** `PATCH /api/automations/:id`; audit `automation.updated` with before and after.
- **UI:** The edit form with a note that changes apply next run.
- **Repo placement:** `packages/core/src/automations/index.ts`.
- **Dependencies:** PRM-300, PRM-302, PRM-043.
- **Acceptance:**
  - [ ] Four editable fields.
  - [ ] Edits apply to the next run.
  - [ ] Each run records its version.
  - [ ] Action changes stay in one job.
  - [ ] Disabling stops at an item boundary.
  - [ ] The version test exists.
- **Test plan:** the version test in CI, manual script (edit during a run).
- **Sources:** our design.
- **Baseline:** `[ ]` no edit path.
- **Arabic and RTL:** The note is one Arabic sentence.

### PRM-305 An automation and item locks

- **Parent / sub-features:** children PRM-305.1 (locked items), PRM-305.2 (report), PRM-305.3 (no bypass)
- **What it does:** A job cannot change a locked item, and the run reports locked items as skipped rather than failing the whole run.
- **Rules and edge cases:**
  - 1. A locked item is skipped and counted, and the run continues.
  - 2. The report names the locked count and no titles.
  - 3. A job whose target is entirely locked finishes with outcome `skipped_all` rather than `failed`.
  - 4. The lock is not bypassed for the automation principal, since the lock is the person's own signal (PRM-083).
  - 5. Unlocking an item does not retroactively apply a skipped change.
  - 6. A test asserts that a locked item's content is unchanged after a run that targeted it.
- **Data:** `automation_runs` skipped counts.
- **API and events:** the runner checks the lock.
- **UI:** The run report with the skipped count.
- **Repo placement:** `packages/core/src/automations/runner.ts`.
- **Dependencies:** PRM-301, PRM-083, PRM-231.
- **Acceptance:**
  - [ ] Locked items are skipped and counted.
  - [ ] No titles in the report.
  - [ ] An all-locked run is `skipped_all`.
  - [ ] The lock is never bypassed.
  - [ ] No retroactive application.
  - [ ] The unchanged test exists.
- **Test plan:** the unchanged test in CI, manual script (lock an item and run a job).
- **Sources:** our design.
- **Baseline:** `[ ]` no locks in the runner.
- **Arabic and RTL:** The report count uses the Arabic plural form.

### PRM-306 Audit attribution for automations

- **Parent / sub-features:** children PRM-306.1 (actor), PRM-306.2 (fields), PRM-306.3 (filter)
- **What it does:** An automated change names the automation as the actor and the owner as the responsible person, so the log answers both questions.
- **Rules and edge cases:**
  - 1. The actor field is the automation id with kind `automation`, and the responsible person field is the owner id.
  - 2. The event carries the run id, so every change from one run can be grouped.
  - 3. The audit filter accepts an automation id and a run id.
  - 4. Deleting an automation keeps its past events with the id and a gone note.
  - 5. A person viewing their own activity sees automated changes attributed to them with the automation name.
  - 6. A test asserts that a run's events all carry the same run id.
- **Data:** `audit_events.automation_id`, `run_id` (new columns), added by a new migration, number assigned at implementation.
- **API and events:** the audit writer; `GET /api/audit?automation=`.
- **UI:** The event detail shows the automation name and the run id.
- **Repo placement:** `packages/core/src/audit/write.ts`, `apps/web/src/app/(admin)/audit/`.
- **Dependencies:** PRM-300, PRM-044, PRM-042.
- **Acceptance:**
  - [ ] Actor and responsible person are both recorded.
  - [ ] The run id is present.
  - [ ] Both filters work.
  - [ ] Deleted automations keep their events.
  - [ ] Own activity shows the automation name.
  - [ ] The run id test exists.
- **Test plan:** the run id test in CI, manual script (filter the log by run).
- **Sources:** our design.
- **Baseline:** `[ ]` no automation attribution.
- **Arabic and RTL:** The gone note is one Arabic word after the name.

### PRM-307 Automations and notifications

- **Parent / sub-features:** children PRM-307.1 (who), PRM-307.2 (content), PRM-307.3 (rate)
- **What it does:** A job notifies only its owner, and a job that would notify anyone else is refused at save time.
- **Rules and edge cases:**
  - 1. The only notification a job can send is to its owner, and the recipient field is not editable.
  - 2. The notification names the job, the outcome and the change count, with no item titles.
  - 3. A job notifies on failure, on disable, and on a run that changed nothing for three consecutive runs, which is a sign the job is pointless.
  - 4. Notification rate is capped at one per job per hour, with the count rolled into the next one.
  - 5. A job cannot mention a person in a comment it posts; a mention resolves to plain text, per PRM-184.
  - 6. A test asserts that a job config with a recipient field is refused.
- **Data:** `notifications`.
- **API and events:** the runner sends.
- **UI:** The notification settings row for the job, read-only recipient.
- **Repo placement:** `packages/core/src/automations/runner.ts`, `packages/core/src/notifications/payload.ts`.
- **Dependencies:** PRM-301, PRM-184, PRM-180.
- **Acceptance:**
  - [ ] Owner only, not editable.
  - [ ] Three facts in the notification.
  - [ ] Three trigger conditions.
  - [ ] One per job per hour.
  - [ ] Mentions become plain text.
  - [ ] The recipient test exists.
- **Test plan:** the recipient test in CI, manual script (read a failure notification).
- **Sources:** our design.
- **Baseline:** `[ ]` no notifications.
- **Arabic and RTL:** The notification is one Arabic sentence with two numerals.

### PRM-308 Deleting an automation

- **Parent / sub-features:** children PRM-308.1 (effect), PRM-308.2 (history), PRM-308.3 (confirm)
- **What it does:** Deleting a job stops future runs and keeps its run history, and the confirmation names what it changed recently.
- **Rules and edge cases:**
  - 1. Deletion sets the state to `deleted` and stops the scheduler from firing it.
  - 2. The run history stays for the audit retention period, since it explains past changes.
  - 3. The confirmation names the change count from the last run and the total change count.
  - 4. Deletion does not revert any change the job made, and the dialog says so.
  - 5. Only the owner or a workspace admin can delete a job.
  - 6. A test asserts that a deleted job produces no run after deletion.
- **Data:** `automations.state`, `automation_runs`.
- **API and events:** `DELETE /api/automations/:id`; audit `automation.deleted`.
- **UI:** The confirmation with two counts.
- **Repo placement:** `packages/core/src/automations/index.ts`, `apps/web/src/app/(admin)/automations/`.
- **Dependencies:** PRM-300, PRM-306, PRM-116.
- **Acceptance:**
  - [ ] The state stops firing.
  - [ ] History is kept.
  - [ ] Two counts are shown.
  - [ ] No revert, and the dialog says so.
  - [ ] Two roles can delete.
  - [ ] The no-run test exists.
- **Test plan:** the no-run test in CI, manual script (delete a job and wait for its fire time).
- **Sources:** our design.
- **Baseline:** `[ ]` no deletion.
- **Arabic and RTL:** The dialog is two Arabic sentences with two numerals.

### PRM-309 An automation is not a permission grant

- **Parent / sub-features:** children PRM-309.1 (statement), PRM-309.2 (copy), PRM-309.3 (review)
- **What it does:** The product says a job does what its owner could do and never more, so nobody treats an automation as a way to give a person extra access.
- **Rules and edge cases:**
  - 1. The automation page carries one line saying a job acts as its owner and cannot do more than they can.
  - 2. No copy says a job runs as the system, as an admin, or with elevated rights.
  - 3. The line appears in the create dialog before the first job exists.
  - 4. The line is reviewed with the security copy rule.
  - 5. A support answer for the common question says the same thing.
  - 6. The statement is true of the resolver, which resolves the owner's permissions at run time (PRM-300).
- **Data:** no table.
- **API and events:** none.
- **UI:** The line on the page and in the create dialog.
- **Repo placement:** `apps/web/src/app/(admin)/automations/`, `apps/web/src/i18n/`.
- **Dependencies:** PRM-300, PRM-301, PRM-089.
- **Acceptance:**
  - [ ] The line exists in both languages.
  - [ ] Three phrases are absent from copy.
  - [ ] The line appears in the create dialog.
  - [ ] The review is part of the copy check.
  - [ ] The support answer matches.
  - [ ] The statement matches the resolver.
- **Test plan:** catalog grep for the three phrases, manual script (read the create dialog).
- **Sources:** our design.
- **Baseline:** `[ ]` no automation module exists in `packages/core/src/` (verified).
- **Arabic and RTL:** The line is one Arabic sentence kept under 110 characters.
