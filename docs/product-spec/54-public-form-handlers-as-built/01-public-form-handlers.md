# 54.01 Public form handlers as built

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: spec read on branch `docs/product-spec-1` at 3fecbf5c, code read at `main` fbc23572. Template: `../00-entry-template.md`. This file owns the three public routes under `/api/f/:publicId`: the form definition read, submit and file upload. It records order of checks, status codes, counters and failure modes in the handlers. Rules for the same features are in FRS-001, FRS-004, FRS-005, FRS-008, FRS-009, FFM-003 and FFM-006 (folder 14, `03-form-publishing-and-responses.md`); they are not repeated here. Where a rule there and the handler differ, the entry says so under Baseline. All numbers below are read from code and are `[unverified]` as limits on our own infrastructure, as `ratelimit.ts` already states.

### PFH-001 GET /api/f/:publicId as built

- **Parent / sub-features:** child of FRS-001. No children.
- **What it does:** returns the definition a submitter needs to fill the form, or a short closed notice, or a not-found.
- **Rules and edge cases:**
  - 1. A form that does not exist, is in `draft` or is in `broken` gets the same `404 { error: 'Not found' }` with no headers set.
  - 2. State `closed` answers `200 { state: 'closed', reason, title }`; `reason` is the stored closed reason or `switch`. Nothing else leaves the server in that answer.
  - 3. State `published` answers `200` with `state, title, description, language, consentText, sensitiveDataWarning, fields, uploads`. `language` defaults to `en`, `consentText` to an empty string, `sensitiveDataWarning` is true only when `settings.collectsSensitiveData === true`.
  - 4. Every 200 carries `referrer-policy: no-referrer`, `x-robots-tag: noindex` and `cache-control: no-store`. The 404 does not carry them.
  - 5. Each field is `{ id, type, label, help, required, readOnly, rules, options }`. `type` is the property type. `options` is filled only for `select` and `multi_select`, and holds `{ id, label }` only (no colour, no property name).
  - 6. `rules` is sent as stored, so a text `pattern` regular expression and every numeric bound are visible to the submitter.
  - 7. `uploads` is `null` when `settings.uploads` is absent. When present it holds `maxFileBytes`, `maxFiles` and `acceptedMimes`, each falling back to `UPLOAD_DEFAULTS` (10485760, 5, five types). `dailyBytes` is never sent.
  - 8. The handler does not call `closureStatus`. A form whose `closesAt` has passed or whose response count reached `maxResponses` still answers `state: 'published'` until a submit attempt flips the stored state (PFH-002 rule 4).
  - 9. There is no rate limit and no abuse counter on this route.
- **Data:** reads `forms`, `form_fields`. No writes.
- **API and events:** `GET /api/f/:publicId`. No events.
- **UI:** the public form page renders from this payload. A published form past its date shows the fill form, and the closed notice appears only after a rejected submit.
- **Repo placement:** `apps/web/src/server/handlers/f/[publicId]/route.ts`, shim `apps/web/app/api/f/[publicId]/route.ts`, `packages/db/src/repos/forms.ts` (`getFormByPublicId`, `listFormFields`), `apps/web/src/server/handlers/forms/guard.ts` (`publicIdParam`, `notFound`).
- **Dependencies:** FRS-001, FFM-006 rule 1, FRS-008.
- **Acceptance:**
  - [ ] A draft, a broken and an unknown link return byte-identical 404 bodies.
  - [ ] The closed answer has exactly the keys `state`, `reason`, `title`.
  - [ ] A published payload never contains `dailyBytes`, a property name or an option colour.
  - [ ] A published form with a past `closesAt` is read as `published` (as-built, pins rule 8).
- **Test plan:** handler tests on the route with seeded forms in each state. Existing: `apps/web/tests/forms-api.test.ts` (noindex, unknown and draft 404, closed), `apps/web/tests/forms-storage-notices-api.test.ts` (options id and label, `uploads: null`). New cases for rules 2, 6 and 8.
- **Sources:** `apps/web/src/server/handlers/f/[publicId]/route.ts`, `apps/web/src/server/handlers/forms/guard.ts`; read.
- **Baseline:** `[x]` `apps/web/src/server/handlers/f/[publicId]/route.ts`. Gap: rule 8 means FRS-008 date and count closes show only on submit; `[ ]` no read-time closure.
- **Arabic and RTL:** labels, help and consent text are sent as stored and the page takes direction from `language` (default `en`); the handler does no direction work. Option labels pass through unchanged, so an Arabic option label is returned byte for byte.

### PFH-002 POST /api/f/:publicId/submit: order of checks and refusals

- **Parent / sub-features:** child of FFM-003. Children PFH-003. Refusal rules are in FRS-004, FRS-005 and FRS-008.
- **What it does:** takes one submission through a fixed sequence of gates. The first gate that fails ends the request.
- **Rules and edge cases:**
  - 1. Order: unknown or draft or broken form `404`; body read and checked (`400` invalid JSON or schema, `413` over the default body limit); honeypot; closure; rate decision; staged upload ids; validation; write.
  - 2. The body schema accepts `answers` (record), `idempotencyKey` (8 to 200 chars after trim), `draftToken` (up to 300), `submitterAccountId`, `_hp` (up to 200), `challenge` object, `solution` (up to 100) and `uploadIds` (at most 25). A schema failure happens before any counter.
  - 3. A non-empty `_hp` counts `honeypot` for the day and answers `400 { error: 'The submission could not be accepted' }`. The same text is used for rate and duplicate refusals with status `429`.
  - 4. `closureStatus` runs next. When it says closed, a form not yet stored as `closed` is updated to `closed` with the reason (`date` or `count`), and the answer is `410 { error: 'This form is closed', reason }`. No abuse counter is written for a closed refusal. No `await` sits between the count read and the write in PFH-003, so the count close is settled in one synchronous run.
  - 5. The rate tracker is called with the form id, a salted client hash, a body key and the clock. A request with an `idempotencyKey` uses a fresh random UUID as body key, so a retry is never refused as a duplicate. Without a key the body key is `bodyKey(answers)`.
  - 6. The limits are those in `RATE_LIMITS`: 120 per link per minute, 10 per client per minute, a challenge offered when a client's next attempt would be its 6th in the minute (`ceil(10 * 0.6)`), a 30 second duplicate window for an identical body, 14 leading zero bits, 300 second challenge life.
  - 7. Decision `challenge` answers `429` with `{ error, challenge, detail: { challenge } }` and records nothing, so the attempt is not counted. A solved challenge (both `challenge` and `solution` present and valid) only skips the challenge step. It does not skip `refuse_rate` or `refuse_duplicate`.
  - 8. Decisions `refuse_rate` and `refuse_duplicate` count `rate` or `duplicate` and answer `429` with the generic text. An allowed attempt is recorded in the tracker before upload and validation run, so attempts that later fail validation still use up the minute's budget.
  - 9. When `uploadIds` is non-empty, every id must be an unclaimed upload of this form. One missing or already claimed id answers `400 { error: 'A file could not be accepted' }` and no counter is written.
  - 10. Validation failure counts `validation` and answers `400 { ok: false, error, errors, formError, detail: { errors, formError } }`. An unknown answer key returns `formError: 'Unknown field: <id>'` with empty `errors`.
  - 11. The tracker lives in process memory. A restart clears it. The duplicate-window map is never pruned, only compared by time.
  - 12. A client hash is made from the first `x-forwarded-for` value or else `x-real-ip`, salted with a per-process secret and the UTC date. When neither header is present only the per-link limit applies. A caller who can set `x-forwarded-for` chooses its own client bucket.
  - 13. Abuse counters written by this route: `honeypot`, `duplicate`, `rate`, `validation`. Closed, challenge and not-staged refusals write none.
- **Data:** `form_abuse_events(form_id, kind, day, count)` through `countAbuseEvent`, one row per form, kind and UTC day. No client address stored.
- **API and events:** `POST /api/f/:publicId/submit`. Status codes in use: 201, 200, 400, 404, 409, 410, 413, 429.
- **UI:** the public page shows the field errors from `errors`, the quick-check flow from `challenge` or `detail.challenge`, and the closed notice on 410.
- **Repo placement:** `apps/web/src/server/handlers/f/[publicId]/submit/route.ts`, `apps/web/src/server/handlers/forms/guard.ts` (`rateTracker`, `rateSecret`, `clientHashOf`), `packages/core/src/forms/ratelimit.ts`, `packages/core/src/forms/model.ts` (`closureStatus`), `packages/core/src/forms/validate.ts`, `packages/db/src/repos/forms.ts` (`countAbuseEvent`).
- **Dependencies:** FRS-004, FRS-005, FRS-008, FFM-003, FFM-006 rule 7.
- **Acceptance:**
  - [ ] With the honeypot filled, no row is written and the answer text equals the rate refusal text.
  - [ ] The 6th request in a minute from one client hash returns a challenge, and the 11th request returns the generic 429 even with a solved challenge.
  - [ ] A retry with an `idempotencyKey` is not refused as a duplicate.
  - [ ] A closed refusal writes no abuse row.
  - [ ] A request without any forwarding header is limited only per link.
- **Test plan:** handler tests with a fake clock for the tracker. Existing: `apps/web/tests/forms-abuse-api.test.ts` (challenge before the limit and solved, duplicate refused generically), `apps/web/tests/forms-api.test.ts` (honeypot, closed, invalid). New: rules 5, 7, 8, 12, 13.
- **Sources:** `apps/web/src/server/handlers/f/[publicId]/submit/route.ts`, `packages/core/src/forms/ratelimit.ts`, `apps/web/src/server/handlers/forms/guard.ts`; read.
- **Baseline:** `[x]` `apps/web/src/server/handlers/f/[publicId]/submit/route.ts`. Gaps against FRS-005: rule 12 lets a caller pick its bucket, and rule 8 charges failed validations to the budget.
- **Arabic and RTL:** the gates read ids, keys and timestamps, so script has no effect. `bodyKey` hashes the answer values as given, so the same Arabic answer typed with and without a diacritic is a different body for the duplicate rule. Error messages are English strings.

### PFH-003 POST /api/f/:publicId/submit: the write and the retry

- **Parent / sub-features:** child of PFH-002 and FRS-004.
- **What it does:** writes the response record, links staged files, mirrors the answers into the form's database and returns a reference and a token.
- **Rules and edge cases:**
  - 1. `recordSubmission` stores `formVersionId` from `latestFormVersionId` (null before the first publish) and `submitterAccountId` only when `settings.identity === 'signed-in'`; any other form stores null whatever the body says.
  - 2. With an `idempotencyKey` the repo hashes `<formId>:<key>` and looks it up. The lookup has no age limit, so a key is honored for as long as its row exists, not for 24 hours as FRS-004 rule 2 proposes.
  - 3. A repeat compares `JSON.stringify(values)` of the stored row with the new validated values. Equal gives `duplicate`, different gives `409 { error: 'This submission conflicts with an earlier one' }`. If the original row is gone the result is also `conflict`. Files are not part of the comparison.
  - 4. Outcome `created` answers `201 { ok, duplicate: false, reference, submittedAt, token }`. Outcome `duplicate` answers `200` with `duplicate: true`, the original reference and time, and no token.
  - 5. The token is `fst.` plus 24 random bytes in base64url, stored hashed, valid 24 hours.
  - 6. After a `created` or `duplicate` outcome, a non-empty `draftToken` deletes that draft. A `conflict` returns before this.
  - 7. Only a `created` outcome claims uploads and mirrors to the database. The mirror is best effort: a missing database, a missing property or any thrown error returns null and the submitter still gets the 201. Fields without a property are skipped, empty values are skipped, and a form whose title value is empty gets the row title `Form response`.
  - 8. Failure mode: a retry after a success that carried files sends the same `uploadIds`. The first success already claimed them, so the staged check in PFH-002 rule 9 returns `400 A file could not be accepted` before the idempotency lookup runs. The retry of a submission with files does not receive the original confirmation. A retry without files does.
  - 9. The write, the upload claim and the mirror are separate statements with no transaction around them.
- **Data:** `form_submissions`, `form_submission_keys`, `form_submission_tokens`, `form_uploads.submission_id`, a database row through the row store.
- **API and events:** same route. No events emitted here.
- **UI:** the confirmation page reads `reference`, `submittedAt` and `token`. A duplicate answer has no token, so a retry cannot show a new submitter link.
- **Repo placement:** `apps/web/src/server/handlers/f/[publicId]/submit/route.ts`, `packages/db/src/repos/forms.ts` (`recordSubmission`, `claimUploads`, `mirrorSubmissionToDatabase`, `deleteFormDraft`).
- **Dependencies:** PFH-002, FRS-004, FRS-006, FRS-009, FFM-008 rule 3.
- **Acceptance:**
  - [ ] A repeat key with equal answers returns 200, `duplicate: true` and no token, and writes no second row.
  - [ ] A repeat key with different answers returns 409.
  - [ ] A repeat key with the same staged `uploadIds` returns the original confirmation (fails today, see rule 8).
  - [ ] A mirror failure still returns 201.
  - [ ] An anonymous form stores a null account id even when the body names one.
- **Test plan:** handler tests with a repo stub that throws in the mirror; a retry test that includes one staged upload. Existing: `apps/web/tests/forms-api.test.ts` ("a retried submit returns the original reference and writes one row"), `packages/db/tests/forms-repo.test.ts`. New: rules 2, 7, 8.
- **Sources:** `apps/web/src/server/handlers/f/[publicId]/submit/route.ts`, `packages/db/src/repos/forms.ts` lines 337 to 420 and 600 to 640; read.
- **Baseline:** `[~]` `packages/db/src/repos/forms.ts`: idempotency works for answers, and fails for submissions with files (rule 8). FRS-004 rule 2 (24 hours) is not built.
- **Arabic and RTL:** values are stored as sent and compared as JSON text, so two Arabic answers that differ only in normalization form are a conflict. No direction-specific behavior.

### PFH-004 POST /api/f/:publicId/upload as built

- **Parent / sub-features:** child of FFM-006. No children.
- **What it does:** stages one file, as base64 inside JSON, for a later submit to claim.
- **Rules and edge cases:**
  - 1. The form must be `published`. A `closed` form answers `404` here, while GET answers `200 closed` and submit answers `410`.
  - 2. The route does not call `closureStatus`, so a published form past its date or count limit still accepts files until a submit flips its state.
  - 3. The body is `{ filename (1 to 255), mime (1 to 100), dataBase64 (non empty) }` and the body limit is 15 MiB (`MAX_BODY_BYTES`), checked on the JSON text. Base64 grows a file by one third, so a file above about 11.25 MiB cannot arrive. The builder accepts `maxFileBytes` up to 15 MiB, so limits between about 11.25 MiB and 15 MiB can be saved and never reached; the failure is a `413` before any rule text.
  - 4. The rate key is `up:<formId>`. It has its own counters, separate from the submit counters, with the same per-link 120 and per-client 10 limits. The route accepts only decision `allow`. Decision `challenge` (the client's 6th attempt in a minute) is answered `429` with the generic text `The upload could not be accepted`, no challenge is issued and no counter is written. A client with a usable address header can therefore stage 5 files a minute.
  - 5. When settings has no `uploads` object the answer is `400 This form does not accept files`.
  - 6. `checkUpload` runs with the form's rules and a `countSoFar` of 0. First failing rule wins, in this order: empty, too many (never fires here), too large, markup, type not accepted, signature mismatch. The refusal body is `{ error: 'The file was refused', ok: false, code, limit | accepted, defaults, detail }` with status 400.
  - 7. `maxFiles` is shown by GET and typed in the builder (1 to 25, default 5), but neither the upload route nor the submit route counts files. Submit allows up to 25 ids by schema. The limit is enforced only by the browser form.
  - 8. The daily cap: bytes of every upload row of this form since UTC midnight (claimed or not, deduped or not) plus the incoming size must be at most `effectiveDailyCap` (owner value clamped into 1 to 104857600). Over it counts `storage_cap` and answers `429 Uploads are unavailable right now, try again later`. Abandoned uploads count until the orphan purge removes the row.
  - 9. `storeUpload` writes the blob once per hash (`form_upload_blobs`) and always a new `form_uploads` row, then the route answers `201 { uploadId, hash, bytes, mime }`. The two inserts are not in a transaction. The stored text is the client's original base64 string, not a re-encoding of the decoded bytes.
  - 10. Decoding uses `Buffer.from(..., 'base64')`, which skips characters that are not base64 instead of failing. A corrupt string that still decodes to a valid PNG header passes.
  - 11. Counters written: `rate` and `storage_cap`. A refused file, a missing `uploads` setting and a malformed body write none.
- **Data:** `form_upload_blobs(hash, mime, bytes, data_base64, created_at)`, `form_uploads(id, form_id, submission_id, hash, filename, mime, bytes, created_at)`, `form_abuse_events`.
- **API and events:** `POST /api/f/:publicId/upload`. Statuses in use: 201, 400, 404, 413, 429.
- **UI:** the file field prints the refusal limit or accepted list from `detail`. It shows no reason for a `429` cap or rate refusal.
- **Repo placement:** `apps/web/src/server/handlers/f/[publicId]/upload/route.ts`, `packages/core/src/forms/uploads.ts`, `packages/db/src/repos/forms.ts` (`storeUpload`, `uploadBytesSince`, `purgeOrphanUploads`), `apps/web/src/server/handlers/forms/[id]/route.ts` (`uploadsSettingSchema`, max 15 MiB).
- **Dependencies:** FFM-006, FRS-005, PFH-002 rule 9.
- **Acceptance:**
  - [ ] A closed form returns 404 on upload and 200 closed on GET.
  - [ ] The 6th upload in a minute from one client hash returns 429 with no challenge.
  - [ ] A form with `maxFiles: 1` accepts two staged files (as-built, pins rule 7).
  - [ ] A file larger than about 11.25 MiB returns 413 even when the form allows 15 MiB.
  - [ ] A deduped upload still counts toward the daily cap.
  - [ ] A form without `settings.uploads` answers 400 and writes no counter.
- **Test plan:** handler tests with a fake clock and a body of each size. Existing: `apps/web/tests/forms-abuse-api.test.ts` ("stages, dedupes, serves ... and refuses bad files", "refuses uploads on a form that did not opt in"), `apps/web/tests/forms-storage-notices-api.test.ts` (daily cap), `packages/core/tests/forms-uploads-rate-notify.test.ts`. New: rules 1, 2, 3, 4, 7, 10.
- **Sources:** `apps/web/src/server/handlers/f/[publicId]/upload/route.ts`, `packages/core/src/forms/uploads.ts`, `packages/db/src/repos/forms.ts` lines 830 to 975, `apps/web/src/server/handlers/forms/[id]/route.ts` lines 28 to 40; read.
- **Baseline:** `[~]` `apps/web/src/server/handlers/f/[publicId]/upload/route.ts`. Gaps: rules 2, 3, 4 and 7. The `maxFiles` limit in FFM-006 rule 1 is not server enforced.
- **Arabic and RTL:** `filename` is stored as sent, up to 255 UTF-16 units, so an Arabic name is kept and a long one is refused by the schema, not trimmed. The route does no direction handling; the field shows the name as text.
