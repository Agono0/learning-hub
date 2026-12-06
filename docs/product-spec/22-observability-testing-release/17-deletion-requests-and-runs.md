# 22.17 Deletion requests and the deletion run

**Status:** reachable - `packages/core/src/deletion/` holds the registry, the request, the run, the confirmation, the pauses and the restore rule; `packages/db/src/repos/account-deletion.ts` is the store, `apps/web/app/settings/account-deletion/` is the screen, and the sweep for due requests is one implementation in `packages/core/src/deletion/sweep.ts`, started by `apps/server/src/deletion-runtime.ts` and by the web app's `instrumentation.ts`. Corrected at commit 73d9b78d: the baselines below said `[ ]` for a policy layer that existed, and the registry they described named tables that do not exist. Not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-601..608 and REL-1501..1508. Grounded in the retention entries in this folder (REL-604 deletion, REL-605 logs), the account deletion order set out in PLN-236, the room record rule in SOC-1307, and the identifier replacement in LMS-136 for audit rows. Corrected at commit 73d9b78d: a request model and a run exist now. The earlier sentence here, that the repo had no deletion request model, was true of the tables and false of `packages/core`, which had the request, the grace period and the shared-record rules with tests and no caller outside core. A deletion is described here as a run with a record, not as a promise that data disappears from every copy instantly.

### REL-1901 A deletion request with a stated scope and a stated date

- **Parent / sub-features:** REL-604, area 22. Children REL-1902 (what is kept), REL-1903 (grace period).
- **What it does:** A person can ask for their data to be deleted, the request states exactly what will go, and it records the date it will happen.
- **Rules and edge cases:**
  - 1. The request screen lists the record groups that will be deleted, by name and count, before the request is confirmed.
  - 2. It also lists what will be kept and why, per REL-1902, in the same screen rather than in a separate policy page.
  - 3. The request records a scheduled date, which is the grace period end from REL-1903, and the person sees it.
  - 4. A deletion request covers the whole account or one record group (`proposal`: reflection text, journal, learning history), and a partial request states its scope.
  - 5. The request requires the person's confirmation of their own account, and a request made from an unauthenticated session is not accepted.
  - 6. The request is one action with the counts stated, and no second confirmation dialog beyond the schedule line.
  - 7. A request made while another request is open is refused and the open request is shown with its date.
  - 8. A test files a request and asserts the schedule date equals the grace period end and the counts match the account.
- **Data:** `deletion_requests` (`new`): id, user_id, scope_json, counts_json, requested_at, scheduled_for, state.
- **API and events:** `POST /api/deletion-requests`. Events: `deletion.requested` (`new`).
- **UI:** request screen with the two lists and the schedule line.
- **Repo placement:** `packages/core/src/deletion/request.ts` (`new`).
- **Dependencies:** REL-604, REL-1902, REL-1903.
- **Acceptance:**
  - [ ] The screen lists what goes and what stays with counts.
  - [ ] The scheduled date is stated and stored.
  - [ ] A second open request is refused.
  - [ ] The request requires an authenticated session.
- **Test plan:** a count-versus-account test; a duplicate-request test; an unauthenticated-refusal test.
- **Sources:** our design; the retention rules are REL-604 and REL-605.
- **Baseline:** `[~]` `packages/core/src/deletion/request.ts` (scope, refusals, date) plus `packages/db/src/repos/account-deletion.ts`, the `deletion_requests` table (migration 723), `POST /api/deletion-requests` and the screen at `apps/web/app/settings/account-deletion/`. Not built: the per-table reason sentences are English in both locales.
- **Arabic and RTL:** The screen mirrors; counts use the user's numerals and the date is shown in the user's format with the zone named.

### REL-1902 What is deleted, and what is kept as a total

- **Parent / sub-features:** REL-1901, REL-604.
- **What it does:** The deletion removes personal records and keeps only aggregates that cannot be traced back to a person, and the list is explicit.
- **Rules and edge cases:**
  - 1. Deleted: profile, notes and cards, review history, sessions, reflection text, journal entries, messages authored, plan shares, push tokens, and room membership rows.
  - 2. Kept as totals: daily delivery counts from REL-1608, event totals, and guild scores, none of which carry an account column.
  - 3. Kept with the identifier replaced: audit log rows from LMS-136, moderation records under SOC-1507, and support tickets under REL-1501.
  - 4. Kept for their own retention window: a certificate row, because it is a record issued to the person and its snapshot is what makes it checkable, and the person is told that plainly.
  - 5. A record that other people depend on, such as a group deck, is handled under REL-1904 rather than deleted outright.
  - 6. The list is generated from the same registry the run uses, so the screen and the run cannot disagree.
  - 7. A record group added later must be registered in that list before it can be deleted, and a test fails when a table is missing from the registry.
  - 8. A test deletes an account and asserts the deleted set is empty and the totals are unchanged.
- **Data:** `deletion_registry` (`new`): table_name, action (`'delete'`, `'anonymise'`, `'keep_total'`), reason.
- **API and events:** none beyond the run.
- **UI:** the two lists on the request screen.
- **Repo placement:** `packages/core/src/deletion/registry.ts` (`new`).
- **Dependencies:** REL-1901, REL-1608, LMS-136.
- **Acceptance:**
  - [ ] The list and the run read the same registry.
  - [ ] Totals without an account column are kept and named.
  - [ ] Audit and support rows keep with the identifier replaced.
  - [ ] A missing table fails a test.
- **Test plan:** a deleted-set-emptiness test; a totals-unchanged test; a registry-completeness test.
- **Sources:** the identifier replacement follows LMS-136 and the totals rule follows REL-1608.
- **Baseline:** `[~]` the registry is data over the real schema: `packages/db/src/deletion-inventory.ts` lists the 62 tables that carry a `user_id`, `owner_id` or `account_id` column, each with its key, action and reason, and `packages/db/tests/deletion-inventory.test.ts` fails by name when a table grows a personal key without a decision. The version this file was written against named thirteen tables that do not exist (`profiles`, `review_history`, `audit_log`, `guild_scores` and nine more) and was corrected. Not built: no `keep_total` table exists here, because every aggregate in this tree either carries an account column or no row at all.
- **Arabic and RTL:** The lists mirror and each kept item states its reason as a short sentence.

### REL-1903 The grace period, and cancelling inside it

- **Parent / sub-features:** REL-1901, REL-1905.
- **What it does:** A deletion happens after a stated waiting period, and the person can cancel it during that period with no explanation.
- **Rules and edge cases:**
  - 1. The grace period is stated (`proposal`: 30 days) and is shown as a date, not as a countdown.
  - 2. During the period the account works normally, and a line in settings states that deletion is scheduled and when.
  - 3. Cancelling is one action, needs no reason, and restores the account to its previous state with nothing lost.
  - 4. The request is not partially executed during the period, so a cancel never has to undo a partial deletion.
  - 5. A second request after a cancel starts a new period and a new date.
  - 6. The person receives one reminder before the date (`proposal`: 3 days before) and no other messages about it.
  - 7. The period is not shortened for any account type, and no branch shortens it.
  - 8. A test cancels on day 29 and asserts the account is intact and no deletion row was written.
- **Data:** `deletion_requests.state` includes `'cancelled'`; no other table.
- **API and events:** `POST /api/deletion-requests/:id/cancel`. Events: `deletion.cancelled` (`new`).
- **UI:** the scheduled line in settings and a cancel action.
- **Repo placement:** `packages/core/src/deletion/request.ts` (`new`).
- **Dependencies:** REL-1901, REL-1905.
- **Acceptance:**
  - [ ] The date is shown, not a countdown.
  - [ ] Cancelling is one action with no reason and loses nothing.
  - [ ] Nothing is deleted during the period.
  - [ ] One reminder is sent before the date.
- **Test plan:** a cancel-on-day-29 test; a reminder-count test; a re-request test.
- **Sources:** our design; the run is REL-1905.
- **Baseline:** `[~]` the period, the cancel and the single reminder are `packages/core/src/deletion/request.ts` with the store in `packages/db/src/repos/account-deletion.ts`; the scheduled line is on the screen. Built since the first pass: `deletionRemindersDue` in the same repo claims the reminder (it raises `reminders_sent` before anything is sent, so two sweeping hosts cannot send it twice), `packages/core/src/deletion/notify.ts` renders the copy, and the sweep hands it to the host's notifier. Both hosts send it through web-push: `apps/server/src/push.ts` and `apps/web/src/server/push.ts`, with one delivery loop and one pruning rule in `packages/core/src/platform-server/push.ts` (`deliverPush`), and `apps/web/tests/deletion-push-notifier.test.ts` proves a next-start-only deployment delivers a due reminder to every stored subscription. Not built, and left unmarked on purpose: a person who has not enabled push notifications in Settings receives no reminder on any host, there is no mail transport in this install to reach them another way, and nothing retries a reminder that was claimed and failed to send.
- **Arabic and RTL:** The scheduled line mirrors and the date uses the user's format with the zone named.

### REL-1904 A deletion that touches other people's records

- **Parent / sub-features:** REL-1902, SOC-1606.
- **What it does:** When a person's data is part of something other people use, the app decides in advance what happens to the shared thing, and tells them before the request is confirmed.
- **Rules and edge cases:**
  - 1. Content the person shared to a group stays in the group and is attributed to a replaced identifier, and the request screen says so.
  - 2. A course the person owns with co-authors transfers to the earliest co-author, and a course with no co-author is unpublished rather than deleted while learners are enrolled.
  - 3. A group the person leads transfers leadership to a co-leader, and a group with no co-leader is closed with a stated notice to members.
  - 4. Messages the person sent in rooms are deleted with the account, and replies to them show a deleted marker, per SOC-1702.
  - 5. A shared plan share is withdrawn, per PLN-236, and a viewer's own copy stays theirs.
  - 6. A certificate the person earned stays with the course and its snapshot keeps the name as it was at issue, which the request screen states.
  - 7. The request screen lists each shared thing with what will happen to it, before confirmation.
  - 8. A test deletes an owner with one co-author and asserts the course transfers and stays published.
- **Data:** no new table; the transfer rules read the existing ownership columns.
- **API and events:** none beyond the run. Events: `ownership.transferred` (`new`).
- **UI:** the shared-things list on the request screen.
- **Repo placement:** `packages/core/src/deletion/shared.ts` (`new`).
- **Dependencies:** REL-1902, SOC-1606, PLN-236.
- **Acceptance:**
  - [ ] Shared content stays with a replaced identifier.
  - [ ] A course transfers to the earliest co-author or is unpublished.
  - [ ] Leadership transfers or the group closes with a notice.
  - [ ] The list appears before confirmation.
- **Test plan:** the owner-with-co-author case; a group-without-co-leader case; a plan-share withdrawal test.
- **Sources:** our design; plan share withdrawal is PLN-236 and room replies are SOC-1702.
- **Baseline:** `[~]` `packages/core/src/deletion/shared.ts` decides the course, group, message, share and certificate outcomes, with tests. Built for the share case: the run takes an optional `revokeAccount` on `DeletionStore`, calls it first inside each account's transaction, and records `plan_shares_withdrawn` and `plan_invites_voided` in the run record and the audit row (`packages/core/src/deletion/run.ts`, `packages/db/tests/account-deletion-revoke.test.ts` proves the account's own rows are still there when the revocation runs). The revocation function itself lands with the spec 19 lane (`revokePlanAccessForDeletedAccount`). Not built: nothing reads the course and group outcomes at run time, because `courses` has no owner column in this schema (only `retired_by`), so course ownership cannot be established from a row; and the request screen does not yet list shared things. General point this entry is the first instance of: a registry over personal key columns cannot see a row that keys on someone else's object. `plan_share_invites` names a share and a handle, so no inventory line can match it and nothing deletes it; any other table of that shape is invisible the same way, and the inventory cannot tell us how many there are.
- **Arabic and RTL:** The shared-things list mirrors and each item reads as a sentence with the outcome named.

### REL-1905 The deletion run and the record it leaves

- **Parent / sub-features:** REL-1903, REL-1902.
- **What it does:** The deletion runs as a job at the scheduled time, records what it did in counts, and a failure leaves the account intact rather than half-deleted.
- **Rules and edge cases:**
  - 1. The run starts at the scheduled date in UTC and processes one account per transaction, so a failure affects one account and not the batch.
  - 2. A failed account is retried on the next run, at most a stated number of times (`proposal`: 3), and then surfaced to a person.
  - 3. The run record holds counts per registry entry and the time, and no identifiers.
  - 4. The run is idempotent: running twice on the same account deletes nothing the second time and reports zero counts.
  - 5. The run never deletes a row from the kept-total or anonymise groups, per REL-1902, and a test asserts the totals are unchanged after a run.
  - 6. The run writes one audit row per account with the date and the counts, readable by the access review in REL-1504.
  - 7. A run that stops part way reports the accounts completed and the accounts pending, and the pending ones keep their scheduled date.
  - 8. A test runs the job twice and asserts the second run reports zero counts for the same account.
- **Data:** `deletion_runs` (`new`): id, started_at, finished_at, accounts_completed, accounts_failed, counts_json.
- **API and events:** a scheduled job in a Node host, not in the worker. Events: `deletion.run.completed`, `deletion.run.failed` (`new`). The Node host arrives with PR #3745, and the run is not in the worker because the sweep needs `packages/db/src/client.ts` while the worker's only binding is D1, which `apps/worker/wrangler.toml:15-20` has commented out.
- **UI:** none in the learner app; an internal run list.
- **Repo placement:** `packages/core/src/deletion/run.ts` (`new`, with PR #3745), run by the Node host that PR adds. Not `apps/worker/src/`: the worker cannot host it, for the reason on the API line above.
- **Dependencies:** REL-1903, REL-1902, REL-1504.
- **Acceptance:**
  - [ ] One transaction per account.
  - [ ] A failure leaves that account intact and is retried at most the stated number of times.
  - [ ] The run is idempotent and reports zero on a second pass.
  - [ ] Totals are unchanged after a run.
- **Test plan:** a double-run test; a forced-failure test with one account in a batch of three; a totals-unchanged test.
- **Sources:** our design; the worker job host is `apps/worker/src/index.ts` and the review is REL-1504.
- **Baseline:** `[~]` `packages/core/src/deletion/run.ts` (one transaction per account, bounded retries, idempotency, the audit row inside the transaction), `packages/db/src/repos/account-deletion.ts` (the SQL), `deletion_runs` and `deletion_audit` (migration 723), and one sweep implementation in `packages/core/src/deletion/sweep.ts` (`startDeletionSweepTimer`), started by `apps/server/src/deletion-runtime.ts` and by the web app's `apps/web/instrumentation.ts` `register()`, which is the process that serves the settings screen. Not built: the Cloudflare worker has no `scheduled` handler, and it cannot run this sweep without a second SQL implementation, because the database client here is better-sqlite3/sqlite-wasm and the worker's D1 binding is a different client. A cron that fires and cannot delete would be a second unenforceable promise, so it was not added. Left unmarked on purpose: the spec's `apps/worker/src/` placement for this job, because the worker's database is D1 and this sweep is written against better-sqlite3/sqlite-wasm, so that placement needs a second SQL implementation before it can be honest; and the `deletion.run.completed` / `deletion.run.failed` events, which are not emitted to any webhook.
- **Arabic and RTL:** Not applicable to the learner app; the internal run list is English.

### REL-1906 A backup that still holds deleted data

- **Parent / sub-features:** REL-1905, REL-601.
- **What it does:** The app states that a backup taken before a deletion still holds that data until it expires, and the deletion run does not reach into backups.
- **Rules and edge cases:**
  - 1. The request screen states that backups are not edited, and that a backup taken before the deletion expires on its own window from REL-601.
  - 2. The backup window is stated in days, and the statement is generated from the configuration rather than typed.
  - 3. A restore from a backup that predates a deletion re-applies the deletion registry on the restored data before the restore is considered complete.
  - 4. A restore that cannot re-apply the registry is refused, and the refusal names the accounts affected.
  - 5. The deletion run records which backup generation was current at the time, so a restore can be checked against it.
  - 6. No backup is kept beyond the stated window for the purpose of retaining deleted data, and there is no exception for a legal hold in this release.
  - 7. A test restores a backup taken before a deletion and asserts the account's records are absent afterwards.
  - 8. A test asserts the statement's day count matches the configured window.
- **Data:** `deletion_runs.backup_generation` (`new` column).
- **API and events:** the restore path reads the deletion registry. Events: `restore.deletion.reapplied` (`new`).
- **UI:** the backup line on the request screen.
- **Repo placement:** `packages/core/src/deletion/restore.ts` (`new`).
- **Dependencies:** REL-1905, REL-601.
- **Acceptance:**
  - [ ] The statement names the backup window and is generated from configuration.
  - [ ] A restore re-applies the deletion registry.
  - [ ] A restore that cannot re-apply is refused with the accounts named.
  - [ ] The run records the backup generation.
- **Test plan:** a restore-after-deletion test; a configuration-versus-statement test; a refusal test.
- **Sources:** the backup window and retention are REL-601 and REL-605.
- **Baseline:** `[~]` `packages/core/src/deletion/restore.ts` generates the statement from the configured window, decides what a restore must re-apply and refuses with the accounts named; the run records the backup generation. Not built: the restore path itself does not call it, so the rule is a decision nothing enforces yet.
- **Arabic and RTL:** The backup line mirrors and the day count uses the user's numerals.

### REL-1907 Telling the person the deletion happened

- **Parent / sub-features:** REL-1905, REL-1507.
- **What it does:** A person is told that the deletion completed, with the counts, and can get a copy of that record without keeping the account.
- **Rules and edge cases:**
  - 1. A confirmation is sent to the contact address the account had, before it is deleted, and it carries the date and the counts by record group.
  - 2. The confirmation carries no personal content and no identifier beyond the address it was sent to.
  - 3. A person can download the confirmation from the request screen before the run, and the download states the scheduled date.
  - 4. After the run, the record is available only through the support path in REL-1507, which does not require an account.
  - 5. The confirmation is not a marketing message and contains no re-engagement content, and a copy test asserts it.
  - 6. A run that failed for that account sends a different message stating that the account is intact and when it will be retried.
  - 7. The confirmation states plainly what was kept, matching REL-1902, so the person is not told everything is gone when totals and certificates remain.
  - 8. A test asserts the confirmation's kept list matches the registry's keep entries.
- **Data:** no new table; the confirmation is generated from the run record.
- **API and events:** the message is sent through the support channel. Events: `deletion.confirmed.sent` (`new`).
- **UI:** the download action on the request screen.
- **Repo placement:** `packages/core/src/deletion/confirm.ts` (`new`).
- **Dependencies:** REL-1905, REL-1902, REL-1507.
- **Acceptance:**
  - [ ] The confirmation carries counts and no personal content.
  - [ ] It states what was kept.
  - [ ] A failed account gets a different message with the retry date.
  - [ ] No re-engagement content appears.
- **Test plan:** a kept-list-versus-registry test; a failed-account message test; a copy test.
- **Sources:** our design; the support path is REL-1507 and the kept list is REL-1902.
- **Baseline:** `[~]` `packages/core/src/deletion/confirm.ts` builds the confirmation and the failed-account message from the registry, and `GET /api/deletion-requests/record` serves it as a download. Not built: no sender, and the downloaded record is English only while the screen is in both languages.
- **Arabic and RTL:** The message is written in both languages and states the date in the user's format.

### REL-1908 A deletion the app cannot complete on its own

- **Parent / sub-features:** REL-1904, REL-1907.
- **What it does:** Some deletions need a person to act, and the app says which ones and what it does instead, rather than reporting success it cannot verify.
- **Rules and edge cases:**
  - 1. The statement names the cases that need a person: a course with enrolled learners and no co-author, a group with members and no co-leader, and an account that holds the only copy of a shared deck.
  - 2. In those cases the run pauses the account's deletion, keeps the account intact, and raises an item for a person with the reason.
  - 3. The person is told plainly that the deletion is paused and what will happen next, and is given the option to cancel the request.
  - 4. The pause has a stated maximum (`proposal`: 14 days), after which the shared thing is unpublished or closed and the deletion proceeds.
  - 5. Each case names what the app does instead, so the statement is not only a list of blockers.
  - 6. The statement sits on the request screen above the confirm action.
  - 7. A test creates each of the three cases and asserts the pause, the item and the message.
  - 8. A test asserts that after the maximum the deletion proceeds with the stated fallback.
- **Data:** `deletion_pauses` (`new`): request_id, reason, raised_at, resolved_at, resolution.
- **API and events:** none beyond the run. Events: `deletion.paused` (`new`).
- **UI:** the statement on the request screen and the pause message.
- **Repo placement:** `packages/core/src/deletion/pauses.ts` (`new`).
- **Dependencies:** REL-1904, REL-1907.
- **Acceptance:**
  - [ ] The three cases are named with what happens instead.
  - [ ] A paused request keeps the account intact and raises an item.
  - [ ] The maximum pause is stated and enforced.
  - [ ] The fallback after the maximum is applied and tested.
- **Test plan:** the three case tests; a maximum-pause test with a fake clock; a fallback test.
- **Sources:** our design; the shared ownership rules are REL-1904.
- **Baseline:** `[~]` `packages/core/src/deletion/pauses.ts` (three cases, the 14-day maximum, the fallback) and the run raises a pause from `accountHoldings` in `packages/db/src/repos/account-deletion.ts`. Not built: only two of the three cases are detectable, because the course case has no owner column to read, so it is declared and never raised, which the statement on the screen says.
- **Arabic and RTL:** The statement mirrors and each case reads as a sentence with its outcome named.
