# 20.12 Completion audits and re-certification

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-001..008 and LMS-040..057. Grounded in the `certificates` table (`packages/db/src/schema.ts` line 569: one row per course via `certificates_course_idx`, a unique human-checkable `code` via `certificates_code_idx`, `issued_at`, and a JSON `snapshot` of what was achieved at issue time, with re-issue keeping the code), the completion rules in `courseExamAttempts` (line 551) and `lesson_progress`, and the completion entry LMS-041 in folder 20. An audit recomputes completion from stored records; it never re-scores a learner from memory, and it never issues a certificate on a guess. Where a rule is not in the repo it is marked `proposal`.

### LMS-130 A completion audit that recomputes from stored records

- **Parent / sub-features:** LMS-041, area 20. Children LMS-131 (re-issue), LMS-136 (audit log).
- **What it does:** A teacher or the learner can run an audit that recomputes whether a course is complete from lesson progress, project stages and exam attempts, and shows the per-item result.
- **Rules and edge cases:**
  - 1. The audit reads `lesson_progress`, `courseProjectStages` (`packages/db/src/schema.ts` line 526) and `courseExamAttempts` (line 551) and computes completion from them, with no value taken from a cached flag.
  - 2. Each item in the result states met or not met with the record that decided it, so a disagreement can be traced to one row.
  - 3. A course with no completion rule shows "no rule set" and the audit refuses to declare complete rather than defaulting to true.
  - 4. An audit run does not change any record; it reports, and a separate action applies a fix.
  - 5. The audit result is shown with the time it ran and the rule version it used.
  - 6. A course edited after the audit invalidates the result, and the screen says the result is out of date rather than showing it as current.
  - 7. An audit on a course with no enrolled learner returns an empty result with a stated reason.
  - 8. Running an audit twice on unchanged records returns the same result, byte for byte, and a test asserts that.
- **Data:** `completion_audits` (`new`): id, course_id, user_id, rule_version, ran_at, result_json.
- **API and events:** `POST /api/courses/:id/audits`, `GET /api/courses/:id/audits/:auditId`. Events: `completion.audit.ran` (`new`).
- **UI:** audit panel on the course screen, per-item list with the deciding record.
- **Repo placement:** `packages/core/src/course-audit/index.ts` (`new`).
- **Dependencies:** LMS-041, LMS-046, LMS-090.
- **Acceptance:**
  - [ ] The audit reads records and writes no learner state.
  - [ ] Every item in the result names the record that decided it.
  - [ ] A course with no rule is not declared complete.
  - [ ] Two audits on unchanged records return identical results.
- **Test plan:** a fixture course with one unmet lesson; a test that the deciding row is named; an idempotency test across two runs.
- **Sources:** our design; the tables and indexes are read from `packages/db/src/schema.ts` lines 526, 551 and 569.
- **Baseline:** `[ ]` no audit path. `[x]` completion rules are specified in LMS-007 and LMS-041.
- **Arabic and RTL:** The per-item list mirrors; course and lesson titles in Arabic keep their direction, and the deciding record id stays left-to-right.

### LMS-131 Re-issuing a certificate when the snapshot no longer matches

- **Parent / sub-features:** LMS-130, LMS-040. Children LMS-132 (revocation).
- **What it does:** When a course's content or the learner's record changes after issue, the certificate is re-issued with a new snapshot and the same code.
- **Rules and edge cases:**
  - 1. Re-issue keeps the `code`, matching the repo comment on the `certificates` table, and replaces `snapshot` and `issued_at` only after the audit passes.
  - 2. The new snapshot records title, hours, exam score if any, the completion rule version and the course content version at issue time.
  - 3. A re-issue that fails the audit is refused, and the existing certificate is left untouched.
  - 4. The certificate page shows the current issue date and states that it was re-issued, with the earlier issue date kept in history.
  - 5. The unique index on `course_id` is respected: a re-issue updates the row, it does not insert a second one.
  - 6. A certificate whose course has been unpublished stays issued and is marked as belonging to an unpublished course rather than disappearing.
  - 7. A re-issue is not automatic on every content edit; it runs when the course's content version changes and an audit passes, and the trigger is stated.
  - 8. The learner is notified once per re-issue, not once per edit.
- **Data:** `certificate_history` (`new`): certificate_id, issued_at, snapshot_json, reason. The `certificates` row keeps the current values.
- **API and events:** `POST /api/certificates/:id/reissue`. Events: `certificate.reissued` (`new`).
- **UI:** certificate page with re-issue notice and history.
- **Repo placement:** `packages/core/src/certificates/reissue.ts` (`new`).
- **Dependencies:** LMS-130, LMS-040, LMS-046.
- **Acceptance:**
  - [ ] Re-issue keeps the code and updates one row.
  - [ ] A failed audit leaves the certificate unchanged.
  - [ ] The earlier issue date survives in history.
  - [ ] A certificate for an unpublished course remains visible and is labelled.
- **Test plan:** a test that re-issue does not insert a second row under `certificates_course_idx`; a test that a failed audit writes nothing; a test for the unpublished course label.
- **Sources:** our design; the one-per-course and unique-code indexes and the snapshot comment are read from `packages/db/src/schema.ts` lines 569 to 586.
- **Baseline:** `[ ]` no re-issue path. `[x]` the table already keeps the code across re-issue by design.
- **Arabic and RTL:** The certificate page and the re-issue notice mirror; the code and the issue date render left-to-right inside the mirrored layout.

### LMS-132 Revoking a certificate and what the code shows afterwards

- **Parent / sub-features:** LMS-131.
- **What it does:** A certificate can be revoked when it was issued in error, and anyone who checks the code afterwards learns that it is revoked without learning why.
- **Rules and edge cases:**
  - 1. Revocation sets a revoked state with a time and an internal reason code; the public check page shows "revoked" and the course title only.
  - 2. A revoked code is never reused and never re-issued, so a check on that code stays revoked forever.
  - 3. The reason is visible to the teacher who revoked it and to no one else, and it is not in the public payload.
  - 4. Revoking requires a stated reason from a fixed list (`proposal`: issued in error, course withdrawn, integrity finding) plus a free-text note for the internal record.
  - 5. A learner sees their certificate marked revoked in their own list, with a line telling them to contact the course owner.
  - 6. Revocation does not delete the row, so the code and the snapshot stay available to the owner for review.
  - 7. A revoked certificate cannot be reinstated; the learner who completes again gets a new issue under a new code.
  - 8. Revocation of a certificate for a course the teacher no longer teaches is refused, and the refusal names the current owner.
- **Data:** `certificates.revoked_at`, `certificates.revoke_reason` (`new` columns), plus `certificate_history` rows.
- **API and events:** `POST /api/certificates/:id/revoke`, `GET /api/verify/:code`. Events: `certificate.revoked` (`new`).
- **UI:** teacher revoke action, learner list state, public verification page.
- **Repo placement:** `packages/core/src/certificates/revoke.ts` (`new`), page `apps/web/app/verify/[code]/page.tsx` (`new`).
- **Dependencies:** LMS-131, LMS-056.
- **Acceptance:**
  - [ ] The public check payload contains the state and the course title only.
  - [ ] A revoked code is never reissued.
  - [ ] The reason is not in the public payload.
  - [ ] A teacher without current ownership is refused.
- **Test plan:** a payload test for the public page; a test that a revoked code stays revoked after a new completion; a permission test for the revoke action.
- **Sources:** our design; the code column is unique (`certificates_code_idx`, `packages/db/src/schema.ts` line 583), which is what makes a permanent revocation possible.
- **Baseline:** `[ ]` no revocation state and no public verification page.
- **Arabic and RTL:** The verification page works with no account and mirrors; the code input is left-to-right even in an RTL page.

### LMS-133 The certificate code: format, check page and the limits of what it proves

- **Parent / sub-features:** LMS-132, LMS-040.
- **What it does:** The code is short enough to read over the phone and specific enough to look up, and the page states exactly what a valid code proves.
- **Rules and edge cases:**
  - 1. The code is generated with an alphabet that omits look-alike characters, in the same spirit as the room code alphabet in `packages/core/src/online/index.ts` (which excludes `0`, `1`, `I`, `L` and `O`), and the length is stated (`proposal`: 10 characters).
  - 2. Codes are random and not derived from the course id or the learner id.
  - 3. A check requires the full code; a partial code returns not-found and never a suggestion list.
  - 4. The check page shows course title, issue date, holder name as the holder chose to display it, and state.
  - 5. The page states that a valid code proves the course was completed under the stated rule version, and that it is not proof of identity.
  - 6. Lookups are rate limited per address, and the limit is stated on the page after it is hit.
  - 7. A code that exists but whose holder hid their name shows the course and the state with the name line absent, not blank.
  - 8. The code is printed in the certificate PDF and in the learner's list, and both show the same value.
- **Data:** `certificates.code` (existing); `code_lookups` counters for rate limiting (`new`, counters only, no addresses stored).
- **API and events:** `GET /api/verify/:code`. No event on lookup (`proposal`).
- **UI:** verification page and the code block on the certificate.
- **Repo placement:** `packages/core/src/certificates/code.ts` (`new`).
- **Dependencies:** LMS-132, LMS-040.
- **Acceptance:**
  - [ ] Codes exclude look-alike characters and are not derived from ids.
  - [ ] A partial code returns not-found.
  - [ ] The page states what a valid code does and does not prove.
  - [ ] Repeated lookups are rate limited.
- **Test plan:** a generation test for alphabet and length; a test that partial input 404s; a rate limit test with a fake clock.
- **Sources:** our design; the alphabet rule is read from `packages/core/src/online/index.ts` and the uniqueness from `certificates_code_idx` (`packages/db/src/schema.ts` line 583).
- **Baseline:** `[ ]` no code generation rule and no check page. `[x]` the code column is unique and human-checkable by design.
- **Arabic and RTL:** The code renders left-to-right inside mirrored pages; the proof sentence is written in plain language in both languages rather than translated word for word.

### LMS-134 Expiry, validity and re-certification windows

- **Parent / sub-features:** LMS-131, LMS-130.
- **What it does:** A course can state that its certificate is valid for a period, and the app then tells the holder when it lapses and what re-certification requires.
- **Rules and edge cases:**
  - 1. Validity is per course and optional; a course with no validity period issues a certificate that does not expire, and the page says so.
  - 2. When a course sets a validity period, the expiry date is stored on the certificate and shown in the learner's list.
  - 3. The expiry date is computed once at issue from the issue date and the course's stated period, and a later change to the period does not move an already issued expiry.
  - 4. A certificate is not deleted on expiry; it is marked expired and the check page says expired with the date.
  - 5. Re-certification requires the course's stated re-certification rule, which is one of: a refresher lesson set, a new exam attempt, or an audit of current progress.
  - 6. A learner inside the last 30 days of validity sees a reminder in the app, once per certificate, with the date.
  - 7. An expired certificate can be re-certified into a new issue under a new code, and the old code stays expired.
  - 8. A course owner cannot shorten a period retroactively to expire certificates issued earlier than the change, and the UI refuses that edit.
- **Data:** `certificates.expires_at` (`new` column); the course's validity and re-certification rule live with the course record.
- **API and events:** `POST /api/certificates/:id/recertify`. Events: `certificate.expiring`, `certificate.expired`, `certificate.recertified` (`new`).
- **UI:** validity fields in the course settings, expiry line in the learner list.
- **Repo placement:** `packages/core/src/certificates/validity.ts` (`new`).
- **Dependencies:** LMS-131, LMS-046, PLN-141.
- **Acceptance:**
  - [ ] A course without a period issues a non-expiring certificate.
  - [ ] Expiry is fixed at issue and not recomputed.
  - [ ] Expired certificates are kept and labelled.
  - [ ] A retroactive shortening is refused.
- **Test plan:** a fake clock test for the reminder window; a test that a period change leaves issued expiries alone; a test for each re-certification rule.
- **Sources:** our design; nothing in the repo stores validity, and the `certificates` table has no expiry column today (`packages/db/src/schema.ts` line 569).
- **Baseline:** `[ ]` no validity or expiry anywhere.
- **Arabic and RTL:** Dates use the user's format and numerals; the expiry line reads as a sentence in both languages rather than a label and a date.

### LMS-135 Who may run an audit, and the scope a teacher sees

- **Parent / sub-features:** LMS-130, LMS-056.
- **What it does:** Audits and certificate actions are limited to people with a current role on the course, and the scope of what they can see is stated.
- **Rules and edge cases:**
  - 1. A course owner and a co-teacher with the grading role may run audits; a co-teacher without it may not, and the refusal names the missing role.
  - 2. A learner may audit their own completion and sees only their own items.
  - 3. A teacher sees the audit items for learners on their course and no other course, and a request for another course returns not-found rather than a permission error.
  - 4. An audit result for a learner the teacher no longer teaches stays readable as a historical record and is marked as such.
  - 5. Certificate issue, re-issue and revocation each record who acted, and the actor is shown to the course owner.
  - 6. A teaching assistant role, if a course defines one, is not given certificate powers by default.
  - 7. A group or guild role has no bearing on course certificate powers; the two role systems are separate.
  - 8. Every refusal names the role that would be needed, and no refusal reveals whether the learner exists.
- **Data:** no new table; the audit log rows from LMS-136 carry the actor.
- **API and events:** `POST /api/courses/:id/audits` with the role check; the same check guards the certificate actions.
- **UI:** role hints on the audit and certificate actions.
- **Repo placement:** `packages/core/src/course-audit/authority.ts` (`new`).
- **Dependencies:** LMS-130, LMS-132, SOC-105.
- **Acceptance:**
  - [ ] Only an owner or a grading co-teacher can audit or issue.
  - [ ] A learner sees only their own items.
  - [ ] Cross-course requests return not-found.
  - [ ] Refusals name the needed role and reveal no learner existence.
- **Test plan:** a matrix test across owner, co-teacher, learner and stranger; a test that a guild role grants nothing here.
- **Sources:** our design; co-teachers and the audit trail are specified in LMS-056, and guild roles are read from `packages/db/src/schema.ts` line 1753.
- **Baseline:** `[ ]` no course role check for certificate actions. `[x]` guild roles exist and are separate.
- **Arabic and RTL:** Role names are shown in the interface language, not as raw values, and the refusal sentence mirrors.

### LMS-136 The audit log for completion and certificate events

- **Parent / sub-features:** LMS-130, LMS-135.
- **What it does:** Every completion decision and certificate action leaves one append-only record that the course owner can read.
- **Rules and edge cases:**
  - 1. One row per action, with actor, action, course, learner, time, and the rule version used.
  - 2. Rows are append-only; a correction is a new row that references the earlier one, and no row is edited or deleted.
  - 3. The log records the audit result summary, not the whole payload, and the summary is enough to tell what changed.
  - 4. The course owner sees the full log; a co-teacher sees their own actions and the actions affecting learners they teach.
  - 5. A learner sees the actions that concern their own certificate, with the actor's role rather than the actor's name.
  - 6. The log is exportable as CSV by the course owner, with the same fields and no internal reason text.
  - 7. Retention follows the app's deletion rules: when a learner's account is deleted, their identifier is replaced and the action record stays.
  - 8. A log write failure fails the action, so a certificate is never issued without its record.
- **Data:** `certificate_audit_log` (`new`): id, at, actor_id, actor_role, action, course_id, learner_id, rule_version, summary_json.
- **API and events:** `GET /api/courses/:id/audit-log`, `GET /api/certificates/:id/log`. The log write is part of the action transaction.
- **UI:** audit log tab on the course screen.
- **Repo placement:** `packages/core/src/certificates/audit-log.ts` (`new`).
- **Dependencies:** LMS-135, REL-604, SOC-506.
- **Acceptance:**
  - [ ] Each action writes exactly one row.
  - [ ] Rows are never edited or deleted by any endpoint.
  - [ ] A failed log write fails the action.
  - [ ] Deleted learners leave the action record with the identifier replaced.
- **Test plan:** a transaction test that a failing log write rolls back the issue; a test that no update endpoint exists; a deletion test on the identifier replacement.
- **Sources:** our design; the moderation audit log in SOC-506 is the precedent for an append-only actor record, and retention is bounded by REL-604.
- **Baseline:** `[ ]` no certificate audit log.
- **Arabic and RTL:** The log table mirrors, with times and ids left-to-right and action names translated.

### LMS-137 Bulk re-certification after a content change

- **Parent / sub-features:** LMS-131, LMS-134.
- **What it does:** When a course's content changes enough to matter, the owner can see how many certificates would be affected and run the re-issue as one reviewed action.
- **Rules and edge cases:**
  - 1. The preview states how many certificates would be re-issued, how many would fail the audit, and how many are already current, before anything runs.
  - 2. The run is bounded (`proposal`: 500 certificates per run) and a larger set is split into runs with the count stated.
  - 3. A failed item in the run does not stop the others, and the summary lists the failures with their reasons.
  - 4. Each re-issued certificate gets its own history row and one notification, not one notification per run.
  - 5. The run is idempotent: running it again on unchanged records re-issues nothing and says so.
  - 6. A run can be stopped part way, and the certificates already processed keep their new state while the rest are untouched.
  - 7. A course owner cannot run a bulk re-issue for a course they do not currently own, and the refusal names the current owner.
  - 8. The run summary is written to the audit log as one row with the counts, plus one row per affected certificate.
- **Data:** `recertification_runs` (`new`): id, course_id, started_at, finished_at, counts_json, state (`'running'`, `'stopped'`, `'done'`).
- **API and events:** `POST /api/courses/:id/recertify/preview`, `POST /api/courses/:id/recertify`, `POST /api/recertify/:runId/stop`. Events: `recertify.started`, `recertify.finished` (`new`).
- **UI:** preview sheet with the three counts and a stop control while running.
- **Repo placement:** `packages/core/src/certificates/bulk.ts` (`new`).
- **Dependencies:** LMS-131, LMS-136, LMS-135.
- **Acceptance:**
  - [ ] The preview states the three counts before the run.
  - [ ] A failing item does not stop the run.
  - [ ] A second run on unchanged records re-issues nothing.
  - [ ] Stopping leaves processed certificates updated and the rest untouched.
- **Test plan:** a 600-certificate fixture to exercise the batch bound; a test for stop part way; an idempotency test across two runs.
- **Sources:** our design; the one-per-course index (`certificates_course_idx`, `packages/db/src/schema.ts` line 582) is what makes the idempotency check a single lookup per certificate.
- **Baseline:** `[ ]` no bulk path and no preview.
- **Arabic and RTL:** The preview sheet mirrors; counts use the user's numerals, and the stop control keeps its position on the reading side.
