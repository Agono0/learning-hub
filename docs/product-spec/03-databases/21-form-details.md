# 03.21 Form details (full template entries)

**Status:** reachable - `packages/core/src/forms/report.ts` exists and the import graph reaches it; `packages/core/tests/forms-report.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` and `../research/airtable-inventory-01-views-automations-interfaces.md` (forms as a database surface, verified as concepts).

These entries expand DBS-208 (form view details: settings shape, required validation, unsupported types, anonymous sharing, honeypot plus rate limit, states, per-type validation). The shared form renderer with the 14 lane is a coordinate point (DBS-208 children).

### DBS-295 Form builder details

- **Parent / sub-features:** DBS-208. Children: DBS-292 (property descriptions reuse).
- **What it does:** the form builder: choosing and ordering fields, overriding labels and help text.
- **Rules and edge cases:**
  1. The field list starts from the database's properties minus the unsupported types (DBS-208 rule 3); adding and removing fields never touches the property itself (proposal).
  2. Field order is the form's own order (DBS-208 settings shape, pinned), independent of view property order (DBS-293).
  3. Label override falls back to the property name; help override falls back to the property description (DBS-292, one source, proposal).
  4. Required is a form-level flag per field (DBS-208 settings, pinned); making a field required in the form does not make the property required in the database (proposal; databases have no required-property constraint in v1, recorded).
  5. The builder shows a live preview (DBS-208 states include preview, pinned) rendering exactly the public page's component (proposal; one renderer, no drift).
- **Data:** view config fields per DBS-208.
- **API and events:** none new.
- **UI:** builder panel with the live preview.
- **Repo placement:** web `apps/web/src/components/database/FormBuilder.tsx` (new), tests (new).
- **Dependencies:** DBS-208, DBS-292, DBS-293.
- **Acceptance:**
  - [ ] Builder-preview identity tested (same component, asserted by import graph).
  - [ ] Fallback chain (label, help) tested.
- **Test plan:** UI tests.
- **Sources:** proposal; grounded on DBS-208.
- **Baseline:** [x] the form view's config is `FormPresentation` (`packages/core/src/databases/types.ts:296`: field ids, required ids, labels, thank-you text, public link) rendered by `apps/web/src/components/databases/DatabaseForm.tsx`; covered by `packages/core/tests/database-presentation.test.ts`.
- **Arabic and RTL:** the builder mirrors; the preview renders the public page's direction rules (DBS-304).

### DBS-296 Form validation and per-field errors

- **Parent / sub-features:** DBS-208. Children: per-type validation entries (DBS-180 to DBS-191).
- **What it does:** submit-time validation with per-field errors that say what to fix.
- **Rules and edge cases:**
  1. Validation runs on submit, not per keystroke (proposal; per-keystroke errors punish typing).
  2. Errors render under their field, in the field's language direction, and the first error scrolls into view with focus (BLK-107 requirement, proposal).
  3. Required errors name the field (DBS-208 rule 2, pinned); type errors carry the per-type message (DBS-180 to DBS-191 entries).
  4. A failed submit preserves all entered values (proposal; nothing retypes).
  5. Server-side validation is authoritative (the public route, DBS-208); client validation is the same code in core (proposal; one validator).
- **Data:** none new.
- **API and events:** validation error responses from the submit route (per-field map).
- **UI:** per-field error display, focus management.
- **Repo placement:** core `packages/core/src/databases/form.ts` (new, shared validator), web public page (new), tests (new).
- **Dependencies:** BLK-107, DBS-180 to DBS-191, DBS-208.
- **Acceptance:**
  - [ ] Same-validator claim tested (client and server run the core validator).
  - [ ] Value preservation on failed submit tested.
  - [ ] Focus-to-first-error tested.
- **Test plan:** unit; handler tests.
- **Sources:** proposal; grounded on DBS-208 acceptance.
- **Baseline:** [~] required fields are enforced through `FormPresentation.requiredPropertyIds` and `assertRowValid` in `packages/core/src/databases/rules.ts`; per-field error rendering is in `apps/web/src/components/databases/DatabaseForm.tsx` and is not covered by a form-specific test.
- **Arabic and RTL:** errors localize and render per-field direction.

### DBS-297 After-submit behaviors

- **Parent / sub-features:** DBS-208. Children: none.
- **What it does:** what the submitter sees after a successful submit.
- **Rules and edge cases:**
  1. Three modes (DBS-208 settings, pinned): message (default "Submitted", localized, custom text allowed), new_empty (a fresh form with a small "submitted" confirmation), redirect (owner's URL).
  2. Redirect validates the URL with the link rules (BLK-201 rule 2 schemes; javascript: refused) (proposal).
  3. The submitter never sees the created row or any other row (proposal; forms are write-only for anonymous users).
  4. A submitted-confirmation carries no information about existing rows (no "you are entry #42" unless the owner enables a counter display, proposal, default off; sequence numbers leak volume).
- **Data:** settings per DBS-208; counter display flag (proposal).
- **API and events:** none new.
- **UI:** the three end screens.
- **Repo placement:** web public page (new), tests (new).
- **Dependencies:** BLK-201, DBS-208.
- **Acceptance:**
  - [ ] Each mode tested; redirect scheme validation tested.
  - [ ] No-row-leak rule tested (response payload contains no row data).
- **Test plan:** handler tests; UI.
- **Sources:** proposal.
- **Baseline:** [~] after-submit is a thank-you message (`FormPresentation.thankYou`) and a row write (`packages/db/src/repos/database-rows.ts`); there is no configurable redirect or follow-up action.
- **Arabic and RTL:** end screens localize and mirror.

### DBS-298 Anonymous submissions and the via-form marker

- **Parent / sub-features:** DBS-208. Children: DBS-289 (created_by stamp interplay), PRM lane (share token).
- **What it does:** logged-out submission creates rows with honest attribution.
- **Rules and edge cases:**
  1. Anonymous submissions create rows with `created_by` empty and a `via form` marker (DBS-208 rule 4, pinned); the marker names the form (proposal).
  2. Logged-in submitters get their identity recorded normally plus the via-form marker (proposal; the marker is about the channel, not anonymity).
  3. The share token scopes to exactly one form view; a token for a deleted or closed form rejects with the closed state (DBS-208 rule 6, PRM owns the token model, `unknown` until that lane lands).
  4. Anonymous submissions never trigger person-property defaults to a real user (`me` default resolves to empty for anonymous, DBS-291 interplay, proposal).
- **Data:** via-form marker on the row metadata (proposal field).
- **API and events:** submit route per DBS-208.
- **UI:** marker shown in the row panel history line.
- **Repo placement:** as DBS-296; db row write path (DBS-289).
- **Dependencies:** DBS-208, DBS-289, DBS-291, PRM entries.
- **Acceptance:**
  - [ ] Marker presence for anonymous and logged-in submissions tested.
  - [ ] Token scoping tested (other form's token rejected).
- **Test plan:** handler tests.
- **Sources:** anonymous sharing per DBS-208 rule 4 (authority LANES and parent); marker details proposal.
- **Baseline:** [x] public forms have their own record: `packages/db/src/repos/forms.ts` (`createForm`, `getFormByPublicId`, `hashSecret`) and a via-form marker on the row, tested by `packages/db/tests/database-via-form.test.ts`.
- **Arabic and RTL:** the marker text localizes.

### DBS-299 Form spam control details

- **Parent / sub-features:** DBS-208 rule 5. Children: none.
- **What it does:** honeypot and rate limit: the no-paid-service spam defense.
- **Rules and edge cases:**
  1. The honeypot field is present in the DOM with a name attractive to bots, hidden from humans by CSS and excluded from the accessibility tree (proposal; screen reader users must not meet it).
  2. A submission with the honeypot filled is accepted with a fake success and creates no row (proposal; rejection teaches bots).
  3. Rate limit: 30 submissions per minute per form link, 429 after (DBS-208 rule 5, pinned value); the 429 page is friendly and localized (proposal).
  4. The limiter is per link plus per IP when available (proposal); shared office networks hit the link limit, not a global one.
  5. Spam-filtered submissions never fire automations (DBS-243 rule 1, pinned cross-reference) and appear nowhere in the database (proposal).
- **Data:** rate limit counters (shared limiter mechanism, `unknown` infra, coordinate).
- **API and events:** none new.
- **UI:** the 429 page.
- **Repo placement:** submit route (new), tests (new).
- **Dependencies:** DBS-208, DBS-243.
- **Acceptance:**
  - [ ] Honeypot fake-success tested; accessibility-tree exclusion tested.
  - [ ] Rate limit tested at 30 and 31 submissions.
- **Test plan:** handler tests.
- **Sources:** honeypot and rate limit per DBS-208 rule 5 (authority LANES and parent); fake-success proposal.
- **Baseline:** [ ] no spam control on public forms: `packages/db/src/repos/forms.ts` has no rate limit, captcha or honeypot field.
- **Arabic and RTL:** the 429 page localizes and mirrors.

### DBS-300 Form states and closing

- **Parent / sub-features:** DBS-208 rule 6. Children: none.
- **What it does:** the form lifecycle: editing, preview, live, closed.
- **Rules and edge cases:**
  1. State transitions: editing to live (publish), live to closed (close), closed to live (reopen), any to editing (unpublishing a live form takes the link offline, proposal).
  2. The closed page shows the owner's custom text or the default localized "This form is closed" (DBS-208 rule 6, pinned).
  3. Closing a form does not touch its rows (proposal).
  4. A scheduled close (date-time) is v2, recorded (proposal).
  5. The form's state shows in the view's tab for editors (proposal).
- **Data:** state on the view config.
- **API and events:** `form.closed`, `form.published` events.
- **UI:** state badge, close and reopen actions, closed page.
- **Repo placement:** as DBS-295.
- **Dependencies:** DBS-208.
- **Acceptance:**
  - [ ] Transition matrix tested.
  - [ ] Closed page content tested (custom and default).
- **Test plan:** UI; handler tests.
- **Sources:** states per DBS-208 rule 6 (authority LANES and parent); transitions proposal.
- **Baseline:** [~] a form can be public or not (`FormPresentation.publicLink`, off by default) and a form row can be updated (`updateForm` in `packages/db/src/repos/forms.ts`); there is no open/closed state or scheduled closing.
- **Arabic and RTL:** closed page localizes and mirrors.

### DBS-301 Form prefill via URL parameters

- **Parent / sub-features:** DBS-208. Children: none.
- **What it does:** the form link can carry prefill values for fields.
- **Rules and edge cases:**
  1. Prefill parameters are per field, keyed by a per-field short code shown in the builder (proposal; property ids in URLs leak schema, short codes do not).
  2. Prefilled values pass the same validation as typed ones (DBS-296); an invalid prefill shows the field empty with a console-level note, never an error to the submitter (proposal).
  3. Prefill never fills hidden or unsupported fields (proposal).
  4. A prefilled field is editable (proposal; prefill is a starting point, not a lock).
  5. Select fields prefill by option id, not label (proposal; labels change).
- **Data:** per-field short codes in the form config (proposal).
- **API and events:** none.
- **UI:** builder shows each field's code with a copy-link helper.
- **Repo placement:** as DBS-296.
- **Dependencies:** DBS-208, DBS-296.
- **Acceptance:**
  - [ ] Prefill validation and editability tested.
  - [ ] Hidden-field exclusion tested.
- **Test plan:** UI; handler tests.
- **Sources:** proposal.
- **Baseline:** [ ] no URL prefill for forms: `apps/web/src/components/databases/DatabaseForm.tsx` reads no query parameters and `FormPresentation` has no field short codes.
- **Arabic and RTL:** prefill values render per-field direction.

### DBS-302 Forms in templates and duplication

- **Parent / sub-features:** DBS-208. Children: DBS-075, DBS-080.
- **What it does:** how forms travel with templates and duplicated databases.
- **Rules and edge cases:**
  1. Templates carry form configs (DBS-075 rule 1, pinned); applying the template creates the form closed (proposal; a fresh form is not accidentally live).
  2. Duplicated databases get new form share URLs (DBS-080 rule 1, pinned); old URLs keep pointing at the original form.
  3. A duplicated form starts closed with a "review and publish" notice (same philosophy as DBS-078 rule 6 for automations, proposal).
  4. Form fields referencing properties skipped in a template apply (DBS-079 rule 2 conflicts) drop from the form with the conflict notice (proposal).
- **Data:** none new.
- **API and events:** none new.
- **UI:** review-and-publish notice.
- **Repo placement:** as DBS-075's machinery.
- **Dependencies:** DBS-075, DBS-079, DBS-080, DBS-208.
- **Acceptance:**
  - [ ] Template-created form starts closed, tested.
  - [ ] New-URL rule tested.
  - [ ] Skipped-property field drop tested.
- **Test plan:** unit; integration.
- **Sources:** proposal; grounded on DBS-075 and DBS-080.
- **Baseline:** [ ] no forms in templates: there is no template model (DBS-075).
- **Arabic and RTL:** notices localize.

### DBS-303 Submission audit and respondent management

- **Parent / sub-features:** DBS-208. Children: DBS-072 (history), DBS-257 (audit patterns).
- **What it does:** editors can see what came in through a form and manage it.
- **Rules and edge cases:**
  1. Submissions are normal rows (DBS-208 Data, pinned): they appear in views with the via-form marker (DBS-298) and in history (DBS-072 family).
  2. A per-form submissions report lists time, via-form marker, and spam-filtered count (proposal; counts only for filtered ones, no content, DBS-299 rule 5).
  3. Bulk actions on submissions follow DBS-072 (bulk edit and undo rules).
  4. Deleting submissions follows DBS-070 (soft delete, restore).
- **Data:** none new.
- **API and events:** none new.
- **UI:** submissions report in the form's settings.
- **Repo placement:** as DBS-295.
- **Dependencies:** DBS-070, DBS-072, DBS-208, DBS-298, DBS-299.
- **Acceptance:**
  - [ ] Report fields tested (no filtered content).
- **Test plan:** UI; unit.
- **Sources:** proposal.
- **Baseline:** [~] submissions are rows marked via-form and the form record is kept in `packages/db/src/repos/forms.ts`; there is no respondent list or submission audit view.
- **Arabic and RTL:** the report localizes and mirrors.
- **Shipped (DBS-303 rule 2, partial):** `submissionReport` in `packages/core/src/forms/report.ts`
  answers the total, counts per UTC day and the first and last times. Two things are deliberately
  absent. The via-form marker needs no field: the report is built over form submissions, so "via
  form" is definitional for every row in it, and the marker itself exists for the other direction,
  a row panel asking whether a database row came from a form, which the row page's properties bag
  answers. A per-submission marker would need a submission-to-row link, and that join buys nothing
  yet. The spam-filtered count answers `null` rather than `0` until a counter exists, because a zero
  would assert that nothing was filtered, which the data cannot support.
- **Rejected alternative (recorded so it is not re-derived):** reading the marker per submission by
  joining `formSubmissions.id` to the database row. The ids are not the same id space, a submission
  is `newId('sub')` and the mirrored row gets its own id from `createStoredDatabaseRow`, and nothing
  stores the link, so the join returns no marker. That attempt was written, caught by its own test
  and removed.

### DBS-304 Public form page localization and direction

- **Parent / sub-features:** DBS-208. Children: LAN entries.
- **What it does:** the public form page renders in the workspace language with full RTL support.
- **Rules and edge cases:**
  1. The public page language follows the workspace language setting (DBS-208 Arabic-and-RTL line, pinned); a `lang` URL parameter overrides per visitor (proposal; shared forms cross language communities).
  2. Direction follows the language (RTL for Arabic); field-level content direction follows BLK-108 per field (pinned).
  3. All system text on the public page (submit button default, errors, closed page, 429 page) localizes from the same string tables as the app (proposal; one translation source).
  4. Numbers in fields and validation messages format per the page language (LAN-006).
  5. The page sets `lang` and `dir` attributes correctly for assistive tech (BLK-107 requirement, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** the public page.
- **Repo placement:** web public page (new), tests (new).
- **Dependencies:** BLK-107, BLK-108, DBS-208, LAN-006.
- **Acceptance:**
  - [ ] Arabic render test (direction, localized strings, attribute check).
  - [ ] `lang` override tested.
- **Test plan:** UI tests with both languages.
- **Sources:** RTL requirement per DBS-208 (authority LANES and parent); override proposal.
- **Baseline:** [~] the form renders through the app's i18n catalogs (`packages/core/src/i18n/catalogs/ar.ts`) and inherits document direction; no form-specific localization test exists.
- **Arabic and RTL:** this entry is the Arabic surface for forms.

## Landable units under the migration freeze

Neither entry below can land while lane work may not spend a migration id, so each is written as a
unit that can be picked up and executed in one PR when ids are available again. Both are additive:
no existing column changes meaning, and no backfill rewrites a value a user can see.

### Landable unit: DBS-301 form prefill, field short codes

**What it adds.** A per-field short code so a form link can carry prefill values, `?pf-<code>=value`
per field, without putting property ids in a URL.

**The column.** `form_fields.prefill_code TEXT NULL`, plus `UNIQUE (form_id, prefill_code)`. Reasons,
part by part:

- `TEXT` because a code is a short opaque label the author reads and copies, not a number.
- `NULL` because a field that has never been shared needs no code, and a NOT NULL column would force
  a code onto every existing field in the backfill, which is exactly the kind of silent write this
  spec avoids.
- Scoped unique per form, not globally: two forms may both use `name`, and a global unique index
  would turn an ordinary authoring choice into a collision.
- No index on the value alone: the only lookup is "given this form and this code", which the
  composite unique index already serves.

**Backfill.** No data backfill. The migration adds the column and the index; existing fields keep
`NULL` and simply have no prefill link until the author copies one from the builder. Deriving codes
from field ids in the backfill was rejected: a derived code is a second naming scheme nobody chose,
and it would collide the moment two forms derived the same prefix.

**Semantics.**

1. A prefill value passes the same validation as a typed one. An invalid value leaves the field
   empty and writes a console-level note; the submitter never sees an error for a value they did not
   type.
2. Prefill never fills a hidden, read-only, broken or unsupported field, and never fills a
   server-assigned type (`unique_id`, `auto_number`).
3. A prefilled field is editable; prefill is a starting point, not a lock.
4. Select fields prefill by option id, never by label, because labels change.
5. A code that names no field in this form is ignored, and a code that appears twice takes the first
   value only, so a hand-edited URL cannot make the result depend on parameter order.

**Test plan.** Unit: value coercion per property type, invalid value yields empty plus a note, hidden
and read-only fields are skipped, duplicate codes take the first, unknown code ignored. Handler: a
submission whose prefilled value is edited before send stores the edited value. UI: builder shows the
code with a copy-link helper.

**Rejected alternative.** Keying prefill by property id, which needs no column at all. It was
rejected because the URL then leaks the schema: property ids tell a stranger how many properties a
database has and let them probe for the rest, and the entry pins short codes for that reason.

### Landable unit: DBS-302 forms in templates and duplication

**What it adds.** Forms travel with templates and with duplicated databases, closed by default, with
a review-and-publish notice, and a duplicated database gets new share URLs while the originals keep
pointing at the original form.

**The columns.** `forms.template_id TEXT NULL` and `forms.duplicated_from TEXT NULL`, both with no
backfill. Reasons:

- Both are provenance, not state. A form created inside a template apply records the template; a form
  created by a database duplication records the form it came from. Both stay `NULL` for a form an
  author built by hand, which is the majority and needs no row written.
- Neither is a foreign key with a cascade. A deleted template or a deleted original form must not take
  a live form with it; provenance that outlives its source is the point.
- No `is_duplicate` boolean: whether a form came from a template is already answered by the two
  columns being non-null, and a boolean would be a third source of truth for the same fact.

**Backfill.** None. Every existing form is a hand-built form, so `NULL` is the truthful value, and no
existing share URL changes.

**Semantics.**

1. Applying a template creates its forms in the closed state, with a review-and-publish notice, so a
   template apply never publishes anything.
2. Duplicating a database duplicates its form config with new share ids. The original form's URLs keep
   resolving to the original form; the copy is closed until published.
3. A field whose property was skipped in a template apply drops from the copied form and is named in
   the conflict notice, rather than surviving as a broken field.
4. Duplication copies the prefill codes of DBS-301 as they are, because they are per form and a copied
   form is a different form; the composite unique index makes a collision inside the copy impossible.

**Test plan.** Unit: template apply creates a closed form and a notice; duplicate creates a new share
id and leaves the original's links untouched; a skipped property drops its field with a notice.
Integration: apply a template with a form, publish it, submit, and check the row carries the via-form
marker from DBS-298.

**Rejected alternative.** Copying the original share URL onto the duplicate, so a template user gets a
link that already works. Rejected because it makes two forms answer to one URL, and the entry pins new
URLs for the duplicate precisely so an old link keeps meaning what it meant.
