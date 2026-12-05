# 22.4 Support and incident response

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-101..408. Grounded in what exists: the telemetry payload and its sanitiser (`apps/web/src/lib/telemetry.ts`), the worker's telemetry handler (`apps/worker/src/telemetry.ts`), the crash report dedupe at 60 seconds, the diagnostics in `packages/core/src/doctor.ts`, the workflow gate in `.github/workflows/ci.yml`, and the update channels in `docs/updates.md`. No paging service, status page or backup job exists in the repo, and each entry says so where it applies.

### REL-501 Incident severity ladder and who is paged

- **Parent / sub-features:** area 22 observability. Children REL-502 (status copy), REL-505 (review).
- **What it does:** Every incident gets a severity from a fixed ladder, and the severity decides who is told and how fast. The ladder is written down so the decision is not made in the moment.
- **Rules and edge cases:**
  - 1. Four severities: S1 data loss or total outage, S2 a core flow broken for many users, S3 a flow degraded or broken for few, S4 cosmetic or single user.
  - 2. S1 pages the on-call immediately and S2 pages during waking hours; S3 and S4 open a ticket and page nobody.
  - 3. The severity is set by whoever responds first and is raised or lowered only with a note saying why.
  - 4. A page repeats at most three times (`proposal`) before escalating to the next person, so one unanswered page does not sit silent.
  - 5. A security or privacy event is S1 regardless of user count, because the count is not the measure.
  - 6. Every incident has one named responder at a time, and handing over is recorded with the time.
  - 7. The ladder is stored as data the app reads, not as prose in a document, so the paging rule and the record cannot drift apart.
  - 8. A page that fires for a known, already open incident is suppressed by incident id rather than deduped by text.
- **Data:** `incidents` (`new`): id, severity, state, opened_at, opened_by, responder_id, closed_at. `incident_pages` (`new`): incident_id, target, sent_at, attempt_no.
- **API and events:** `POST /api/incidents`, `PATCH /api/incidents/:id/severity`, `POST /api/incidents/:id/handover`. Events: `incident.opened`, `incident.severity_changed` (`new`).
- **UI:** internal console at `apps/web/app/admin/incidents/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/incidents/severity.ts` (`new`, the ladder as data with tests).
- **Dependencies:** REL-101, REL-102, REL-508.
- **Acceptance:**
  - [ ] The four severities exist and each maps to a stated paging rule.
  - [ ] A security event is S1 whatever the user count.
  - [ ] A page repeats at most three times and then escalates.
  - [ ] A duplicate page for the same incident is suppressed by id.
- **Test plan:** unit tests on the ladder for each severity and for the security override; a test that paging stops at three; a test that suppression is by incident id.
- **Sources:** our design; the severity ladder is compared with common practice and is marked unverified against any published standard, since none was fetched.
- **Baseline:** `[x]` `SEVERITY_LADDER`, `suggestSeverity`, `decidePage`, `changeSeverity`, `handOver` in `packages/core/src/incident-response`. `[ ]` no paging integration or incident table exists.
- **Arabic and RTL:** The console is English only, like the rest of the internal surface; no RTL work is claimed.

### REL-502 Status page and the words users see during an incident

- **Parent / sub-features:** REL-501. Children REL-505.
- **What it does:** While an incident is open the app shows one honest line to affected users, with the time it was last updated, and the status page carries the same line so the two cannot disagree.
- **Rules and edge cases:**
  - 1. The user-facing line comes from the incident record and is written by the responder, not generated.
  - 2. Every line carries the time it was written and says what is known, what is being done and when the next update will come.
  - 3. The app shows the line only for the features actually affected, and the incident record lists those features.
  - 4. A feature with no line shows nothing rather than a generic banner, because a banner on a working screen teaches users to ignore banners.
  - 5. The status page is a static page built from the same record, so a page build failure cannot show an older state than the app.
  - 6. On close the line is replaced by a resolved state that keeps the incident visible for 24 hours and then drops off.
  - 7. No personal data and no internal host names appear in the line; a review step checks it before it publishes.
  - 8. The line is available in the app's supported languages, and an untranslated line falls back to English with the language shown.
- **Data:** `incident_updates` (`new`): incident_id, body, affected_features, next_update_at, created_at, published_at.
- **API and events:** `POST /api/incidents/:id/updates`. Events: `incident.update_published` (`new`).
- **UI:** banner component and `apps/web/app/status/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/incidents/status.ts` (`new`); the banner in `apps/web/src/components/incident-banner.tsx` (`new`).
- **Dependencies:** REL-501, REL-403.
- **Acceptance:**
  - [ ] The banner appears only on affected features.
  - [ ] Every line shows its time and the next update time.
  - [ ] The status page and the app show the same text.
  - [ ] A resolved incident stays visible for 24 hours and then goes.
- **Test plan:** unit tests for feature matching and the 24 hour window; a test that both surfaces read one record; a copy review checklist applied to fixture lines.
- **Sources:** our design; the status page idea is compared with `../research/moodle-inventory-02.md` (official docs, not tested).
- **Baseline:** `[x]` `reviewStatusLine`, `statusFor`, `resolvedLineVisible` in `packages/core/src/incident-response`. `[ ]` no status page or banner exists.
- **Arabic and RTL:** The banner reads right to left in Arabic; the time uses locale digits; the English fallback is marked with its language.

### REL-503 In-app support report with a diagnostics bundle

- **Parent / sub-features:** REL-504 (bundle). Children none.
- **What it does:** A user can report a problem from inside the app, attach their own words, and choose whether to include a diagnostics bundle that is shown to them first.
- **Rules and edge cases:**
  - 1. The report form asks for what happened and what they expected, both free text, with a 2000 character cap each.
  - 2. The bundle is off by default and the form shows its exact contents before the user can turn it on.
  - 3. The report carries the app version, build channel and platform without asking, because those are not personal.
  - 4. The user's email is optional and is used only to reply; a report without it is still accepted.
  - 5. Submitting shows a case reference the user can quote, and the same reference is shown in their report history.
  - 6. A report is rate limited to 5 per user per hour (`proposal`) with a stated message when the limit is hit.
  - 7. A report never includes card content, notes or another user's data, and the bundle sanitiser from `apps/web/src/lib/telemetry.ts` is reused rather than rewritten.
  - 8. A report that fails to send is kept locally and offered for retry, so a user on a bad connection does not lose their words.
- **Data:** `support_reports` (`new`): id, reference, user_id (nullable), body, expected, email (nullable), app_version, channel, platform, bundle (jsonb, nullable), created_at.
- **API and events:** `POST /api/support/reports`. Events: `support.report_received` (`new`).
- **UI:** `apps/web/app/support/report/page.tsx` (`new`) and a report history list.
- **Repo placement:** `packages/core/src/support/report.ts` (`new`).
- **Dependencies:** REL-504, REL-101, SOC-606.
- **Acceptance:**
  - [ ] The bundle is off by default and its contents are shown before opt in.
  - [ ] A report without an email is accepted.
  - [ ] The rate limit returns a stated message.
  - [ ] A failed send keeps the text for retry.
- **Test plan:** unit tests for the caps and the rate limit; a test that the bundle is absent unless opted in; a test that a failed post leaves a local draft.
- **Sources:** our design; the sanitiser is reused from `apps/web/src/lib/telemetry.ts`, which was read in the repo.
- **Baseline:** `[x]` `validateReport`, `reportRateLimited`, `caseReference` in `packages/core/src/incident-response`. `[ ]` no report form, route or local retry queue exists.
- **Arabic and RTL:** The form reads right to left; free text keeps direction; the case reference is shown in Latin characters so it can be quoted by voice.

### REL-504 What the diagnostics bundle contains, and what it never does

- **Parent / sub-features:** REL-503. Children REL-508.
- **What it does:** The bundle is a fixed, listed set of facts about the device and the app state, and the list is enforced by code so a later change cannot quietly add a field.
- **Rules and edge cases:**
  - 1. The bundle contains: app version, channel, platform and version, locale, time zone, the last 20 error events with their codes, the current route, the counts of local rows, and the result of the doctor checks from `packages/core/src/doctor.ts`.
  - 2. It never contains card text, answers, notes, titles of user items, email addresses, or any identifier that is stable across installs.
  - 3. Error events are sanitised by the existing functions in `apps/web/src/lib/telemetry.ts`, which strip long strings and context keys, and the bundle uses those functions rather than a copy.
  - 4. Every field is listed in one constant, and a test asserts the built bundle's key set equals that list exactly, so an added field fails the test.
  - 5. The bundle is capped at 64 KB (`proposal`) and the oldest error events are dropped first when it is over.
  - 6. The user sees the built bundle rendered as readable text, not raw JSON, before it is sent.
  - 7. The bundle is stored with the report and is deleted with it, on the same schedule.
  - 8. The dedupe window of 60 seconds used for crash reports applies to bundle uploads too, so a crash loop cannot flood support.
- **Data:** part of `support_reports.bundle` from REL-503.
- **API and events:** none new.
- **UI:** bundle preview in the report form.
- **Repo placement:** `packages/core/src/support/bundle.ts` (`new`), reusing `apps/web/src/lib/telemetry.ts`.
- **Dependencies:** REL-503, REL-101, REL-508.
- **Acceptance:**
  - [ ] The built bundle's keys equal the listed constant, enforced by a test.
  - [ ] No card text, answer or stable identifier appears in a built bundle.
  - [ ] The bundle is capped and drops oldest events first.
  - [ ] The preview is readable text.
- **Test plan:** a key set equality test; a fixture test with card text in the store asserting it is absent; a size cap test; a test that the 60 second window is applied.
- **Sources:** the sanitiser and the 60 second dedupe are read from `apps/web/src/lib/telemetry.ts` and `apps/worker/src/telemetry.ts`; the doctor checks are read from `packages/core/src/doctor.ts`.
- **Baseline:** `[x]` `BUNDLE_FIELDS`, `buildBundle`, `renderBundle`, `bundleUploadDeduped` in `packages/core/src/incident-response`. `[ ]` the bundle is not wired to the app or to the existing telemetry sanitiser.
- **Arabic and RTL:** The preview keeps technical values left to right inside an Arabic page; the list reads right to left.

### REL-505 Runbooks and the post-incident record

- **Parent / sub-features:** REL-501, REL-502. Children REL-507.
- **What it does:** Each S1 and S2 incident gets a short written record afterwards with a timeline, what was tried and what changes, and the record is what the next responder reads first.
- **Rules and edge cases:**
  - 1. The record is due within 5 working days (`proposal`) and the incident stays open until it is filed, so it cannot be forgotten.
  - 2. The record has four fixed sections: what users saw, the timeline with times, the cause as far as it is known, and the changes with an owner and a date each.
  - 3. A cause that is not established is written as unknown, with what would settle it, rather than a plausible guess.
  - 4. Every change becomes a linked item the app tracks, and the record shows whether each one is done.
  - 5. The timeline is built from the incident record's own events, so times are the recorded times and not remembered ones.
  - 6. The record is readable by the whole team and is never published to users.
  - 7. A runbook is a separate page per known failure, and an incident links the runbook it followed, including when no runbook existed.
  - 8. A runbook step that turned out wrong is edited in the same record, so the next incident does not repeat it.
- **Data:** `incident_reviews` (`new`): incident_id, sections (jsonb), filed_by, filed_at; `runbooks` (`new`): slug, title, steps (jsonb), updated_at.
- **API and events:** `POST /api/incidents/:id/review`. Events: `incident.review_filed` (`new`).
- **UI:** internal console review page.
- **Repo placement:** `packages/core/src/incidents/review.ts` (`new`).
- **Dependencies:** REL-501, REL-402, REL-405.
- **Acceptance:**
  - [ ] The incident stays open until the review is filed.
  - [ ] The timeline times come from recorded events.
  - [ ] An unknown cause is recorded as unknown with what would settle it.
  - [ ] Each change links a tracked item with an owner.
- **Test plan:** unit tests for the due date and the open-until-filed rule; a test that the timeline reads the event table; a schema test for the four sections.
- **Sources:** our design; the review shape is our own and is not claimed to match any published template.
- **Baseline:** `[x]` `reviewPostIncident`, `timelineFrom`, `canCloseIncident` in `packages/core/src/incident-response`. `[ ]` no record store or runbook pages exist.
- **Arabic and RTL:** Internal only, English; no RTL work is claimed.

### REL-506 Kill switch and flag discipline during an incident

- **Parent / sub-features:** REL-501, REL-404. Children none.
- **What it does:** A responder can turn a feature off for everyone in one action, and the switch is the same flag system the release path already uses, so there is no second mechanism to trust.
- **Rules and edge cases:**
  - 1. Every user-facing feature that can fail independently has a named flag, and the list of flags with their default is stored as data.
  - 2. Turning a flag off takes effect on the next request, with no deploy, and the console shows when the change was applied.
  - 3. A flag change is recorded with the actor, the incident and the time, and cannot be made without an incident or a reason line.
  - 4. A killed feature shows a stated unavailable message rather than a broken screen.
  - 5. The default for a new flag is off until the release checklist names the on switch and its rollback (restated from REL-404).
  - 6. A flag that has been on for every user for 30 days is flagged for removal, so flags do not become permanent branches.
  - 7. The kill switch is tested in the release process by turning one flag off and on in staging before a release.
  - 8. Turning a feature back on requires the same action and is not automatic when the incident closes.
- **Data:** `feature_flags` (`new`): key, description, default_on, updated_by, updated_at; `flag_changes` (`new`): key, value, actor_id, incident_id, reason, created_at.
- **API and events:** `POST /api/flags/:key`. Events: `flag.changed` (`new`).
- **UI:** flags panel in the internal console.
- **Repo placement:** `packages/core/src/flags/index.ts` (`new`); read path in the web app's request handler.
- **Dependencies:** REL-404, REL-501, REL-407.
- **Acceptance:**
  - [ ] A flag change takes effect without a deploy.
  - [ ] A change requires an incident or a reason.
  - [ ] A killed feature shows a stated message.
  - [ ] Flags on for 30 days are listed for removal.
- **Test plan:** unit tests for the flag read path and the reason requirement; a staging check recorded in the release checklist; a test that the removal list uses the 30 day rule.
- **Sources:** our design; the flag and release relationship restates REL-404 in this folder, and the update channels in `docs/updates.md` were read in the repo.
- **Baseline:** `[x]` `validateFlagChange`, `flagsDueForRemoval`, `flagAfterIncidentClose` in `packages/core/src/incident-response`. `[ ]` no console or per-request flag read exists.
- **Arabic and RTL:** The unavailable message is translated; the console is English only.

### REL-507 Restore request and what the user is told

- **Parent / sub-features:** REL-505, REL-601. Children none.
- **What it does:** When a user asks for lost data back, there is one path: the request, what can be restored, what cannot, and an honest answer either way.
- **Rules and edge cases:**
  - 1. The request is a support report with a category, so it carries the case reference from REL-503.
  - 2. What can be restored depends on the backup window, and the reply states the window it checked rather than promising a restore.
  - 3. A restore is done into the user's account as it stands, and anything created after the backup point is kept, not overwritten.
  - 4. Restored items carry a marker so the user can tell them from their own later work.
  - 5. A restore that is not possible is answered with what was checked and what is not recoverable, in one message, not a maybe.
  - 6. Every restore is recorded with the backup point used, the counts and the actor, and the user is told the same counts.
  - 7. A restore never touches another user's rows, and the restore job runs with the same ownership checks as a normal write.
  - 8. The backup schedule itself is not implemented in the repo, so this entry's window is marked unverified until a backup job exists and its window is read.
- **Data:** `restore_requests` (`new`): id, report_id, backup_point, state, item_counts (jsonb), created_at.
- **API and events:** `POST /api/admin/restores`. Events: `restore.requested`, `restore.completed`, `restore.refused` (`new`).
- **UI:** internal console, with the reply composed there and sent as a support message.
- **Repo placement:** `packages/core/src/support/restore.ts` (`new`), job in `apps/worker/src/restore.ts` (`new`).
- **Dependencies:** REL-503, REL-601, SOC-606.
- **Acceptance:**
  - [ ] The reply states the backup window that was checked.
  - [ ] Restored items are marked and later work is kept.
  - [ ] A refusal states what is not recoverable.
  - [ ] The recorded counts equal the counts told to the user.
- **Test plan:** unit tests for the merge rule and the marker; a test that a restore cannot write another user's rows; a test that the recorded and told counts come from one value.
- **Sources:** our design; no backup job exists in the repo, so the window and the recovery point objective are marked unverified.
- **Baseline:** `[x]` `restoreAnswer` and `planRestore` in `packages/core/src/incident-response`. `[ ]` no restore job exists, and the backup window stays unverified.
- **Arabic and RTL:** The reply is written in the user's language; counts use locale digits; the marker label is translated.

### REL-508 Support access to a user's data, with consent and an audit line

- **Parent / sub-features:** REL-504, REL-507. Children none.
- **What it does:** Support can look at a user's data only with the user's permission for a stated purpose and a stated time, and every look is recorded, because support access is the easiest way to leak a user's work.
- **Rules and edge cases:**
  - 1. Support sees a user's data only after the user grants access for a purpose, and the grant names the purpose and a window of at most 72 hours (`proposal`).
  - 2. The grant is given in the app, in one screen that says what support will see, and it can be revoked at any time.
  - 3. Without a grant, support sees account level facts only: created at, plan, app version, and the report the user wrote.
  - 4. Every view under a grant is recorded with the actor, the grant, the record viewed and the time, and the user can see that record.
  - 5. The grant expires on its own and the expiry is visible to both sides.
  - 6. Card text and answers are never shown to support even under a grant; a grant covers account and progress facts, not study content, unless the user's report is specifically about a card and they choose to attach it.
  - 7. A grant cannot be created by support, only by the user, and support cannot extend it.
  - 8. The audit record is kept for one year and is readable by the user for the whole period.
- **Data:** `access_grants` (`new`): id, user_id, purpose, expires_at, revoked_at, created_at; `access_log` (`new`): grant_id, actor_id, record_kind, record_id, created_at.
- **API and events:** `POST /api/support/grants`, `DELETE /api/support/grants/:id`, `GET /api/support/grants/mine`. Events: `support.access_granted`, `support.record_viewed` (`new`).
- **UI:** grant screen for the user, and a grant banner in the internal console.
- **Repo placement:** `packages/core/src/support/access.ts` (`new`, one predicate that every support read calls).
- **Dependencies:** SOC-605, SOC-606, REL-503, REL-101.
- **Acceptance:**
  - [ ] A support read without a live grant returns only account level facts.
  - [ ] Every view under a grant writes an audit row.
  - [ ] The grant expires on its own and cannot be extended by support.
  - [ ] Card text is never returned to a support view.
- **Test plan:** a matrix test of support read against grant states (none, live, expired, revoked); a test that a card body is filtered from the support response; a test that the user can read their own access log.
- **Sources:** our design; the consent shape follows SOC-605 in this spec and the audit rule follows REL-101.
- **Baseline:** `[x]` `createGrant`, `grantActive`, `supportMayView`, `extendGrant` in `packages/core/src/incident-response`. `[ ]` no grant screen, audit table or support console exists.
- **Arabic and RTL:** The grant screen reads right to left and states the purpose in the user's language; the access log reads right to left with times in locale digits.
