# 22.13 Support tooling and access review

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-101..108 and REL-501..508. Grounded in `apps/web/src/lib/telemetry.ts` (`CrashReportPayload`, `sanitizeString`, `sanitizeContext`, 60 second dedupe), `apps/worker/src/telemetry.ts`, the doctor surface in `packages/core/src/doctor.ts` (`LEECH_LAPSE_THRESHOLD` 8, `diagnoseDeck`, `applyDoctorAction`), and the incident entries REL-501..508 in this folder. There is no support inbox, no ticket table and no admin console in the repo; every entry below says which part is new. Support never sees a password, never reads a card, and never acts on an account without a recorded reason.

### REL-1501 A support inbox that is separate from the product database

- **Parent / sub-features:** REL-501, area 22. Children REL-1502 (diagnostics), REL-1504 (audit review).
- **What it does:** Support requests arrive in one place with a stated retention, and the inbox holds no learner content beyond what the person chose to send.
- **Rules and edge cases:**
  - 1. A request carries the sender's account, the message text, an optional attachment, and the app version reported by the client; nothing else is attached automatically.
  - 2. The inbox is a separate store from the product database, and support staff read it through the support tool only.
  - 3. Retention is stated to the sender when the request is filed (`proposal`: 12 months), and the same window applies to attachments.
  - 4. An attachment is scanned for type and size before it is stored, and a refused attachment tells the sender why.
  - 5. A request from an account that is deleted before it is answered is closed and its text is deleted on the account's deletion window.
  - 6. A request never includes a diagnostics bundle unless the person attached it through the consent flow in REL-1502.
  - 7. Requests are de-duplicated by sender and subject within a short window, so a double submit does not create two tickets.
  - 8. The inbox has no field for a password, a card number or a one-time code, and a message containing a card-like number is flagged for the sender to remove rather than stored.
- **Data:** `support_tickets` (`new`): id, account_id, body, attachment_ref, app_version, created_at, closed_at.
- **API and events:** `POST /api/support/tickets`, `POST /api/support/tickets/:id/close`. Events: `support.ticket.opened`, `support.ticket.closed` (`new`).
- **UI:** help form in the app, inbox list in the support tool.
- **Repo placement:** `packages/core/src/support/tickets.ts` (`new`), page `apps/web/app/help/page.tsx` (`new`).
- **Dependencies:** REL-501, REL-604.
- **Acceptance:**
  - [ ] A ticket carries no diagnostics unless the sender attached one with consent.
  - [ ] Retention is stated at filing and applied to attachments.
  - [ ] A double submit creates one ticket.
  - [ ] A card-like number is flagged, not stored.
- **Test plan:** a payload test asserting the field list; a dedupe test; a retention test with a fake clock.
- **Sources:** our design; there is no support table in `packages/db/src/schema.ts`, and the telemetry payload shape is read from `apps/web/src/lib/telemetry.ts`.
- **Baseline:** `[ ]` no support inbox of any kind.
- **Arabic and RTL:** The help form and the inbox mirror; the app version string and any attachment name stay left-to-right.

### REL-1502 Reading a diagnostics bundle only with the person's consent

- **Parent / sub-features:** REL-1501, REL-103.
- **What it does:** A diagnostics bundle is produced on the person's device, shown to them before sending, and only then attached to a request.
- **Rules and edge cases:**
  - 1. The bundle is built from the existing crash payload shape (`CrashReportPayload` in `apps/web/src/lib/telemetry.ts`) plus the doctor result (`diagnoseDeck`), and it is shown in full before sending.
  - 2. The bundle excludes note text, card content, answer history, email addresses and the account id; the preview says so in one line.
  - 3. Strings pass through `sanitizeString` and context through `sanitizeContext`, so a path or a token in an error message is not carried.
  - 4. Sending is a separate action from creating the bundle, and cancelling leaves nothing stored.
  - 5. A bundle attached to a ticket is readable only through the support tool and only for the ticket's retention window.
  - 6. Support cannot pull a bundle from a device; it can only read one the person sent.
  - 7. A second bundle for the same ticket is stored as a second attachment with its own time, never merged.
  - 8. The bundle states the app version, the platform and the time it was built, and nothing that identifies the person beyond the ticket they attached it to.
- **Data:** the bundle is an attachment on `support_tickets` (`new`); no new table.
- **API and events:** `POST /api/support/diagnostics/preview`, `POST /api/support/tickets/:id/attachments`. Events: `support.diagnostics.sent` (`new`).
- **UI:** diagnostics preview sheet with a send button.
- **Repo placement:** Real: `buildDiagnosticsBundle`, `findContentLeaks` and `parseDiagnosticsBundle` in `packages/core/src/diagnostics/bundle.ts`. Not built: consent and who may read a bundle; nothing in that file or `index.ts` mentions either.
- **Dependencies:** REL-103, REL-1501.
- **Acceptance:**
  - [ ] The preview shows the bundle in full before sending.
  - [ ] The bundle carries no note text, card content or account id.
  - [ ] Cancelling stores nothing.
  - [ ] Support has no pull path to a device.
- **Test plan:** a bundle snapshot test asserting excluded keys; a test that sanitizers run on every string; a test that cancel writes no attachment.
- **Sources:** the payload shape, `sanitizeString`, `sanitizeContext` and the 60 second dedupe are read from `apps/web/src/lib/telemetry.ts`; the doctor result is read from `packages/core/src/doctor.ts`.
- **Baseline:** `[x]` crash reporting with sanitizers and dedupe exists. `[ ]` no bundle preview and no attachment path.
- **Arabic and RTL:** The preview sheet mirrors; the bundle body is monospaced and left-to-right even inside an RTL sheet, and the excluded-fields line is written in the interface language.

### REL-1503 What support may see, and the actions it may not take

- **Parent / sub-features:** REL-1501, SOC-506.
- **What it does:** The support role has a fixed, short list of readable fields and no ability to act on an account.
- **Rules and edge cases:**
  - 1. Support may read: account status, plan name, app version, ticket history, and the diagnostics bundle attached to the ticket being answered.
  - 2. Support may not read: note text, card content, answer history, grades, certificates, messages in rooms or groups, or any payment detail.
  - 3. Support may not change a password, an email address, a subscription, a grade or a certificate, and no such control exists in the tool.
  - 4. A change that needs to happen is requested by the person themselves through the normal surface, and support links to it rather than doing it.
  - 5. Support cannot sign in as a person and cannot issue a session for one.
  - 6. Every read of a ticket is recorded with the actor and the time; reads are not recorded per field.
  - 7. A support tool response for a forbidden field returns not-found rather than a permission error, so the field's existence is not confirmed.
  - 8. A support role is granted per person with an expiry date and is reviewed at the interval in REL-1508.
- **Data:** `support_access_log` (`new`): id, actor_id, ticket_id, action, at.
- **API and events:** `GET /api/support/tickets/:id` with the field allow-list applied. Events: `support.ticket.read` (`new`).
- **UI:** ticket view with a stated field list.
- **Repo placement:** `packages/core/src/support/authority.ts` (`new`).
- **Dependencies:** REL-1501, SOC-506, SOC-605.
- **Acceptance:**
  - [ ] The ticket view returns only allow-listed fields.
  - [ ] No account-changing control exists in the support tool.
  - [ ] Every ticket read writes a log row.
  - [ ] A forbidden field returns not-found.
- **Test plan:** a field allow-list test over every ticket endpoint; a test asserting no impersonation route exists; a log-write test.
- **Sources:** our design; the append-only actor record follows the moderation audit log in SOC-506, and the profile privacy rules are SOC-601..606.
- **Baseline:** `[ ]` no support role and no support tool.
- **Arabic and RTL:** The ticket view mirrors; account status values are shown as translated words, never as raw enum strings.

### REL-1504 Reviewing privileged actions after the fact

- **Parent / sub-features:** REL-1503, REL-501.
- **What it does:** A named person reviews privileged actions on a fixed cadence, and the review itself leaves a record.
- **Rules and edge cases:**
  - 1. The review covers support ticket reads, certificate revocations, moderation enforcement, and every use of break-glass access from REL-1505.
  - 2. The review runs monthly (`proposal`) over a fixed window, and the reviewer is named in the record.
  - 3. Each reviewed action is marked as expected or not expected, with a one-line note when it is not.
  - 4. An action marked not expected produces a follow-up item that must be closed, and the review is not complete while it is open.
  - 5. The review is read-only on the source logs; the reviewer cannot edit or delete a log row.
  - 6. A month with no privileged actions produces a review record that says so, rather than no record.
  - 7. The review result is kept for the retention window for security records (`proposal`: 24 months) and is readable by the same named reviewer group.
  - 8. A reviewer cannot review their own actions, and the tool refuses a window that would include them.
- **Data:** `access_reviews` (`new`): id, period_start, period_end, reviewer_id, completed_at, findings_json.
- **API and events:** `POST /api/security/reviews`, `PATCH /api/security/reviews/:id`. Events: `security.review.completed` (`new`).
- **UI:** review list with the action stream beside it.
- **Repo placement:** `packages/core/src/security/review.ts` (`new`).
- **Dependencies:** REL-1503, REL-1505, SOC-506.
- **Acceptance:**
  - [ ] The review covers the four named action classes.
  - [ ] A not-expected action blocks completion until closed.
  - [ ] A month with no actions still produces a record.
  - [ ] A reviewer cannot review their own actions.
- **Test plan:** a test that an open finding blocks completion; a test for the empty month; a self-review refusal test.
- **Sources:** our design; incident review is specified in REL-505, and the moderation log is SOC-506.
- **Baseline:** `[ ]` no access review exists.
- **Arabic and RTL:** The review list and the action stream mirror; timestamps use the reviewer's format with the zone named.

### REL-1505 Break-glass access and the record it leaves

- **Parent / sub-features:** REL-1504, REL-502.
- **What it does:** There is one narrow way to reach production data during an incident, it expires on its own, and it leaves a record that someone else reviews.
- **Rules and edge cases:**
  - 1. Break-glass access is requested with a reason and an incident reference, and it is granted for a fixed window (`proposal`: 4 hours) that cannot be extended without a new request.
  - 2. The grant is to one named person, not to a group.
  - 3. Read and write are separate grants, and a write grant needs a second approver.
  - 4. Every query or change made under the grant is recorded with the actor, the time and the statement text.
  - 5. The grant expires automatically, and an expired grant refuses further actions without any cleanup step.
  - 6. The person who approved cannot be the person who uses the grant.
  - 7. Every grant appears in the next access review from REL-1504, whatever the incident outcome.
  - 8. A grant that was requested and not used still leaves a record, marked unused.
- **Data:** `break_glass_grants` (`new`): id, actor_id, approver_id, incident_ref, reason, scope (`'read'` or `'write'`), granted_at, expires_at, used_at.
- **API and events:** `POST /api/security/break-glass`, `POST /api/security/break-glass/:id/approve`. Events: `security.breakglass.granted`, `security.breakglass.used` (`new`).
- **UI:** request form with reason and incident reference, plus an active grants list.
- **Repo placement:** `packages/core/src/security/break-glass.ts` (`new`).
- **Dependencies:** REL-1504, REL-502.
- **Acceptance:**
  - [ ] A grant is time-boxed and cannot be extended in place.
  - [ ] A write grant needs a second approver who is not the user.
  - [ ] Every action under a grant is recorded.
  - [ ] An unused grant still leaves a record.
- **Test plan:** a fake clock test for expiry; a separation-of-duty test; a test that every statement under a grant is logged.
- **Sources:** our design; the incident process is REL-501..508 in this folder, and the repo has no privileged-access path today.
- **Baseline:** `[ ]` no break-glass path and no record of one.
- **Arabic and RTL:** The request form mirrors; the incident reference and the statement text stay left-to-right.

### REL-1506 Support replies that do not assert facts they cannot check

- **Parent / sub-features:** REL-1501, REL-1503.
- **What it does:** Saved replies carry only what the support tool can verify, and a reply that would state a fact about a person is refused.
- **Rules and edge cases:**
  - 1. A saved reply is a template with named fields, and every field is filled from a tool value rather than typed from memory.
  - 2. A reply cannot state a grade, a certificate state, a payment amount or a subscription date, because the support tool does not read those fields; the composer refuses the placeholder.
  - 3. A reply may state: the account status, the app version, the ticket reference, the retention window, and the next step the person can take themselves.
  - 4. A free-text reply is allowed, and it carries the same warning when it names a fact class the tool cannot verify.
  - 5. Every reply shows the sender's name as a person, and the app states that the reply came from support rather than from the product.
  - 6. A reply that promises a fix or a date requires a linked incident or change item, and the composer refuses to send without one.
  - 7. Replies are stored with the ticket and deleted on the same window.
  - 8. A reply is never sent automatically; a person sends every message.
- **Data:** `support_replies` (`new`): ticket_id, actor_id, body, template_id, sent_at.
- **API and events:** `POST /api/support/tickets/:id/replies`. Events: `support.reply.sent` (`new`).
- **UI:** composer with template picker and the unverifiable-fact warning.
- **Repo placement:** `packages/core/src/support/replies.ts` (`new`).
- **Dependencies:** REL-1501, REL-1503.
- **Acceptance:**
  - [ ] A reply cannot state a grade, certificate, payment or subscription fact.
  - [ ] A promise of a fix requires a linked item.
  - [ ] Every reply is sent by a person.
  - [ ] Replies are deleted with the ticket.
- **Test plan:** a composer test refusing each forbidden fact class; a test that a promise without a link is refused; a retention test.
- **Sources:** our design; the field allow-list is REL-1503 and the retention rule is REL-1501.
- **Baseline:** `[ ]` no reply composer and no templates.
- **Arabic and RTL:** Templates exist in both languages and are not machine-translated at send time; the warning line mirrors.

### REL-1507 Closing a ticket, and the follow-up window after it

- **Parent / sub-features:** REL-1501, REL-1506.
- **What it does:** A ticket closes with a stated reason, and the person can reopen it inside a short window instead of filing a new one.
- **Rules and edge cases:**
  - 1. Closing requires a reason from a fixed list (`proposal`: answered, no response, duplicate, out of scope) and a free-text note for the internal record.
  - 2. The person is told the ticket is closed and given the reopen window (`proposal`: 14 days).
  - 3. A reply inside the window reopens the same ticket and keeps its history.
  - 4. After the window, a reply creates a new ticket that references the earlier one for the support reader, and the person sees the reference.
  - 5. A ticket closed for no response states how long support waited, and the wait is a real elapsed time.
  - 6. Closing does not delete anything; deletion follows the retention window from REL-1501.
  - 7. A reopened ticket keeps its original open time, so a report of time to answer can be computed without guessing.
  - 8. A ticket cannot be closed by the person who opened it and then reopened by support on their behalf; only the person reopens.
- **Data:** `support_tickets.closed_at`, `close_reason` (`new` columns); `support_tickets.reopened_at` (`new`).
- **API and events:** `POST /api/support/tickets/:id/reopen`. Events: `support.ticket.reopened` (`new`).
- **UI:** closed state with a reply box inside the window.
- **Repo placement:** `packages/core/src/support/tickets.ts` (`new`).
- **Dependencies:** REL-1501, REL-1506.
- **Acceptance:**
  - [ ] Closing requires a reason from the list.
  - [ ] A reply inside the window reopens the same ticket.
  - [ ] After the window a reply creates a linked new ticket.
  - [ ] The original open time survives a reopen.
- **Test plan:** a fake clock test across the window boundary; a test that reopen keeps the history; a test for the linked new ticket.
- **Sources:** our design; retention is REL-1501 and the reply path is REL-1506.
- **Baseline:** `[ ]` no close reason and no reopen path.
- **Arabic and RTL:** The closed state and the window notice mirror; the elapsed wait is written in days and hours in the user's language.

### REL-1508 The quarterly access review for support and admin roles

- **Parent / sub-features:** REL-1504, REL-1503.
- **What it does:** Every support and admin role is re-confirmed on a fixed cadence, and a role nobody confirms is removed rather than left standing.
- **Rules and edge cases:**
  - 1. The review runs quarterly (`proposal`) and lists every person holding a support, security or admin role, with the grant date and expiry.
  - 2. Each role is marked keep or remove by the role owner, and the decision is recorded with the reviewer and the time.
  - 3. A role not marked by the deadline is removed automatically, and the removal is recorded with the deadline as the reason.
  - 4. Removal takes effect within one hour and the person is told their access ended.
  - 5. The review covers roles granted through any path, including break-glass grants that were converted into a standing role.
  - 6. A person holding two roles is reviewed once per role, so a keep on one does not keep the other.
  - 7. The review result is kept for the security record retention window and is readable by the named reviewer group only.
  - 8. The review cannot be completed while any role is unmarked and before the deadline, and the tool says which roles are outstanding.
- **Data:** `role_reviews` (`new`): id, period_start, period_end, role_id, holder_id, decision, decided_by, decided_at.
- **API and events:** `POST /api/security/role-reviews`, `PATCH /api/security/role-reviews/:id`. Events: `security.role.reviewed`, `security.role.removed` (`new`).
- **UI:** role review table with a deadline and per-row decisions.
- **Repo placement:** `packages/core/src/security/role-review.ts` (`new`).
- **Dependencies:** REL-1504, REL-1505.
- **Acceptance:**
  - [ ] Every role holder appears once per role.
  - [ ] An unmarked role is removed at the deadline and the reason is recorded.
  - [ ] Two roles for one person are decided separately.
  - [ ] Completion is refused while a role is unmarked.
- **Test plan:** a fake clock test for the deadline removal; a test for the two-role case; a completion refusal test.
- **Sources:** our design; the review record follows REL-1504 and the grants are REL-1505.
- **Baseline:** `[ ]` no role review and no role inventory.
- **Arabic and RTL:** The review table mirrors; role names are shown in the interface language and the deadline uses the reviewer's date format.
