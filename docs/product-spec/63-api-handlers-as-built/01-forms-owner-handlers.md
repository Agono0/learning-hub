# 63.1 Forms owner-side handlers (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at `main` ada9df660bd5523b1b1ab20bf23e788acc38651b (spec branch tip read for dedupe: 10538ec). Template: `../00-entry-template.md`. Grounded in the handler sources under `apps/web/src/server/handlers/forms/` (21 route files plus `guard.ts`, 1013 lines read in full) and the shims under `apps/web/app/api/forms/` (23 route files, thin re-exports). Folder 14 owns the form model and the FFM, FRS and FRS ids cited here; folder 54 owns the three public `/api/f/:publicId` routes; folder 50 owns two of these routes already, `POST/DELETE /api/forms/:id/fields` and `GET/PATCH /api/forms/submission/:token` (FHD-101, FHD-102), which are cross-referenced and not restated. These entries record what the owner-side handlers do today.

Reading, not running: every claim comes from reading the code. Anything only a run can settle, and every bug candidate, is `[unverified]` and is a note for review, not a finding.

### FRH-101 The form collection: list by database and create

- **Parent / sub-features:** FRH (forms owner-side handlers as built). Children FRH-102 to FRH-113. Contract: FFM-001.
- **What it does:** `GET /api/forms?databaseId=` lists the forms attached to one database for the view menu, and `POST /api/forms` creates a form bound to exactly one database.
- **Rules and edge cases:**
  1. The GET query needs `databaseId` (trimmed, 1 to 200 characters); a missing or blank value is a schema failure through `withRoute`, not a 404.
  2. The POST body is `{ databaseId, workspaceId, ownerId, title, description, timezone, properties }`: ids up to 200 characters, title 1 to 300 trimmed, description up to 5000 (default empty), timezone 1 to 60 (default `UTC`), and `properties` an array of at most 200 property snapshots `{ id, name, type, config, position, deletedAt }`.
  3. The property snapshot is stored inside `settings` on the created form, because the tree has no database property persistence yet; every later publish versions it, so a form keeps the property names and types it was built against.
  4. A create answers 201 with the stored form. There is no uniqueness rule on the title, so two forms with the same title can exist on one database.
  5. The route never checks that the database or workspace exists; the db layer takes the ids as given. `[unverified]` what a bad id produces downstream.
- **Data:** inserts one `forms` row with `settings = defaultFormSettings(timezone)` plus `properties`.
- **API and events:** `GET /api/forms`, `POST /api/forms`. No events.
- **UI:** the view menu list and the form builder; `FormFieldsEditor` and the builder supply the property snapshot.
- **Repo placement:** `apps/web/src/server/handlers/forms/route.ts`; shim `apps/web/app/api/forms/route.ts`; `packages/db` `listFormsByDatabase`, `createForm`; `packages/core/forms` `defaultFormSettings`.
- **Dependencies:** FFM-001, FFM-008, FRS-006 rule 5.
- **Acceptance:**
  - [ ] A create stores the property snapshot inside settings.
  - [ ] A blank `databaseId` on the GET is refused before any query.
  - [ ] Two forms with the same title are both created.
- **Test plan:** handler test for the create body limits and the stored snapshot; a GET case with a missing query.
- **Sources:** `forms/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** the title and description are stored as typed; the handler does no direction work; the property names travel byte for byte.

### FRH-102 One form: read, patch and delete

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-008, FFM-001 rule 7, FFM-006.
- **What it does:** `GET /api/forms/:id` returns the form plus its fields for the builder. `PATCH` edits the title, description, settings and the three closing rules. `DELETE` removes the form view only.
- **Rules and edge cases:**
  1. An unknown id answers 404 `{ error: 'Not found' }` through the shared `notFound`, the same body every unknown id gets.
  2. The PATCH schema is `{ title?, description?, settings?, closesAt?, maxResponses?, state? }` with `closesAt` an ISO datetime or null, `maxResponses` an integer of at least 1 or null, and `state` one of `published`, `closed`, `draft`.
  3. `settings` is merged over the stored settings (`{ ...form.settings, ...body.settings }`), so a patch can add a key but cannot remove one except by sending `null` inside the key's own value.
  4. A `redirectUrl` in settings is checked by `assertSafeRedirectUrl` before anything is written, and a refusal is a 400 with a code through `guardFormError`.
  5. When `uploads` is present in settings it is validated by a strict schema: `maxFileBytes` up to 15 MiB, `maxFiles` up to 25, `acceptedMimes` 1 to 20 strings, `dailyBytes` up to `DAILY_UPLOAD_CAP_BYTES`; `null` turns uploads off; a bad shape is 400 `invalid_settings` "The upload settings are not valid".
  6. A state change goes through `assertFormTransition`; closing sets `closedReason = 'switch'`; publishing clears `closedReason` and `maxResponses` and, when the stored `closesAt` is already past, clears it as well (`reopenSettings().staleDate`), so reopening never lands on a date that has gone.
  7. The PATCH answers the stored form, not the patch, so a client can read the merged settings without a second GET.
  8. `DELETE` answers `{ deleted: true, rowsDeleted: 0 }`: the confirmation the UI shows matches the code, which never deletes responses.
- **Data:** updates `forms`; the DELETE soft path is the db layer's.
- **API and events:** `GET`, `PATCH`, `DELETE /api/forms/:id`. No events.
- **UI:** the builder header and the closing-rule controls.
- **Repo placement:** `forms/[id]/route.ts`; `packages/core/forms` `assertFormTransition`, `reopenSettings`, `assertSafeRedirectUrl`, `DAILY_UPLOAD_CAP_BYTES`.
- **Dependencies:** FRS-008, FFM-006, FFM-001 rule 7.
- **Acceptance:**
  - [ ] Reopening a form with a past close date clears the date.
  - [ ] Closing sets the reason to `switch`.
  - [ ] An unsafe redirect URL is refused before the write.
  - [ ] Delete reports zero rows deleted.
- **Test plan:** handler tests for each transition, the upload settings shape and the redirect refusal.
- **Sources:** `forms/[id]/route.ts` (read in full).
- **Baseline:** `[x]` all three verbs ship.
- **Arabic and RTL:** the title and description are stored as typed; no direction work in the handler.

### FRH-103 Publish, copy and rotate the public link

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-001, FRS-005 rule 9, FFM-008, FFM-009 rule 7.
- **What it does:** Publishing writes a version and returns the public link; copying duplicates a form without its links or drafts; rotating replaces the public link so the old one stops at once.
- **Rules and edge cases:**
  1. Publish needs `{ actorId }` (1 to 200 trimmed). An unknown form is 404.
  2. Every field is checked by `fieldHealth` against the stored property snapshot; the ids that are not `ok` are collected, and a form in state `broken` or with any unhealthy field answers 400 `{ error: 'The form has broken fields', brokenFields }` and publishes nothing.
  3. On success the handler writes a version through `publishFormVersion(id, actorId)`, moves the form to `published` when it was not already, clears `closedReason`, and answers `{ publicId, state }`.
  4. Publishing an already published form still writes a new version, so the version list grows on every publish.
  5. Copy answers 201 with the copy from `copyForm(id)`; fields, labels, conditions and settings duplicate and the published link and drafts do not carry over.
  6. Rotate answers `{ publicId }` with the new link; the old link stops immediately because the lookup is by public id.
  7. Neither copy nor rotate takes a body, so there is no actor recorded for either action. `[unverified]` whether the log expects one.
- **Data:** inserts `form_versions`; updates `forms.state`, `closedReason`, `publicId`.
- **API and events:** `POST /api/forms/:id/publish`, `POST /api/forms/:id/copy`, `POST /api/forms/:id/rotate-link`. No events.
- **UI:** the builder's publish button, the copy action in the form list, the rotate action beside the link.
- **Repo placement:** `forms/[id]/publish/route.ts`, `forms/[id]/copy/route.ts`, `forms/[id]/rotate-link/route.ts`.
- **Dependencies:** FRS-001, FFM-008, FFM-009 rule 7, `fieldHealth`, `publishFormVersion`, `copyForm`, `rotateFormLink`.
- **Acceptance:**
  - [ ] A form with one unhealthy field is refused and lists that field id.
  - [ ] Publishing twice writes two versions.
  - [ ] A copy has no published link and no drafts.
  - [ ] The old link 404s after a rotate.
- **Test plan:** handler tests with a form whose property snapshot lost a property; a rotate test that reads the old public id afterwards.
- **Sources:** the three route files (read in full).
- **Baseline:** `[x]` all three ship.
- **Arabic and RTL:** field labels and the form title are copied as stored; the handler does no direction work.

### FRH-104 Field order and field edits

- **Parent / sub-features:** FRH-101. Children: none. Contract: FFM-002, FFM-004, FFM-005. Cross-ref: FHD-101 owns adding and removing a field.
- **What it does:** `POST /api/forms/:id/fields/order` sets the field order and `PATCH /api/forms/:id/fields/:fieldId` edits a field's label, help, required flag, read-only flag and rules.
- **Rules and edge cases:**
  1. The order body is `{ ids }`: up to 200 field ids, each 1 to 100 characters. The list must name every field of the form exactly once; a list that drops, repeats or invents an id answers 400 "The list must name every field of the form once" and changes nothing.
  2. A successful reorder answers the reloaded field list, so the client never has to guess the stored order.
  3. The field PATCH body is strict: only `label` (up to `FORM_LIMITS.labelChars`), `help` (up to `helpChars`), `required`, `readOnly` and `rules`. Any other key is refused, and so is an empty body (`empty_patch`, "Send at least one field property to change").
  4. The merged result is validated by `assertValidField`, so an edit can never store a field an add would refuse. The property link and the property type are not editable.
  5. A `visibleWhen` condition is validated against the form's own field order, with the edited field's rules substituted in its own place, so a field can only depend on fields before it.
  6. A field id that belongs to another form answers 404, because the handler checks `field.formId !== id`.
  7. Both routes answer the changed state rather than a bare ok.
- **Data:** updates `form_fields.position`, `label`, `help`, `required`, `read_only`, `rules`.
- **API and events:** `POST /api/forms/:id/fields/order`, `PATCH /api/forms/:id/fields/:fieldId`. No events.
- **UI:** the field editor's drag order and the per-field form.
- **Repo placement:** `forms/[id]/fields/order/route.ts`, `forms/[id]/fields/[fieldId]/route.ts`; `packages/core/forms` `assertValidField`, `assertValidCondition`, `FORM_LIMITS`.
- **Dependencies:** FFM-002, FFM-004, FFM-005, FHD-101.
- **Acceptance:**
  - [ ] A reorder that misses one id is refused and the order is unchanged.
  - [ ] An empty field patch is refused with `empty_patch`.
  - [ ] A condition on a later field is refused.
  - [ ] A field id from another form is 404.
- **Test plan:** handler tests for the three refusals and a valid condition; a cross-form id case.
- **Sources:** the two route files (read in full).
- **Baseline:** `[x]` both ship.
- **Arabic and RTL:** labels and help are stored as typed; the condition rule is order based, not direction based.

### FRH-105 The response inbox and per-response triage

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-002.
- **What it does:** `GET /api/forms/:id/responses` pages the response inbox; `PATCH /api/forms/:id/responses/:rowId` sets a response to new, read or archived; `DELETE` removes the response itself.
- **Rules and edge cases:**
  1. The inbox query is `{ status?: new|read|archived, cursor?: up to 300 characters, limit?: 1 to 200, default 50 }`, so paging is keyset and bounded.
  2. The answer is `listSubmissions(id, { status, cursor, limit })`, which carries the rows and the next cursor; the values travel with the submission and the labels come from the submission's form version on the client.
  3. The PATCH body is exactly `{ status }` from the same three values; the row id is the last path segment, and the answer is `{ status }` rather than the row.
  4. The DELETE removes the submission row and answers `{ deleted: true }`; the route header notes the response is the row, so the confirmation offers archive first.
  5. Neither verb checks that the row belongs to the form id in the path; the row id is applied directly, so a row id from another form is triaged as long as the path form exists. `[unverified]` whether the db layer scopes it.
- **Data:** reads `form_submissions`; updates `status`; deletes a row on DELETE.
- **API and events:** the three verbs above. No events.
- **UI:** the response inbox list and the row actions.
- **Repo placement:** `forms/[id]/responses/route.ts`, `forms/[id]/responses/[rowId]/route.ts`; `packages/db` `listSubmissions`, `setSubmissionStatus`, `deleteSubmission`.
- **Dependencies:** FRS-002 rules 2, 3, 5 and 10.
- **Acceptance:**
  - [ ] The limit is clamped to 200.
  - [ ] A status outside the three values is refused.
  - [ ] A cursor round trip returns the next page.
  - [ ] A row id from another form is refused. (Not implemented in the handler.)
- **Test plan:** handler test for the query bounds, a cursor round trip and a cross-form row id.
- **Sources:** the two route files (read in full).
- **Baseline:** `[x]` the inbox and triage ship; `[ ]` for cross-form scoping in the handler.
- **Arabic and RTL:** answer values are returned as submitted; the handler does no direction work.

### FRH-106 CSV export with a hard row cap

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-007, API-003.
- **What it does:** `GET /api/forms/:id/export.csv` builds the response file for one form, honouring an optional status filter and an optional version column.
- **Rules and edge cases:**
  1. The query is `{ status?: new|read|archived, includeVersion?: '0' | '1' }`.
  2. The handler pages the inbox with the same keyset query in pages of 200 until it reaches `MAX_EXPORT_ROWS` (10000) or the last page, so a huge form is capped rather than streamed and the cap is not announced in the file.
  3. The body is built by the shared core serializer, which supplies the BOM, RFC 4180 quoting and a stated multi-value separator; the field labels come from the current field list, not from each row's version.
  4. A status filter is named in the file through `filterNote` (`status=<value>`), and the file name carries it too: `form-<id>-responses-<status>.csv`, or `form-<id>-responses.csv` without a filter.
  5. `includeVersion=1` adds the version column; anything else omits it.
  6. The answer sets `content-type: text/csv; charset=utf-8` and `content-disposition: attachment`.
  7. Because labels come from the live field list, a response submitted against an older version with a renamed or deleted field is exported under the current label, or with an empty header when the field is gone. `[unverified]` for the deleted-field case until a file is generated.
- **Data:** reads `form_submissions`, `form_fields`.
- **API and events:** `GET /api/forms/:id/export.csv`. No events.
- **UI:** the export button in the inbox.
- **Repo placement:** `forms/[id]/export.csv/route.ts`; `packages/core/forms` `responsesToCsv`, `ExportRow`.
- **Dependencies:** FRS-007 rules 1 to 5.
- **Acceptance:**
  - [ ] The file name carries the status when one is set.
  - [ ] 10001 rows stop at 10000.
  - [ ] `includeVersion=1` adds the column and any other value does not.
  - [ ] A renamed field exports under its current label.
- **Test plan:** file comparison tests for each filter combination; a large form case for the cap.
- **Sources:** `forms/[id]/export.csv/route.ts` (read in full).
- **Baseline:** `[x]` the export ships; `[ ]` for version-accurate labels.
- **Arabic and RTL:** the BOM and the quoting come from core; Arabic answers are written as stored; the separator rule is stated in the file.

### FRH-107 The abuse panel and the burst purge

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-005 rules 7 and 8, FFM-006 rule 10.
- **What it does:** `GET /api/forms/:id/abuse` gives the owner refused-submission counts, recent log entries and today's upload storage. `GET` and `POST /api/forms/:id/purge-burst` suggest and then archive a burst of identical submissions.
- **Rules and edge cases:**
  1. The abuse answer is `{ counts, log, storage }`, where `log` is the newest 50 entries of the form log, and `storage` is `{ enabled, dayStart, usedBytes, capBytes }` with `capBytes` from `effectiveDailyCap(rules)` and `usedBytes` counted since `uploadDayStart()`.
  2. The purge preview (`confirm: false`, the default) takes `{ actorId, sampleId, since, until }` and answers `{ preview: true, count, ids }` from `previewBurst`, which matches submissions identical to the sample inside the window.
  3. The purge commit (`confirm: true`) archives exactly what the preview matched and answers `{ preview: false, archived }`; the route header states nothing is deleted.
  4. The burst GET reads the first 200 new submissions and answers `suggestBursts` over their values and timestamps, so a suggestion list is bounded by that page, not by the whole inbox.
  5. `since` and `until` are free strings of 1 to 40 characters, not validated dates, so the window is whatever the db comparison makes of them. `[unverified]` for a malformed window.
- **Data:** reads `form_abuse_counts` (or equivalent) and the form log; writes an archive state on the matched submissions.
- **API and events:** `GET /api/forms/:id/abuse`, `GET` and `POST /api/forms/:id/purge-burst`. No events.
- **UI:** the abuse panel and the burst suggestion list.
- **Repo placement:** `forms/[id]/abuse/route.ts`, `forms/[id]/purge-burst/route.ts`; `packages/core/forms` `suggestBursts`, `effectiveDailyCap`, `uploadDayStart`.
- **Dependencies:** FRS-005 rules 7 and 8, FFM-006 rule 10.
- **Acceptance:**
  - [ ] A preview changes nothing.
  - [ ] A commit archives exactly the preview's ids.
  - [ ] The log is capped at 50 entries.
  - [ ] A malformed window is refused. (Not implemented.)
- **Test plan:** handler test for preview then commit, and one for the storage numbers against a seeded upload.
- **Sources:** the two route files (read in full).
- **Baseline:** `[x]` the panel and the purge ship.
- **Arabic and RTL:** log entries and counts are numbers and ids; no direction work.

### FRH-108 Version history and restore

- **Parent / sub-features:** FRH-101. Children: none. Contract: FFM-008 rules 4 and 10.
- **What it does:** `GET /api/forms/:id/versions` lists the versions newest first with their field snapshots, and `POST /api/forms/:id/versions/:versionId/restore` writes a new version with the old content.
- **Rules and edge cases:**
  1. The list answers `{ versions }` from `listFormVersions(id)`, each carrying the field snapshot that submissions of that version were validated against.
  2. Restore needs `{ actorId }`; the version id is the segment after the last `versions` literal.
  3. A restore writes a new version and keeps every version in between; the answer is 201 `{ versionId, brokenFieldIds, state }`.
  4. Fields whose property no longer exists come back flagged in `brokenFieldIds` and the form state becomes `broken`, so a restore can move a healthy form into a broken state by design.
  5. An unknown version answers 404 from the same `notFound`, which makes an unknown version indistinguishable from an unknown form.
- **Data:** inserts a `form_versions` row; may set `forms.state = 'broken'`.
- **API and events:** `GET /api/forms/:id/versions`, `POST /api/forms/:id/versions/:versionId/restore`. No events.
- **UI:** the version list and its restore action.
- **Repo placement:** `forms/[id]/versions/route.ts`, `forms/[id]/versions/[versionId]/restore/route.ts`; `packages/db` `listFormVersions`, `restoreFormVersion`.
- **Dependencies:** FFM-008 rules 4 and 10.
- **Acceptance:**
  - [ ] Restore adds a version rather than deleting later ones.
  - [ ] A restore with a missing property reports the field and sets `broken`.
  - [ ] An unknown version is 404.
- **Test plan:** handler test with a version whose property was removed; a version list ordering test.
- **Sources:** the two route files (read in full).
- **Baseline:** `[x]` both ship.
- **Arabic and RTL:** the field snapshot keeps labels as stored.

### FRH-109 Draft save and resume

- **Parent / sub-features:** FRH-101. Children: none. Contract: FFM-004.
- **What it does:** `POST /api/forms/:id/draft` saves answers server-side for save-and-resume, and `POST /api/forms/draft` resumes them, with the token in the request body.
- **Rules and edge cases:**
  1. The save body is `{ token (16 to 300 trimmed), answers }`; the token is the draft key the browser keeps, and the answers are stored whole.
  2. The save answers 201 `{ saved: true, retentionDays }` with `FORM_LIMITS.draftRetentionDays`, so the client learns the retention from the response rather than hardcoding it.
  3. The resume reads `getFormDraft(token, now)` with the token taken from the body, never from the URL: a bearer token in a path segment reaches access logs, proxy and CDN logs and referrer headers. An expired or unknown draft answers the shared 404, which makes an expired draft indistinguishable from a wrong token.
  4. The resume answers `{ formId, answers, expiresAt }` and nothing about the form itself, so the client has to fetch the form definition to render the fields.
  5. A save for an unknown form is 404 before the body is read; a save for a known form overwrites the answers for that token with no merge. `[unverified]` whether a second token for the same form is refused.
- **Data:** `form_drafts` keyed by token, with the retention stamp.
- **API and events:** `POST /api/forms/:id/draft`, `POST /api/forms/draft`. No events.
- **UI:** the submitter's save-and-resume control.
- **Repo placement:** `forms/[id]/draft/route.ts`, `forms/draft/route.ts`; `packages/db` `saveFormDraft`, `getFormDraft`; `FORM_LIMITS`. The path-segment read `forms/draft/[token]/route.ts` was retired, and `apps/web/tests/forms-draft-path-retired.test.ts` fails if it comes back.
- **Dependencies:** FFM-004 rules 4 and 5.
- **Acceptance:**
  - [ ] A save reports the retention it used.
  - [ ] An expired draft is 404.
  - [ ] A second save replaces the answers rather than merging them.
- **Test plan:** handler test with an expired draft and a re-save.
- **Sources:** the two route files (read in full).
- **Baseline:** `[x]` both ship.
- **Arabic and RTL:** answers are stored and returned as typed.

### FRH-110 Deletion requests: the submitter's ask and the owner's decision

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-006 rule 10.
- **What it does:** A submitter holding the confirmation token asks for deletion; the owner lists the requests and either deletes the response or declines.
- **Rules and edge cases:**
  1. `POST /api/forms/submission/:token/deletion-request` takes no body and answers 202 `{ requestId, status }`; a repeat while one request is open returns the same request rather than creating a second.
  2. An unknown or expired token answers the shared 404.
  3. `GET /api/forms/:id/deletion-requests?status=` filters by `open`, `deleted` or `declined` and answers `{ requests }`.
  4. `PATCH /api/forms/:id/deletion-requests/:requestId` needs `{ actorId, decision }` with `decision` `delete` or `decline`, answers `{ requestId, status }`, and an unknown request or form is 404.
  5. Both decisions are logged by the db layer through `resolveDeletionRequest`.
  6. Nothing is deleted by the submitter's request itself; the delete happens only on the owner's `delete` decision.
- **Data:** `form_deletion_requests` with a status; a `delete` decision removes the submission row.
- **API and events:** the three routes above. No events.
- **UI:** the submitter's request link and the owner's deletion-request list.
- **Repo placement:** `forms/submission/[token]/deletion-request/route.ts`, `forms/[id]/deletion-requests/route.ts`, `forms/[id]/deletion-requests/[requestId]/route.ts`; `packages/db` `requestDeletion`, `listDeletionRequests`, `resolveDeletionRequest`.
- **Dependencies:** FRS-006 rule 10.
- **Acceptance:**
  - [ ] A repeat request returns the same id.
  - [ ] A decline keeps the response.
  - [ ] A delete removes the response and closes the request.
  - [ ] An unknown request is 404.
- **Test plan:** handler test for the repeat, both decisions and the 404.
- **Sources:** the three route files (read in full).
- **Baseline:** `[x]` all three ship.
- **Arabic and RTL:** no user text on these routes beyond ids.

### FRH-111 Serving a stored upload by content hash

- **Parent / sub-features:** FRH-101. Children: none. Contract: FFM-006 rule 5.
- **What it does:** `GET /api/forms/uploads/:hash` returns a stored upload with a content type from the stored, signature-checked mime.
- **Rules and edge cases:**
  1. The hash must be 64 lowercase hex characters; anything else answers the shared 404, so a malformed hash and an unknown one look the same.
  2. The response sets `content-type` from the stored blob mime, never from the request, and always `content-disposition: attachment`.
  3. It also sets `x-content-type-options: nosniff`, `content-security-policy: default-src 'none'; sandbox` and `cache-control: private, max-age=3600`, so nothing the browser fetches here can render or run.
  4. There is no authorization check on the route: knowing the hash is enough, and the route header states that this is the model (knowing the hash means having the bytes).
  5. The 404 path does not set the security headers, so an unknown hash is a bare JSON body.
- **Data:** reads the upload blob store.
- **API and events:** `GET /api/forms/uploads/:hash`. No events.
- **UI:** the owner's response view and the builder's upload preview.
- **Repo placement:** `forms/uploads/[hash]/route.ts`; `packages/db` `getUploadBlob`.
- **Dependencies:** FFM-006 rule 5.
- **Acceptance:**
  - [ ] A 63 character hash is 404.
  - [ ] The content type always comes from the store.
  - [ ] The three security headers are present on every 200.
- **Test plan:** handler test for the hash format, the headers and a stored blob.
- **Sources:** `forms/uploads/[hash]/route.ts` (read in full).
- **Baseline:** `[x]` the route ships.
- **Arabic and RTL:** no text.

### FRH-112 Owner notices for new responses

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-003 rule 6.
- **What it does:** `GET /api/forms/notices?since=&workspaceId=` returns new unread responses grouped by form for the owner notifier.
- **Rules and edge cases:**
  1. `since` is required and must be an ISO datetime; `workspaceId` is optional, 1 to 200 trimmed characters.
  2. The answer is `{ groups }` from `listNewResponsesSince(since, workspaceId)`.
  3. Only ids and times are returned; no answer text ever leaves this route, which is the rule the route header states.
  4. The client decides digest versus immediate with the shared `planNotices` and gates delivery through the notification centre, so this route has no timing logic of its own.
  5. A missing or malformed `since` is a schema failure through `withRoute`, not an empty list.
- **Data:** reads submissions newer than `since`.
- **API and events:** `GET /api/forms/notices`. No events.
- **UI:** the owner notifier.
- **Repo placement:** `forms/notices/route.ts`; `packages/db` `listNewResponsesSince`; `planNotices` in core.
- **Dependencies:** FRS-003, the notification centre.
- **Acceptance:**
  - [ ] No answer text appears in any response.
  - [ ] A missing `since` is refused.
  - [ ] The workspace filter narrows the groups.
- **Test plan:** handler test for the payload keys and the filter.
- **Sources:** `forms/notices/route.ts` (read in full).
- **Baseline:** `[x]` the route ships.
- **Arabic and RTL:** ids and times only.

### FRH-113 The shared guard and the abuse-control state

- **Parent / sub-features:** FRH-101. Children: none. Contract: FRS-001 rule 9, FRS-005.
- **What it does:** One module supplies the id and token params, the shared 404, the core error mapping, and the per-process rate tracker and signing secret the public routes use.
- **Rules and edge cases:**
  1. `formParams` takes the segment after the literal `forms`, `publicIdParam` the segment after `f`, `tokenParam` the last segment, and `segmentAfter` the segment after the last occurrence of a literal. Every one decodes its value.
  2. `notFound()` always answers 404 `{ error: 'Not found' }` with no extra headers, so a probe cannot tell an unpublished form, a deleted form and an unknown id apart.
  3. `guardFormError` maps a core `FormError` to 400 `{ error, code }` and rethrows anything else, so a rule refusal is never a 500.
  4. `rateTracker` and `rateSecret` are created once per server process. A restart resets both, which the module states is acceptable because the limits are a speed bump, not a ledger.
  5. `clientHashOf` prefers the first `x-forwarded-for` entry, then `x-real-ip`, and returns null when neither is usable; the hash is salted with the secret and the UTC date, so the salt rotates daily and no raw address is stored.
  6. A null hash means only the per-link limit applies, so a caller behind no forwarded header is never blocked on a guess.
  7. Because the secret lives in memory, a multi-process deployment gives each process its own salt, so the same address hashes differently across processes. `[unverified]` in a multi-instance deploy, but the code states the per-process model.
- **Data:** no storage; process memory only.
- **API and events:** none; imported by the route files.
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/forms/guard.ts`; `packages/core/forms` `createRateTracker`, `hashClient`, `FormError`.
- **Dependencies:** FRS-005, FRS-001 rule 9, the public routes in folder 54.
- **Acceptance:**
  - [ ] Every unknown id answers the same body.
  - [ ] A `FormError` becomes a 400 with its code.
  - [ ] A request without forwarding headers still gets a rate decision.
  - [ ] The salt changes at the UTC day boundary.
- **Test plan:** unit tests on the param helpers with encoded ids; a test that two calls across a day boundary hash differently.
- **Sources:** `forms/guard.ts` (read in full).
- **Baseline:** `[x]` the module ships.
- **Arabic and RTL:** ids and tokens are percent-decoded, so an Arabic title in a path segment survives; nothing else is text.
