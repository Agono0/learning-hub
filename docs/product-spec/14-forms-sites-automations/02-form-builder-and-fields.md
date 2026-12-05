# 14.2 Form builder, fields and validation

**Status:** reachable - `apps/web/src/components/forms/PublishedForm.tsx` exists and the import graph reaches it; `packages/core/tests/boards.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the form as a data entry surface: what a form is, which fields it can carry, how a submission is validated and what states the builder has. Publishing, spam control and the response inbox are in `03-form-publishing-and-responses.md`. The acceptance criteria in `01-forms-publishing-automations-api.md` (FRM-001 and after) stay as they are; this file expands them into full entries without repeating them.

Read in the tree before writing:

- No form code exists. There is no form table, no form route, no form page, and no builder component. A search of `packages/db/src/schema.ts` (136 tables), `apps/web/src/server/handlers/` and `apps/web/app/` returns nothing for forms.
- What does exist and is reused here: `packages/core/src/boards.ts` and the database tables (`packages/db/src/schema.ts`) for rows and properties, `packages/core/src/html-scan.ts` for markup safety, `packages/core/src/share-channels/bounded-body.ts` for body caps, `packages/core/src/permissions/index.ts` for the device permission catalog, and the property validation used by the editor.

### FFM-001 A form is a database view with its own write path

- **Parent / sub-features:** root of 14.2. Children FFM-002 (field mapping), FFM-003 (validation), FFM-009 (limits). Related FRM-001.
- **What it does:** A form is a saved view over one database. Submitting a form creates one row in that database. There is no second store, so a response is immediately visible in the table, the board and any other view of the same database.
- **Rules and edge cases:**
  - 1. A form references exactly one database and no more; a form that needs two tables is two forms or a database relation.
  - 2. The form stores its own field order, labels and help text, which are view settings and never overwrite the property names.
  - 3. A submission is a row write through the same repository function the editor uses, so created-at, created-by and validation behave identically.
  - 4. A property removed from the database removes its field from the form, and the builder shows the field as broken until the author fixes or deletes it.
  - 5. A property hidden from the form is filled with its default on submit, or left null when it has no default; the builder states which.
  - 6. A form never writes to a property of a type that cannot accept user input (formula, rollup, created time, created by, last edited). Those types are not offered in the field picker.
  - 7. Deleting a form deletes no rows; it deletes the view only, and the confirmation says so.
  - 8. Deleting a database deletes its forms and the confirmation names the form count.
  - 9. A form belongs to one workspace and inherits nothing from another; a copied form keeps its field order and drops its published links.
  - 10. The database's own permissions still apply: a submission writes as the form's owner, not as the anonymous submitter (FRS-006).
- **Data:** `forms(id, database_id, title, description, settings JSON, created_at, updated_at)` and `form_fields(id, form_id, property_id, label, help, required, position, rules JSON)` (`new`), migration number placeholder.
- **API and events:** `POST /api/forms`, `PATCH /api/forms/:id`, `DELETE /api/forms/:id`, `GET /api/forms/:id` (`new`). Events `form.created`, `form.updated`, `form.deleted`.
- **UI:** builder page `apps/web/app/forms/[id]/page.tsx` (`new`), a form list in the database's view menu, and a preview pane beside the builder.
- **Repo placement:** core `packages/core/src/forms/model.ts` (`new`), repo `packages/db/src/repos/forms.ts` (`new`), handler `apps/web/src/server/handlers/forms/route.ts` (`new`), tests `packages/core/tests/forms.test.ts` (`new`).
- **Dependencies:** DBS-001 databases, PRM-004 scopes, FRM-001, FRS-006.
- **Acceptance:**
  - [ ] A submission appears in the database table with no extra step.
  - [ ] A formula or rollup property cannot be added as a field.
  - [ ] Deleting a form deletes no rows, proven by a row count.
  - [ ] A broken field is visible in the builder and blocks publishing until fixed.
  - [ ] A copied form carries no published link.
- **Test plan:** repo tests for create, delete and copy; a property type matrix test; a no-row-delete test; a UI test for the broken field state.
- **Sources:** our design; the database model was read in `packages/core/src/boards.ts` and the schema. Form-as-view in `../research/typeform-inventory-01-forms.md` and `../research/google-forms-inventory-02.md` is a comparison only, and no vendor limit is adopted.
- **Baseline:** `[ ]` no form table, route or component exists.
- **Arabic and RTL:** Field labels and help text are per form and per language; the builder mirrors, and a label that mixes Arabic and Latin keeps the Latin run left to right.

### FFM-002 Field types and what each one accepts

- **Parent / sub-features:** FFM-001. Children FFM-002.1 (text), FFM-002.2 (choice), FFM-002.3 (number and date), FFM-002.4 (file), FFM-002.5 (person and relation).
- **What it does:** The field picker offers only the property types that a person can fill in, and each one states what it accepts and what it rejects in plain words on the form itself.
- **Rules and edge cases:**
  - 1. Text fields: single line and long text, with a character limit that is stated in characters and tested with Arabic text (FRM-021).
  - 2. Choice fields: single select, multi select, and checkbox list. A multi select stores an array and the form shows the option limit.
  - 3. Number fields: integer and decimal, with optional minimum and maximum. A value outside the range is a field error, not a silent clamp.
  - 4. Date and time fields: a date, a date with time, and a time. The form states the time zone it will store, which is the form owner's zone unless the form declares its own (`proposal`).
  - 5. File fields: one or more files, with a count limit, a per-file size limit and an accepted type list (FFM-006).
  - 6. Person fields offer only members of the workspace, and the search never queries outside it.
  - 7. Relation fields offer rows of the related database, filtered to what the form owner can read (PRM-004).
  - 8. A field whose property type changed in the database is marked as needing a fix; the builder never guesses a conversion.
  - 9. Each field type declares its own error codes, so the submitter sees "this date is in the past" rather than "invalid value".
  - 10. A field can be marked read-only, which shows a value and never accepts an edit; a read-only field cannot also be required.
- **Data:** `form_fields.rules JSON` holds the per-type constraints, validated against a schema per type (`new`).
- **API and events:** field schema served with the form definition (`new`). No separate events.
- **UI:** field picker grouped by type, a settings panel per field, and inline error text under the field.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`) with one schema per type, builder component `apps/web/src/components/forms/FieldEditor.tsx` (`new`), tests (`new`).
- **Dependencies:** FFM-001, DBS property types, FRM-021.
- **Acceptance:**
  - [ ] Each field type has a valid and an invalid fixture.
  - [ ] An out-of-range number is a field error, not a clamp.
  - [ ] A person search returns no member outside the workspace.
  - [ ] A read-only required combination is refused.
  - [ ] Character limits are tested with Arabic text and count characters, not bytes.
- **Test plan:** a schema table over every field type; a workspace isolation test on person search; a UI test for inline errors.
- **Sources:** our design; property types were read in the schema and `boards.ts`. Field type lists in `../research/typeform-inventory-01-forms.md` are a comparison only.
- **Baseline:** `[ ]` no form field model exists.
- **Arabic and RTL:** Inputs follow the field's language setting, numbers use the learner's digits when the field asks for it, and date inputs show the learner's calendar with the stored value unchanged.

### FFM-003 Validation runs on the server, twice, from one schema

- **Parent / sub-features:** FFM-001. Children FFM-003.1 (one schema), FFM-003.2 (error shape), FFM-003.3 (hidden fields).
- **What it does:** Every rule a form shows is enforced again on the server against the same schema, so a submission cannot bypass a rule by editing the page.
- **Rules and edge cases:**
  - 1. The form definition and the property schema both apply: a value must satisfy the field rule and the property type.
  - 2. Validation returns per-field errors keyed by field id, plus a form-level error when the submission as a whole fails.
  - 3. A field hidden by a visibility rule (FFM-005) is not required and its value is discarded if one arrives, because a hidden field must not be fillable by a crafted request.
  - 4. An unknown field id in a submission is rejected with the id named, never silently ignored.
  - 5. A submission over the body cap is refused before parsing, through `bounded-body.ts`.
  - 6. Text is scanned with `html-scan.ts` before storage, and markup is either stripped or refused according to the field's setting.
  - 7. Validation is a pure function shared by the browser and the server, so a rule cannot exist on one side only.
  - 8. A duplicate submission (same idempotency key) returns the first result and writes nothing new (FRS-004).
  - 9. Errors never echo a value that failed a secret-like rule; the message names the rule, not the value.
  - 10. A submission that fails validation writes no row, no partial row and no audit event beyond the failure count.
- **Data:** no table; the schema is generated from `form_fields.rules` and the database property types.
- **API and events:** `POST /api/forms/:id/submit` (`new`) returns `{ ok, errors }`. Event `form.submit.rejected` with the error codes only.
- **UI:** inline errors, a summary at the top for screen readers, and a retained form state so the submitter does not retype.
- **Repo placement:** core `packages/core/src/forms/validate.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-005, FRS-004, html-scan.
- **Acceptance:**
  - [ ] A crafted submission that includes a hidden required field is refused or discarded, per rule 3.
  - [ ] An unknown field id is refused with the id named.
  - [ ] An oversized body is refused before parsing.
  - [ ] The same rule set runs in the browser and on the server, proven by one shared test file.
  - [ ] A failed submission writes no row.
- **Test plan:** crafted-request tests; a shared-schema parity test; a body cap test; a no-write test.
- **Sources:** our design; `bounded-body.ts` and `html-scan.ts` were read in the tree. Input validation rules in `../research/google-forms-inventory-02.md` are a comparison only.
- **Baseline:** `[ ]` no form validation exists.
- **Arabic and RTL:** Error messages are translated and appear under the field in reading order; the summary lists errors in field order, not in validation order.

### FFM-004 Sections, pages and progress on long forms

- **Parent / sub-features:** FFM-001. Children FFM-004.1 (sections), FFM-004.2 (paging), FFM-004.3 (progress and save).
- **What it does:** A long form is split into sections and, optionally, pages with a progress indicator and a resume link, so a person filling twenty fields can stop and come back.
- **Rules and edge cases:**
  - 1. A section groups fields and may carry a title and a description; an empty section is allowed but flagged in the builder.
  - 2. Paging turns sections into pages; the submitter moves forward only when the current page's required fields pass.
  - 3. Progress shows "page 2 of 4", not a percentage, because a percentage over uneven pages misleads.
  - 4. Resume uses a signed token stored in the browser; the token holds the form id and a draft id, never the answers.
  - 5. A draft is stored server-side for 30 days (`proposal`) and then discarded, and the form states the period before the person starts.
  - 6. A draft is deleted when the form is submitted, and the same draft id cannot produce two rows.
  - 7. Backwards navigation keeps answers and never re-runs a server call for a page already validated.
  - 8. A page that fails validation on the server (because a rule depends on another answer) shows the error on the field and keeps the person on that page.
  - 9. A single-page form has no progress indicator and no draft, since there is nothing to resume.
  - 10. Conditional visibility across pages hides a whole page when every field on it is hidden, and the progress count reflects the visible pages.
- **Data:** `form_drafts(id, form_id, token_hash, answers JSON, created_at, expires_at)` (`new`).
- **API and events:** `POST /api/forms/:id/draft`, `GET /api/forms/draft/:token` (`new`). Events `form.draft.saved`, `form.draft.discarded`.
- **UI:** page header with progress, a save and continue action, and a resume banner on return.
- **Repo placement:** core `packages/core/src/forms/paging.ts` (`new`), handler (`new`), builder component (`new`), tests (`new`).
- **Dependencies:** FFM-003, FFM-005, PRM-030 for token storage.
- **Acceptance:**
  - [ ] A page's required fields block forward movement.
  - [ ] A draft expires at the stated period and cannot be resumed after.
  - [ ] Submitting deletes the draft and writes exactly one row.
  - [ ] A fully hidden page is excluded from the count.
  - [ ] A single-page form has no draft path.
- **Test plan:** paging tests with required fields; a draft expiry test; a double-submit test; a hidden page test.
- **Sources:** our design. Multi-page forms in `../research/typeform-inventory-01-forms.md` are a comparison only.
- **Baseline:** `[ ]` no sections, paging or drafts exist.
- **Arabic and RTL:** Progress text is translated with the learner's digits; page navigation buttons keep physical order so next stays on the same side in both directions, and the resume banner mirrors.

### FFM-005 Conditional visibility between fields

- **Parent / sub-features:** FFM-001. Children FFM-005.1 (rule form), FFM-005.2 (evaluation), FFM-005.3 (no cycles).
- **What it does:** A field can be shown only when another answer matches a condition, so a form asks follow-up questions only when they apply.
- **Rules and edge cases:**
  - 1. A condition names one field, an operator and a value. Operators are: is, is not, is empty, is not empty, contains, is greater than, is less than.
  - 2. The condition's field must be on the same form and must appear earlier, so a person can always answer the trigger before the dependent field appears.
  - 3. A condition that points at a later field, or at itself, is refused in the builder with the reason.
  - 4. Conditions are evaluated on every answer change, in one pass, in field order.
  - 5. A field hidden by a condition is not required and is not validated (FFM-003 rule 3).
  - 6. A value entered before the field became hidden is discarded on the next evaluation, and the builder states this behavior in its help text.
  - 7. Nested conditions are not supported in the first release: one level only, because a chain of conditions is a logic puzzle nobody debugs.
  - 8. A page whose every field is hidden is skipped (FFM-004 rule 10).
  - 9. The server evaluates the same rules from the stored answers before validating, so a crafted request cannot make a hidden field required or optional at will.
  - 10. A form with no conditions has no evaluation cost and the submit path skips the pass.
- **Data:** `form_fields.rules.visibleWhen JSON` (`new`), schema per operator.
- **API and events:** none beyond the form definition.
- **UI:** a condition builder with field, operator and value pickers, and a preview toggle to test the form as a submitter.
- **Repo placement:** core `packages/core/src/forms/conditions.ts` (`new`), builder component (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FFM-004.
- **Acceptance:**
  - [ ] A condition pointing at a later field is refused.
  - [ ] A self condition is refused.
  - [ ] A hidden field is neither required nor validated.
  - [ ] The server reaches the same visibility decision as the browser for a fixed answer set.
  - [ ] A value in a field that becomes hidden is discarded.
- **Test plan:** operator table tests; a parity test between browser and server evaluation; a cycle refusal test; a UI test with the preview toggle.
- **Sources:** our design; conditional logic in `../research/typeform-inventory-01-forms.md` is a comparison only, and the entry makes no claim about which vendor gates it behind a plan.
- **Baseline:** `[ ]` no conditions exist.
- **Arabic and RTL:** Value pickers show options in their own direction; the condition sentence in the builder is assembled in reading order for the current locale, and the preview mirrors.

### FFM-006 File uploads from an anonymous form

- **Parent / sub-features:** FFM-002. Children FFM-006.1 (limits), FFM-006.2 (storage), FFM-006.3 (serving).
- **What it does:** A form can accept files. Files are bounded, stored outside the database rows, scanned for markup where relevant, and served from a path that never executes them.
- **Rules and edge cases:**
  - 1. Limits are stated per file and per submission, in bytes and in count, and are shown on the field before upload.
  - 2. Accepted types are a list of mime types; a type outside the list is refused with the list shown.
  - 3. A file's declared mime is checked against its content signature for the common types, and a mismatch is refused.
  - 4. Storage is by hash, so the same file uploaded twice is stored once and both rows reference it.
  - 5. Serving happens from a route that sets a content type from the stored signature and a download disposition, never from a path that renders.
  - 6. An SVG or HTML upload is either refused or stored with script stripped, using `html-scan.ts`; the builder states which.
  - 7. A submission with a file that failed the checks is refused as a whole; no partial row is written (FFM-003 rule 10).
  - 8. A file that is attached to a row that is later deleted is deleted by the same cleanup job that handles other orphaned media, with a stated grace period (`proposal`: 7 days).
  - 9. Upload progress is shown per file, and a failed upload can be retried without re-selecting the file.
  - 10. The total storage a form can accept per day is capped by the workspace plan (USE entries in area 15), and the cap is shown to the builder, not to the submitter.
- **Data:** reuse the media storage used by card images; `form_uploads(id, form_id, submission_id, hash, filename, mime, bytes, created_at)` (`new`).
- **API and events:** `POST /api/forms/:id/upload` (`new`), `GET /api/forms/uploads/:hash` (`new`). Events `form.upload.accepted`, `form.upload.rejected`.
- **UI:** drop area with the limits printed, per-file progress, and a remove action before submit.
- **Repo placement:** core `packages/core/src/forms/uploads.ts` (`new`), handler (`new`), tests (`new`), reuse `packages/core/src/media.ts` and `html-scan.ts`.
- **Dependencies:** FFM-002, FFM-003, USE usage caps, area 17 capture for the same storage path.
- **Acceptance:**
  - [ ] A file above the per-file limit is refused with the limit shown.
  - [ ] A mime mismatch is refused.
  - [ ] The same file uploaded twice is stored once.
  - [ ] A served file carries a download disposition and the stored content type.
  - [ ] A failed upload writes no submission row.
- **Test plan:** limit boundary tests; a signature mismatch test; a dedupe test; a serving header test.
- **Sources:** our design; `media.ts` and `html-scan.ts` were read in the tree. Upload limits in `../research/google-forms-inventory-02.md` are a comparison only and no number is adopted.
- **Baseline:** `[ ]` no form upload path exists.
- **Arabic and RTL:** Filenames keep their own direction and are not transliterated; the upload area mirrors, and the size text uses the learner's digits and unit words.

### FFM-007 Accessibility of the form as a submitter sees it

- **Parent / sub-features:** FFM-001. Children FFM-007.1 (labels and grouping), FFM-007.2 (errors), FFM-007.3 (keyboard).
- **What it does:** A published form is usable with a screen reader and a keyboard alone, with labels tied to inputs, errors announced, and a logical focus order.
- **Rules and edge cases:**
  - 1. Every field has a programmatic label, and the help text is linked as a description, not left as loose text.
  - 2. A field group (choice list, checkbox list) uses a group label, so a screen reader announces the question before the options.
  - 3. An error is announced when it appears and the focus moves to the first invalid field on submit.
  - 4. The error summary is a landmark with links to each field, so a keyboard user can jump.
  - 5. Focus order follows field order and never jumps to the end on a conditional reveal.
  - 6. A required field is marked in text as well as with an asterisk, and the marker is announced.
  - 7. Colour is never the only signal for an error state; an icon and text accompany it.
  - 8. The form works at 200 percent zoom without horizontal scrolling on a 1280 pixel viewport, checked in the visual test.
  - 9. A time limit, when the form has one, is stated up front and can be extended (`proposal`), because an unexplained timer is an accessibility failure.
  - 10. The published page respects the submitter's reduced motion and high contrast settings.
- **Data:** no table.
- **API and events:** none.
- **UI:** the published form page, plus the shared `apps/web/src/ui` components.
- **Repo placement:** `apps/web/src/components/forms/PublishedForm.tsx` (`new`), `packages/core/src/a11y/wcag.ts` (exists) for the checks used in tests, tests under `apps/web/tests/ui/` (`new`).
- **Dependencies:** FFM-002, FFM-003, area 16 accessibility entries.
- **Acceptance:**
  - [ ] Every input has a programmatic label in a DOM assertion.
  - [ ] An error is announced and focus moves to the first invalid field.
  - [ ] The form is completable with the keyboard alone.
  - [ ] No error state relies on colour alone.
  - [ ] 200 percent zoom produces no horizontal scroll in the visual test.
- **Test plan:** DOM assertions for labels and descriptions; a keyboard-only script; an axe pass with no serious findings; a visual test at 200 percent zoom.
- **Sources:** our design; `wcag.ts` exists in the tree. The accessibility rules here are ours and are not copied from a vendor.
- **Baseline:** `[ ]` no published form exists.
- **Arabic and RTL:** Direction is set on the form root from the form's language; the error summary and field order follow reading order, and mixed-direction values are wrapped so the label stays in the page direction.

### FFM-008 Copying a form and its version history

- **Parent / sub-features:** FFM-001. Children FFM-008.1 (copy), FFM-008.2 (versions), FFM-008.3 (restore).
- **What it does:** An author can copy a form, and every published change is kept as a version so a response can be read against the form the person actually saw.
- **Rules and edge cases:**
  - 1. Copy duplicates fields, labels, conditions and settings and drops published links and drafts.
  - 2. A version is written on every publish, never on every keystroke, so the history is a list of what submitters saw.
  - 3. A submission records the version id it was made against, and the response viewer shows that version's labels.
  - 4. Restoring a version creates a new version with the old content; it never deletes the versions in between.
  - 5. A version holds the field set, the conditions and the validation rules, but never submissions.
  - 6. A deleted field keeps its label in old versions, so an old response still reads correctly.
  - 7. Version ids are opaque and ordered; the viewer never assumes a numeric order from the id.
  - 8. A copy of a form with conditions keeps them only when every referenced field was copied, which is always the case, and the copy re-validates them.
  - 9. History is per form and is not shown to submitters.
  - 10. Restoring a version that references a property deleted from the database marks those fields broken rather than restoring them.
- **Data:** `form_versions(id, form_id, definition JSON, created_at, published_by)` (`new`); `submissions.form_version_id` (`new`).
- **API and events:** `POST /api/forms/:id/copy`, `GET /api/forms/:id/versions`, `POST /api/forms/:id/versions/:versionId/restore` (`new`). Events `form.version.published`, `form.version.restored`.
- **UI:** a version list with dates, a diff view of field changes, and a restore action with confirmation.
- **Repo placement:** core `packages/core/src/forms/versions.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FFM-001, FRS-002, DBS properties.
- **Acceptance:**
  - [ ] A copy carries no published link and no drafts.
  - [ ] A submission records its version and the viewer uses that version's labels.
  - [ ] Restore creates a new version and keeps the older ones.
  - [ ] A field deleted after a response still shows its old label in that response.
  - [ ] Restoring a version with a deleted property marks the field broken.
- **Test plan:** copy test; version immutability test; a restore test; an old-response rendering test.
- **Sources:** our design.
- **Baseline:** `[ ]` no versions exist.
- **Arabic and RTL:** Version diffs show old and new labels in their own directions; the diff view mirrors while code-like field ids stay left to right.

### FFM-009 Builder limits and states

- **Parent / sub-features:** FFM-001. Children FFM-009.1 (limits), FFM-009.2 (states), FFM-009.3 (unsaved changes).
- **What it does:** The builder has stated limits, a clear state model, and never loses work on a reload.
- **Rules and edge cases:**
  - 1. Limits: 100 fields per form, 20 sections, 10 conditions per form, 5 file fields (`proposal` values, all shown in the builder).
  - 2. Hitting a limit disables the add action with the limit named, rather than failing at save.
  - 3. Builder states are: draft, published, closed, broken. The state is shown in the form list and the header.
  - 4. `broken` means at least one field cannot be rendered; a broken form cannot be published or accept submissions (FFM-001 rule 4).
  - 5. Unsaved changes are kept in local storage per form and restored on return, with a bar offering to discard them.
  - 6. A save conflict (another tab changed the form) shows both versions and asks which to keep; the builder never overwrites silently.
  - 7. A publish from a broken state is refused with the broken field list.
  - 8. Closing a form keeps its fields and versions and stops submissions (FRS-008).
  - 9. The builder preview is the same component the public page uses, so a preview that looks right cannot disagree with the published page.
  - 10. Every builder action is undoable within the session except delete of a field that has responses, which asks first.
- **Data:** no new table; state is a column on `forms`.
- **API and events:** `POST /api/forms/:id/publish` (`new`). Events `form.published`, `form.closed`.
- **UI:** builder with a state badge, a limits readout, an unsaved-changes bar and a conflict dialog.
- **Repo placement:** builder page (`new`), core `packages/core/src/forms/limits.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-008, FRS-008.
- **Acceptance:**
  - [ ] Reaching a limit disables the action and names the limit.
  - [ ] A broken form cannot be published.
  - [ ] Unsaved changes survive a reload.
  - [ ] A two-tab conflict asks before overwriting.
  - [ ] The preview and the published page render from one component, proven by a single test file.
- **Test plan:** limit tests; a reload test; a conflict test with two sessions; a render parity test.
- **Sources:** our design.
- **Baseline:** `[ ]` no builder exists.
- **Arabic and RTL:** The state badge word is translated; the builder mirrors and the limits readout uses the learner's digits.
