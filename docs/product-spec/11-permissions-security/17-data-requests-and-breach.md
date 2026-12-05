# 11.17 Data subject requests and breach notice

**Status:** reachable - `packages/core/src/privacy/incidents.ts` exists and the import graph reaches it; `packages/core/tests/incidents-leak.test.ts` imports it; not driven in a browser.

People ask for their data, ask for it to be fixed, and sometimes have to be told it leaked. These entries set the mechanics so an answer is possible on a deadline.

### PRM-210 Request intake and identity

- **Parent / sub-features:** children PRM-211 (access), PRM-215 (timeline), PRM-216 (agents)
- **What it does:** A data request enters through one route, is tied to a verified account, and is answered without the requester having to prove who they are a second time.
- **Rules and edge cases:**
  - 1. Intake is a form in settings and a documented address, and both create the same record type.
  - 2. Identity is established by the signed-in session plus a re-authentication step for the sensitive parts, not by asking for an identity document.
  - 3. A request that arrives by email from an address that does not match the account is held and answered with a request to use the signed-in form, without confirming whether the account exists.
  - 4. Every request gets an id and a status, and the person can see the status in settings.
  - 5. A request covers the account and every workspace membership, and the record lists the workspaces so the scope is explicit.
  - 6. A duplicate request within 30 days is merged into the open one rather than starting a second clock.
- **Data:** `data_requests` (new): `id`, `person_id`, `kind`, `status`, `created_at`, `due_at`, `closed_at`, `scope_workspace_ids`.
- **API and events:** `POST /api/privacy/requests`, `GET /api/privacy/requests/:id`; audit `privacy.request_opened`.
- **UI:** The form, the status row, and the re-authentication prompt.
- **Repo placement:** `apps/web/src/app/(settings)/privacy/` (new), `packages/core/src/privacy/requests.ts` (new).
- **Dependencies:** PRM-055, PRM-059, PRM-075.
- **Acceptance:**
  - [ ] One intake path with one record type.
  - [ ] Session plus re-authentication, no document upload.
  - [ ] Mismatched email is held without confirming existence.
  - [ ] Status is visible to the person.
  - [ ] Scope lists workspaces.
  - [ ] Duplicates merge within 30 days.
- **Test plan:** integration test per rule, manual script (submit a request and read the status).
- **Sources:** our design.
- **Baseline:** `[ ]` no request record.
- **Arabic and RTL:** The form is Arabic and the status labels are three fixed words.

### PRM-211 What an access request returns

- **Parent / sub-features:** children PRM-211.1 (contents), PRM-211.2 (exclusions), PRM-211.3 (format)
- **What it does:** An access request returns the person's own data as a structured archive, and it does not return other people's content that happens to mention them.
- **Rules and edge cases:**
  - 1. Contents: profile, settings, memberships and roles, their own content, their comments and mentions of them, their audit events as actor, their vault items (encrypted as stored), and their notification records.
  - 2. Excluded: other people's content, other people's comments, workspace policies with reasons attached to another person, and security signals about other accounts.
  - 3. Mentions of the person appear with the mentioning text only where the person could already read that item.
  - 4. The archive is a zip of JSON files with one file per kind and a manifest naming counts and the generation time.
  - 5. Vault items are included as ciphertext plus their envelope metadata, since the service cannot decrypt them, and the manifest says so.
  - 6. The archive is available for 7 days through a signed link and then deleted.
- **Data:** `data_requests`, generated archive files.
- **API and events:** `POST /api/privacy/requests/:id/generate`; audit `privacy.archive_ready`.
- **UI:** The download link with its expiry.
- **Repo placement:** `packages/core/src/privacy/archive.ts` (new), `apps/web/src/app/(settings)/privacy/`.
- **Dependencies:** PRM-210, PRM-055, PRM-052.
- **Acceptance:**
  - [ ] Seven kinds of data are included.
  - [ ] Four exclusions are applied.
  - [ ] Mentions respect existing access.
  - [ ] The archive has a manifest with counts.
  - [ ] Vault items are ciphertext and the manifest says so.
  - [ ] The link lasts 7 days.
- **Test plan:** integration test with a two-person fixture, manual script (generate and inspect an archive).
- **Sources:** our design.
- **Baseline:** `[ ]` no archive generator.
- **Arabic and RTL:** The manifest carries Arabic labels and the data keeps its own direction.

### PRM-212 Fixing wrong profile data

- **Parent / sub-features:** children PRM-212.1 (self-serve), PRM-212.2 (not self-serve), PRM-212.3 (record)
- **What it does:** A person can correct their own profile fields directly, and anything not self-serve is corrected through the request route with a recorded outcome.
- **Rules and edge cases:**
  - 1. Self-serve: display name, avatar, locale, timezone, notification preferences.
  - 2. Not self-serve: an audit event's actor, a comment's authorship, a message already sent, and a workspace policy value.
  - 3. A correction to an audit event is refused with the reason that the log is append-only (PRM-040), and the refusal names the mechanism that covers the case, which is a corrective note appended as a new event.
  - 4. A correction request that is refused still gets a written outcome and a reason.
  - 5. Every correction and refusal is recorded against the request id.
  - 6. A name change does not rewrite historical attribution, and the profile shows the current name with past names available in the account history.
- **Data:** `data_requests` with kind `rectification`; profile tables.
- **API and events:** profile routes for self-serve fields; audit `profile.updated`.
- **UI:** Editable fields and a request form for the rest.
- **Repo placement:** `apps/web/src/app/(settings)/profile/`, `packages/core/src/privacy/requests.ts`.
- **Dependencies:** PRM-210, PRM-040, PRM-044.
- **Acceptance:**
  - [ ] Five self-serve fields.
  - [ ] Four non-self-serve cases.
  - [ ] Audit correction is refused with the alternative named.
  - [ ] Refusals get a written reason.
  - [ ] Every outcome is recorded.
  - [ ] Past names are kept in the account history.
- **Test plan:** integration test per case, manual script (request a correction to an audit event).
- **Sources:** our design.
- **Baseline:** `[ ]` no rectification path.
- **Arabic and RTL:** The refusal sentence is Arabic and names the append-only rule in plain words.

### PRM-213 Restricting processing while a request is open

- **Parent / sub-features:** children PRM-213.1 (effect), PRM-213.2 (exceptions), PRM-213.3 (end)
- **What it does:** A person can ask for processing to be restricted, which stops new automated use of their data while keeping the data readable to them.
- **Rules and edge cases:**
  - 1. Restricted means: no analytics events attributed to the person, no digests, no recommendations, and no new AI requests that include their content.
  - 2. It does not stop: ordinary collaboration, audit logging, security signals, or billing.
  - 3. Content already shared with a workspace stays visible, because restriction is about processing and not about revoking other people's copies.
  - 4. The restriction is a flag on the account with a start time and a reason, and the person can lift it themselves.
  - 5. Restriction ends automatically when the request closes, unless the person asks to keep it, which is offered in the closing message.
  - 6. Every automated job that reads person data checks the flag, and a test asserts that the analytics job skips restricted accounts.
- **Data:** `accounts.processing_restricted_at` (new column), `processing_restrictions` (new): `person_id`, `reason`, `started_at`, `ended_at`.
- **API and events:** `POST /api/privacy/restrict`; audit `privacy.restricted`.
- **UI:** A toggle in privacy settings with the four effects listed.
- **Repo placement:** `apps/web/src/app/(settings)/privacy/`, `packages/core/src/privacy/restrict.ts` (new).
- **Dependencies:** PRM-210, PRM-056, PRM-057.
- **Acceptance:**
  - [ ] Four things stop.
  - [ ] Four things continue.
  - [ ] Existing shares are unaffected.
  - [ ] The person can lift it.
  - [ ] It ends with the request unless kept.
  - [ ] Jobs check the flag and the test exists.
- **Test plan:** the analytics skip test, manual script (restrict and check a digest does not arrive).
- **Sources:** our design.
- **Baseline:** `[ ]` no restriction flag.
- **Arabic and RTL:** The four effects are four short Arabic lines, each starting with a verb.

### PRM-214 Portability format

- **Parent / sub-features:** children PRM-214.1 (format), PRM-214.2 (content fidelity), PRM-214.3 (limits)
- **What it does:** Exported content is machine readable with a documented schema, and the schema is versioned so an importer can rely on it.
- **Rules and edge cases:**
  - 1. Format: JSON per kind with a `schema_version`, plus Markdown for page bodies so a person can read them without a tool.
  - 2. Databases export as rows with column definitions, and decks as slide blocks with their order, not as images.
  - 3. Attachments are included as files with their original names and a manifest mapping them to items.
  - 4. The schema version is documented in the repo and changes only with a migration note.
  - 5. An export larger than 2 GB (`proposal`) is split into numbered parts, and the manifest names the parts.
  - 6. The export never includes another person's private content, and a comment from another person appears only where the exporter could read it.
- **Data:** archive files.
- **API and events:** the generate route from PRM-211.
- **UI:** The download list with part numbers.
- **Repo placement:** `docs/product-spec/` schema note, `packages/core/src/privacy/archive.ts`.
- **Dependencies:** PRM-211, PRM-055.
- **Acceptance:**
  - [ ] JSON with a schema version plus Markdown bodies.
  - [ ] Databases and decks export as data.
  - [ ] Attachments keep names and a manifest.
  - [ ] The schema is documented and versioned.
  - [ ] Large exports split with a manifest.
  - [ ] No other person's private content.
- **Test plan:** round-trip test with a fixture workspace, manual script (open an export without our tools).
- **Sources:** our design.
- **Baseline:** `[ ]` no documented export schema.
- **Arabic and RTL:** Bodies keep their own direction in Markdown; the manifest is Arabic labelled with Latin field names.

### PRM-215 Response timeline

- **Parent / sub-features:** children PRM-215.1 (clock), PRM-215.2 (extension), PRM-215.3 (silence)
- **What it does:** Every request has a due date, an extension is announced before the date passes, and a missed date is visible on the request.
- **Rules and edge cases:**
  - 1. The default due date is 30 days from intake (`proposal`), recorded on the row.
  - 2. An extension of up to 60 further days is allowed once, and the person is told before the original due date with the reason in plain words.
  - 3. The status shows `due`, `extended` or `overdue`, and an overdue request appears on an internal list.
  - 4. A request that cannot be completed is closed with a written reason, which counts as an answer.
  - 5. The clock pauses only while waiting on the requester, and the pause is recorded with its reason and duration.
  - 6. A daily job recomputes statuses and alerts on the first day a request becomes overdue.
- **Data:** `data_requests.due_at`, `extended_until`, `paused_ms`.
- **API and events:** the daily job; audit `privacy.request_extended`, `privacy.request_closed`.
- **UI:** The status row with the date and the extension notice.
- **Repo placement:** `packages/core/src/privacy/requests.ts`, `apps/web/src/app/(settings)/privacy/`.
- **Dependencies:** PRM-210, PRM-211.
- **Acceptance:**
  - [ ] The default is 30 days.
  - [ ] One extension of up to 60 days, announced early.
  - [ ] Three statuses including overdue.
  - [ ] A refusal with a reason counts as an answer.
  - [ ] Pauses are recorded.
  - [ ] The job alerts on the first overdue day.
- **Test plan:** unit test on the date math with a paused request, manual script (force a due date into the past).
- **Sources:** our design.
- **Baseline:** `[ ]` no due dates.
- **Arabic and RTL:** The extension notice is Arabic and gives the new date with the app's digit style.

### PRM-216 Requests from an authorized agent

- **Parent / sub-features:** children PRM-216.1 (proof), PRM-216.2 (scope), PRM-216.3 (refusal)
- **What it does:** Someone acting for a person can submit a request only with written authority the person can see, and the person is told about it.
- **Rules and edge cases:**
  - 1. Authority is a signed statement uploaded by the agent and confirmed by the person through a link sent to their own address.
  - 2. The person can see the agent's name, the scope and the expiry, and can revoke it in one action.
  - 3. An agent request cannot include deletion, since deletion needs the person's own confirmation.
  - 4. The confirmation link expires in 7 days, and an unconfirmed request is closed after that with a notice to the agent.
  - 5. A revoked authority stops an open request from producing an archive, and the agent is told.
  - 6. The record names the agent, the authority and every action taken under it.
- **Data:** `agent_authorities` (new): `id`, `person_id`, `agent_name`, `agent_contact`, `scope`, `confirmed_at`, `expires_at`, `revoked_at`.
- **API and events:** `POST /api/privacy/agents`; audit `privacy.agent_authorized`.
- **UI:** The authority card in the person's privacy settings with a revoke action.
- **Repo placement:** `apps/web/src/app/(settings)/privacy/`, `packages/core/src/privacy/agents.ts` (new).
- **Dependencies:** PRM-210, PRM-054, PRM-075.
- **Acceptance:**
  - [ ] Confirmation comes from the person's own address.
  - [ ] The person sees and can revoke the authority.
  - [ ] Deletion is excluded.
  - [ ] The link expires in 7 days.
  - [ ] Revocation stops an open request.
  - [ ] The record names the agent and the authority.
- **Test plan:** integration test on revocation mid-request, manual script (confirm an agent authority).
- **Sources:** our design.
- **Baseline:** `[ ]` no agent path.
- **Arabic and RTL:** The authority card is Arabic and shows the agent name as provided.

### PRM-217 Subprocessors and change notice

- **Parent / sub-features:** children PRM-217.1 (list), PRM-217.2 (notice), PRM-217.3 (objection)
- **What it does:** Every service that can touch user data is listed with what it receives, and a change is announced before it takes effect.
- **Rules and edge cases:**
  - 1. The list names each service, its purpose, the data categories it receives and the region.
  - 2. The list is public and versioned, and each version has a date.
  - 3. A new subprocessor is announced at least 30 days (`proposal`) before use, to workspace owners and on the public page.
  - 4. An owner can object through a documented route, and an objection is answered in writing before the change takes effect.
  - 5. The list matches the third-party network calls in PRM-057, and a test asserts that every listed call has a row here.
  - 6. Removing a subprocessor is recorded the same way as adding one.
- **Data:** the list in this entry and a public page.
- **API and events:** none.
- **UI:** The public list page.
- **Repo placement:** `docs/product-spec/11-permissions-security/17-data-requests-and-breach.md`, public page.
- **Dependencies:** PRM-057, PRM-059, PRM-118.
- **Acceptance:**
  - [ ] Each row names service, purpose, data and region.
  - [ ] The list is versioned with dates.
  - [ ] 30 day notice before use.
  - [ ] Objections get a written answer.
  - [ ] The list matches the network call list and the test exists.
  - [ ] Removals are recorded.
- **Test plan:** the cross-list test in CI, manual script (read the public page).
- **Sources:** our design.
- **Baseline:** `[ ]` no subprocessor list.
- **Arabic and RTL:** The public list is Arabic with service names in Latin script.

### PRM-218 Telling members about a breach

- **Parent / sub-features:** children PRM-218.1 (when), PRM-218.2 (content), PRM-218.3 (channel)
- **What it does:** A confirmed breach that affects workspace content produces one notice to affected owners and members, written in plain words, without waiting for a full report.
- **Rules and edge cases:**
  - 1. The notice goes out when a breach is confirmed to have affected content or credentials, within 72 hours of confirmation (`proposal`).
  - 2. It states what happened, what data was affected, what the person must do, and when the next update comes.
  - 3. It does not name the attacker, speculate about cause, or include a legal conclusion.
  - 4. It is delivered in-app and by email to every affected person, and a copy is posted on the status page.
  - 5. The next update has a date, and a missed update date is itself announced with a new date.
  - 6. The notice is reviewed by two people before sending, and the review is recorded with the notice.
- **Data:** `incidents` (new): `id`, `confirmed_at`, `affected_scope`, `notices_sent_at`, `next_update_at`.
- **API and events:** an incident console route; audit `incident.confirmed`, `incident.notice_sent`.
- **UI:** The in-app notice and the status page entry.
- **Repo placement:** `apps/web/src/app/(admin)/incidents/` (new), `packages/core/src/privacy/incidents.ts` (new).
- **Dependencies:** PRM-118, PRM-059, PRM-182.
- **Acceptance:**
  - [ ] The 72 hour target from confirmation.
  - [ ] Four required statements.
  - [ ] No attacker naming, speculation or legal conclusion.
  - [ ] In-app, email and status page.
  - [ ] A missed update date is announced.
  - [ ] Two reviewers are recorded.
- **Test plan:** tabletop exercise with a fixture incident, manual script (send a test notice to an internal list).
- **Sources:** our design.
- **Baseline:** `[ ]` no incident console.
- **Arabic and RTL:** The notice is authored in Arabic first, with the English version as a translation of the same four statements.

### PRM-219 Keeping the request record

- **Parent / sub-features:** children PRM-219.1 (fields), PRM-219.2 (retention), PRM-219.3 (readers)
- **What it does:** Every data request leaves a record that shows what was asked, what was done and when, and the record outlives the request by a fixed period.
- **Rules and edge cases:**
  - 1. Fields: request id, kind, person id, opened, due, extended, closed, outcome, actions taken with timestamps, and the archive id when one was produced.
  - 2. The record holds no content from the archive itself.
  - 3. It is kept for 3 years after closing (`proposal`), because the point is to prove the request was handled.
  - 4. Readers are the person, and the privacy role; a workspace admin cannot read it.
  - 5. The record survives deletion of the account, with the person id replaced by a hash so it is not a profile.
  - 6. A yearly count by kind and outcome is produced from these records and published in the transparency note.
- **Data:** `data_requests`, `request_actions` (new): `request_id`, `action`, `at`, `actor`.
- **API and events:** `GET /api/privacy/requests/:id` for the person; an internal export for the privacy role.
- **UI:** The person's request detail view.
- **Repo placement:** `packages/core/src/privacy/requests.ts`, `apps/web/src/app/(settings)/privacy/`.
- **Dependencies:** PRM-210, PRM-215, PRM-054.
- **Acceptance:**
  - [ ] Eight fields per record.
  - [ ] No archive content is stored.
  - [ ] Retention is 3 years after closing.
  - [ ] Two reader groups only.
  - [ ] The person id is hashed after account deletion.
  - [ ] The yearly counts are published.
- **Test plan:** integration test on the hashed id after deletion, manual script (read the detail view).
- **Sources:** our design.
- **Baseline:** `[ ]` no request records.
- **Arabic and RTL:** The detail view is Arabic and shows action names as fixed labels.
