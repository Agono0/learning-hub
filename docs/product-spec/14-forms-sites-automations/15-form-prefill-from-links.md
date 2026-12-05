# 14.15 Prefilling a form from a link

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when a published form is opened with values already in the URL: which fields may be prefilled, what the submitter sees, and what must never leak through the link. The field set and its validation are `02-form-builder-and-fields.md` (FFM-001, FFM-005); publishing and the submit link are `03-form-publishing-and-responses.md` (FRS-001); referrers and sharing previews on published pages are `04-public-sites-and-wikis.md` (SIT-006).

Read in the tree before writing:

- `packages/core/src/curriculum/authoring/sanitize.ts` is the only sanctioned path for turning external strings into rendered content, with its own meta allow-list and no-referrer rule; a prefill value is external input and goes through the same discipline.
- `apps/web/next.config.ts` sets `X-Frame-Options: DENY` and `frame-ancestors 'none'` for the app, while embeds are handled by the separate embed surface (`10-embeds-and-cross-origin.md`, EMB-001), so a prefill link is meant for a top-level page, not an iframe.
- No form, field or response table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- `03-form-publishing-and-responses.md` FRS-005 covers abuse control on a public form; a prefill link is a public entry point and inherits those controls.

### FPF-001 Only allow-listed fields can be prefilled, and only by their own key

- **Parent / sub-features:** root of 14.15. Children FPF-002 (what the submitter sees), FPF-003 (leakage).
- **What it does:** The form owner marks which fields may be prefilled, and the page fills a field only when the URL carries that field's own key and the field is on the allow list.
- **Rules and edge cases:**
  - 1. Prefill is off by default for every field; the owner turns it on per field, and the builder shows which fields allow it.
  - 2. The URL key is the field's own stable key, not its label, so renaming a label does not break a link and a label in another language never appears in a URL.
  - 3. A parameter for a field that is not on the allow list is ignored, and the field renders empty; it is not an error the submitter has to read.
  - 4. A value that fails the field's own validation is not prefilled; the field renders empty with its normal validation, so a bad link cannot put an invalid value into a submission.
  - 5. A parameter for a field that does not exist on the form is ignored.
  - 6. A field hidden by a visibility rule (FFM-005) is not prefilled, because a hidden field's value is discarded on submit anyway.
  - 7. The allow list is per field and per form, so the same field on another form is unaffected.
  - 8. A test sends a link with an allow-listed field and asserts it fills, and one with a non-listed field and asserts it stays empty.
  - 9. A test sends a link with an invalid value and asserts the field is empty and the form still validates normally.
  - 10. A test asserts renaming a field's label leaves its prefill link working.
- **Data:** a per-field `prefill_allowed` flag (`new`), migration number placeholder.
- **API and events:** no new endpoint; the published page reads the query string. Events `form.prefill.applied`, `form.prefill.ignored`.
- **UI:** the builder's per-field prefill switch and a link builder that composes the URL.
- **Repo placement:** core `packages/core/src/forms/prefill.ts` (`new`), the published page (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-005, FRS-001, FRS-005.
- **Acceptance:**
  - [ ] Prefill is off by default and set per field.
  - [ ] The URL key is the field's stable key, not its label.
  - [ ] A non-listed field is ignored and renders empty.
  - [ ] An invalid value is not applied.
  - [ ] A hidden field is never prefilled.
- **Test plan:** an allow-list test; a stable-key test; an invalid-value test; a hidden-field test.
- **Sources:** our design.
- **Baseline:** `[~]` built in PR #1651 (lane 2): the allow-list (rule 1), the key rule (rule 2), and the invalid and hidden rules (rules 4, 6) are in core with the switch in the field editor. Acceptance boxes stay unticked: tests were written, not run locally (AGENTS rule 17), and CI is the gate.
- **Arabic and RTL:** Values keep their own direction; the builder and the field's prefilled state are translated.

### FPF-002 A prefilled value is shown as prefilled and stays editable

- **Parent / sub-features:** FPF-001. Children FPF-002.1 (display), FPF-002.2 (record).
- **What it does:** The submitter can see which values came from the link, can change any of them, and the response records that a value was prefilled without treating it as the submitter's own claim.
- **Rules and edge cases:**
  - 1. A prefilled field is marked as prefilled in the page's own words, so the submitter knows what they did not type.
  - 2. Every prefilled value is editable and clearing it is allowed; nothing is locked.
  - 3. The response records, per prefilled field, that it was prefilled and whether it was changed before submitting.
  - 4. The response inbox shows the prefilled marker on those fields, so an owner reading a response knows which values came from the link rather than from the person.
  - 5. A prefilled value is never treated as verified: no field becomes trusted because it arrived in a link.
  - 6. If the submitter changes a prefilled value, only the submitted value is stored and the prefilled original is not kept, since keeping it would store an extra personal detail nobody asked for.
  - 7. The export states the prefill marker in a column of its own rather than mixing it into the value (FRS-007).
  - 8. A test prefills, changes one value, and asserts the stored value is the changed one and the marker says prefilled and changed.
  - 9. A test asserts the inbox shows the marker.
  - 10. A test asserts an unchanged prefilled value is stored with the marker and no separate copy.
- **Data:** a prefill marker per response field (`new`).
- **API and events:** part of the submission write. Events `form.prefill.submitted`.
- **UI:** the marker on the field and in the inbox.
- **Repo placement:** core `packages/core/src/forms/prefill.ts` (`new`), the inbox view (`new`), tests (`new`).
- **Dependencies:** FPF-001, FRS-002, FRS-007.
- **Acceptance:**
  - [ ] Prefilled fields are marked and editable.
  - [ ] The response records prefilled and changed per field.
  - [ ] The inbox shows the marker.
  - [ ] A prefilled value is never treated as verified.
  - [ ] The prefilled original is not stored when it is changed.
- **Test plan:** a change-and-marker test; an inbox-marker test; a no-extra-copy test; an export-column test.
- **Sources:** our design.
- **Baseline:** `[~]` built in PR #1651 (lane 2): prefill marks are recorded on submit and shown in the inbox; the CSV carries the prefill column. Tests not run locally.
- **Arabic and RTL:** The marker is a translated phrase; values keep their own direction.

### FPF-003 A prefill link does not leak its values

- **Parent / sub-features:** FPF-001. Children FPF-003.1 (referrer and preview), FPF-003.2 (analytics).
- **What it does:** A prefilled value stays out of everything the page sends elsewhere: no referrer to a third party, no share preview text, no analytics event property, and no server log line.
- **Rules and edge cases:**
  - 1. The published page sets the no-referrer policy the sanitizer's meta allow-list already names, so a link followed from the page carries no query string onward.
  - 2. The page title and the share preview use the form's own title and never a prefilled value, so a pasted link does not reveal the value in a chat app's preview.
  - 3. Analytics events record that a prefill was applied, with the field key and no value.
  - 4. Server access logs for the published route record the path without the query string, and the rule is stated because a default access log would otherwise keep it.
  - 5. The link builder warns that a prefill value is visible to anyone who has the link, and that it should not carry anything secret.
  - 6. A value that looks like an email address or a phone number is still allowed but the warning names it as personal data.
  - 7. The page never writes a prefilled value into a cookie, local storage or a cacheable response header.
  - 8. A test asserts the rendered page carries the no-referrer policy and no prefilled value in its title or meta description.
  - 9. A test asserts an analytics event for a prefill carries no value.
  - 10. A test asserts the access log line for the page contains no query string.
- **Data:** none new.
- **API and events:** analytics events only. Events `form.prefill.applied`.
- **UI:** the link builder's warning.
- **Repo placement:** the published page and the analytics path (`[~]` exist for other surfaces), tests (`new`).
- **Dependencies:** FPF-001, SIT-006, EMB-001, `packages/core/src/curriculum/authoring/sanitize.ts`.
- **Acceptance:**
  - [ ] The page sets no-referrer.
  - [ ] Title and share preview never carry a value.
  - [ ] Analytics carries the field key and no value.
  - [ ] Access logs carry no query string.
  - [ ] The builder warns that the value is visible to link holders.
- **Test plan:** a no-referrer test; a title-and-preview test; an analytics-property test; a log-line test.
- **Sources:** our design; the no-referrer rule is the sanitizer's own.
- **Baseline:** `[~]` built in PR #1651 (lane 2): the link builder with a copy action and personal-data warning, and the no-referrer page meta (rule 1). Still open: the analytics-property rule and the access-log rule (server side), so the leak box is not ticked.
- **Arabic and RTL:** The warning is translated; the URL and its keys stay Latin.
