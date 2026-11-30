# 50.8 Form field and submission token handlers (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/forms/[id]/fields/route.ts` (78 lines), `apps/web/src/server/handlers/forms/submission/[token]/route.ts` (68 lines), the shared helpers in `forms/guard.ts`, the field rules in `packages/core/src/forms/fields.ts` and `conditions.ts`, the limits in `packages/core/src/forms/model.ts` and the storage code in `packages/db/src/repos/forms.ts`. The intended contract lives in `14-forms-sites-automations`: FFM-002 (field types and rules), FFM-005 (conditions), FFM-009 (limits) in `02-form-builder-and-fields.md`, and FRS-009 (what a submitter can see and edit) in `03-form-publishing-and-responses.md`. Those files are not edited here. These entries record what the two handlers do today where it differs from or adds to that contract. Nothing here was run.

### FHD-101 Adding and removing a form field

- **Parent / sub-features:** FHD (form handlers as built). Children: FHD-102. Contract: FFM-002, FFM-005, FFM-009.
- **What it does:** `POST /api/forms/:id/fields` adds a field that points at a database property. `DELETE /api/forms/:id/fields?fieldId=` removes a field. The builder (`FormFieldsEditor.tsx`) calls both.
- **Rules and edge cases:**
  1. The form id is read from the path segment after `forms`. An unknown form returns 404 `{ error: 'Not found' }`, the same body every unknown id gets.
  2. The body needs `propertyId` (1 to 100 characters), `propertyType` (1 to 40), `label` (1 to 200, trimmed), and may carry `help` (up to 2000), `required`, `readOnly`, `sectionId`, `defaultValue` and `rules`. A schema failure returns 400 through `withRoute`. A rule failure from core returns 400 `{ error, code }` through `guardFormError`.
  3. The limit check runs first and passes the section count as 0, so only the field limit (100), the condition limit (10 fields with `visibleWhen`) and the file field limit (5) can refuse here. The section limit of 20 is never tested by this route. The refusal is `The form has reached the <name> limit` with the limit name (`fields`, `conditions`, `fileFields`), and carries no `code`.
  4. `assertValidField` refuses a property type that cannot be written (formula and similar), a read-only field that is also required, and rule keys that do not apply to the type. Each type has a fixed rule key list, so for example `maxChars` on a number field is refused. Patterns must compile as regular expressions.
  5. When `rules.visibleWhen` is set the condition is checked against the existing fields with the new field's id as `new`. The trigger must be an existing field, must not itself have a condition and, because the new field has no position yet, the "trigger must come earlier" test is skipped for adds.
  6. The route trusts the client for `propertyId`, `propertyType`, `sectionId` and `defaultValue`. It does not look up the property in the form's database, does not compare the type to the live property, does not check that the section exists, does not validate the default against the type and does not reject a second field for the same property. The builder sends the chosen property's own id and type, so a hand-built request is the only way to create a mismatch; field health (`fieldHealth`) later flags it as broken or type-changed.
  7. The new field's position is the current field count. After a delete in the middle, positions already stored can repeat that number, because remaining positions are not renumbered. Order then falls back to the database's tie order until the next reorder call.
  8. Success returns 201 with the stored field row. The route does not look at the form's state, so fields can be added to a published form; a version is only written on publish.
  9. `DELETE` needs a `fieldId` query value (1 to 100 characters, else 400), deletes the row with that id and returns 200 `{ deleted: true }`. The delete is keyed by field id alone: the form id in the path is checked only for existence, so a field id from another form is also deleted, and an unknown field id still returns `deleted: true`.
  10. Deleting a field does not touch other fields' conditions. A field whose `visibleWhen` names the deleted field keeps the rule until it is edited.
- **Data:** inserts into and deletes from `form_fields` (id with prefix `ff`, form id, property id and type, label, help, required, read-only, position, section, default, rules JSON, created time).
- **API and events:** the two calls above. Related calls in sibling files (`PATCH` of one field, `POST .../fields/order`) are covered by `forms-fields-api.test.ts`. No events.
- **UI:** the editor posts `propertyId`, `propertyType`, `label` and `required` only. Help, read-only, section, default and rules are not sent from the add form, so they use their defaults (empty help, false, null, null, empty rules).
- **Repo placement:** `fields/route.ts` lines 19 to 78; `fields.ts` lines 80 to 185; `forms.ts` lines 187 to 252.
- **Dependencies:** `FFM-002`, `FFM-005`, `FFM-009`; forms repo and core rules.
- **Acceptance:**
  - [ ] A form with 100 fields refuses a 101st with 400 naming `fields`.
  - [ ] A read-only required field returns 400 with code `readonly_required`.
  - [ ] Documents the present state: a delete with a field id from another form removes that field and returns 200.
  - [ ] Target: the delete is scoped to the form in the path and returns 404 for an id that is not in it.
  - [ ] Target: the add checks that the property exists in the form's database and takes the type from it.
- **Test plan:** `forms-api.test.ts` and `forms-fields-api.test.ts` add fields through the handler and check one refusal. Add cases for the condition limit, an unknown rule key, the cross-form delete, the unknown field delete and positions after a middle delete.
- **Sources:** the files above (read).
- **Baseline:** [x] works for the builder's own calls; the unscoped delete and the unchecked property link are as-built gaps.
- **Arabic and RTL:** labels and help are stored as given and counted in characters; no direction is stored per field.

### FHD-102 The submitter's confirmation and edit by token

- **Parent / sub-features:** FHD. Contract: FRS-009.
- **What it does:** `GET /api/forms/submission/:token` shows a submitter their own answers from the token returned at submit time. `PATCH` lets them change those answers while the form allows edits and the window is open.
- **Rules and edge cases:**
  1. The token is the last path segment. It is hashed and matched against stored token hashes. An unknown token and an expired token both return 404 `{ error: 'Not found' }`, so a caller cannot tell them apart.
  2. A token expires 24 hours after it is issued. That expiry is fixed at submit time and is separate from the form's edit window.
  3. `GET` returns `{ reference, submittedAt, editedAt, values }` with `x-robots-tag: noindex` and `cache-control: no-store`. The reference is the internal submission id. `values` is the stored answers keyed by field id. The owner's confirmation message is not part of this body. `GET` does not check whether the form is still published or exists.
  4. `PATCH` reads the form from the submission. Editing is off unless `settings.allowEdit` is true; the default is false (`model.ts` line 139), and a refusal is 403 `This form does not allow edits`.
  5. The window is `settings.editWindowMinutes`, 15 when missing, measured from the original submission time and not from the last edit. A later request returns 403 `The N-minute edit window has closed`, with the number. Any number of edits is allowed inside the window.
  6. The window check runs before the body is read. A late request with a malformed body gets 403, and a request inside the window with a malformed body gets 400 from the schema (`answers` must be an object).
  7. Answers are validated with `validateSubmission` against the current field list and the properties stored in `settings.properties`, like a new submission. A failure returns 400 `{ ok: false, errors, formError }` and changes nothing. Because validation reads the saved properties snapshot, a property changed in the database after the form was set up is not seen here.
  8. A valid edit calls `editSubmission`, which stores the new values, keeps the values from just before this edit in `editPrevious` and sets `editedAt`. A second edit replaces `editPrevious`, so only one earlier version survives and the originally submitted values are lost after two edits. The contract says the owner can see the previous values; today that is the last version only.
  9. The edit changes the submission record only. This handler does not write to the database row, and it does not check whether the form was closed or reached its response limit after the submission.
  10. Success returns 200 `{ ok: true, editedAt }`. A window longer than 1440 minutes is capped in practice by the 24 hour token.
- **Data:** reads `form_submission_tokens`, `form_submissions`, `forms.settings` and `form_fields`. Writes `form_submissions` (values, edit_previous, edited_at).
- **API and events:** GET and PATCH above. No event is emitted by the handler.
- **UI:** no component under `apps/web/app` or `apps/web/src/components` calls the GET or PATCH route by path (searched by grep); the callers read here are the tests in `forms-api.test.ts`. The submit response hands the token to the public page.
- **Repo placement:** `submission/[token]/route.ts` lines 1 to 68; `forms.ts` lines 396 to 445; `model.ts` lines 110 to 142.
- **Dependencies:** FRS-009, FFM-003 (validation), FRS-004 (the token is issued at submit).
- **Acceptance:**
  - [ ] A token from submission A never returns submission B's values.
  - [ ] With `allowEdit` off, PATCH returns 403 and the values stay as submitted.
  - [ ] A PATCH 16 minutes after submit with the default window returns 403 naming 15 minutes.
  - [ ] Documents the present state: after two valid edits the original values are not stored anywhere.
  - [ ] Target: every edit keeps the original and each prior version, or the contract is narrowed to the last version.
- **Test plan:** `forms-api.test.ts` checks the confirmation reference and the 403 with edits off. Add cases for the window edge (at 15:00 and 15:01), an invalid edit, an expired token, a second edit and a closed form.
- **Sources:** the files above (read).
- **Baseline:** [x] works as described; the single-slot previous values and the fixed 24 hour token are as-built gaps against FRS-009 rule 6 and rule 8.
- **Arabic and RTL:** answers are stored and returned as given; error messages are English.
