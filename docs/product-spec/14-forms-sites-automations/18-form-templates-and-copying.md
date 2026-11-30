# 14.18 Form templates and copying

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns starting a form from something that already exists: the starter templates, saving a form as a template for the workspace, and copying a form with a stated link to its origin. The builder and field set are `02-form-builder-and-fields.md` (FFM-001 to FFM-008); publishing is `03-form-publishing-and-responses.md` (FRS-001); the response identity a copy must not inherit is FRS-004.

Read in the tree before writing:

- No form, template or response table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- `02-form-builder-and-fields.md` FFM-008 covers copying a form and its version history inside the builder; this file states what a template is, how one is made, and how a copied form relates to where it came from. Nothing here restates the version history.
- The response identity rule (FRS-004, one submission per answer set) means a copy must not share response storage with its origin, and that rule has to be stated wherever a copy is made.

### FTM-001 A starter template builds a working form, not a picture of one

- **Parent / sub-features:** root of 14.18. Children FTM-002 (saving a form as a template), FTM-003 (copying).
- **What it does:** The new-form screen offers a small, stated list of starter templates, and picking one builds a real, editable form with fields the owner can change, never a locked example.
- **Rules and edge cases:**
  - 1. The starter list is short and stated: a contact form, a feedback form, a registration form, a consent form and a survey, each in the workspace's own language where one is available.
  - 2. A template produces an ordinary form: every field, validation rule and publish setting can be changed, and nothing about the template is retained in a way that could block an edit.
  - 3. A template carries no responses, no integrations and no notification settings from anywhere; the form starts empty, unpublished and with the workspace's defaults (WCR-003).
  - 4. A template's fields follow the same validation as an authored form (FFM-003), so a template cannot produce a form the builder itself would refuse.
  - 5. A template states what it is for in one line before it is chosen, and the new form is named from the template with a suggestion the owner can change.
  - 6. A template in a different language builds the form in that language's text, and the owner can edit every string afterwards.
  - 7. A test builds each starter template and asserts the result passes the builder's own validation.
  - 8. A test asserts the built form has no link back to the template that would block an edit.
- **Data:** templates are shipped content, not user data; the built form is the ordinary form row (`new`).
- **API and events:** `GET /api/form-templates`, `POST /api/forms/from-template` (`new`). Events `form.created`.
- **UI:** the starter list on the new-form screen.
- **Repo placement:** core `packages/core/src/forms/templates.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-003, WCR-003, FRS-001.
- **Acceptance:**
  - [ ] The starter list is short and stated.
  - [ ] A template builds an ordinary, editable form.
  - [ ] No responses, integrations or notification settings are inherited.
  - [ ] Every template passes the builder's own validation.
  - [ ] A different-language template is fully editable.
- **Test plan:** a per-template build test; a no-link-back test; a language test.
- **Sources:** our design. Nothing here copies a vendor's template gallery.
- **Baseline:** `[ ]` no form or template exists.
- **Arabic and RTL:** Templates are translated with their own direction; field keys stay Latin.

### FTM-002 A form can be saved as a workspace template, with its author named

- **Parent / sub-features:** FTM-001. Children FTM-002.1 (saving), FTM-002.2 (scope).
- **What it does:** An owner can save any form as a template for their own workspace, and other members can build from it, with the author and the saved date visible.
- **Rules and edge cases:**
  - 1. Saving copies the form's fields, validation and publish settings into a template row; it never copies responses, automations bound to the form, or notification settings.
  - 2. The template names its author and its saved date, and the template list shows both.
  - 3. A template is scoped to the workspace; it never appears in another workspace's list, and a member building from it builds into their own workspace only.
  - 4. Updating the original form does not change the template, and updating the template does not change forms already built from it; the confirmation says both in one line each.
  - 5. Deleting a template asks for confirmation and leaves built forms untouched; the confirmation states that forms keep working.
  - 6. A template can be renamed and described, and its description is shown on the template list.
  - 7. A test saves a form as a template, builds from it, and asserts no responses or automations came across.
  - 8. A test edits the original form and asserts the template is unchanged, and edits the template and asserts built forms are unchanged.
  - 9. A test deletes a template and asserts built forms still publish and take responses.
- **Data:** `form_templates(id, workspace_id, name, description, author, saved_at, definition JSON)` (`new`).
- **API and events:** `POST /api/form-templates`, `DELETE /api/form-templates/:id` (`new`). Events `form_template.saved`, `form_template.deleted`.
- **UI:** the template list with author and date.
- **Repo placement:** core `packages/core/src/forms/workspace-templates.ts` (`new`), tests (`new`).
- **Dependencies:** FTM-001, FFM-001, FRS-001, AUE-001.
- **Acceptance:**
  - [ ] Saving copies fields, validation and publish settings only.
  - [ ] Author and date are visible.
  - [ ] A template never crosses workspaces.
  - [ ] Original, template and built forms are independent.
  - [ ] Deleting a template leaves built forms working.
- **Test plan:** a save-and-build test; an independence test both ways; a delete test.
- **Sources:** our design.
- **Baseline:** `[ ]` no template row exists.
- **Arabic and RTL:** The template list mirrors; names and descriptions keep their own script.

### FTM-003 A copied form states where it came from, and its responses stay its own

- **Parent / sub-features:** FTM-001. Children FTM-003.1 (the copy), FTM-003.2 (the record).
- **What it does:** Copying a form makes a new form with the same fields and settings, records which form it came from, and never shares responses, links or statistics with the original.
- **Rules and edge cases:**
  - 1. The copy carries the origin's fields, validation and publish settings, and starts unpublished with a name that says it is a copy until the owner renames it.
  - 2. The copy gets its own submit link, its own response inbox and its own statistics; FRS-004's one-submission rule applies to the copy alone, so a submission to the original is not a submission to the copy.
  - 3. The copy records its origin form and the copy time, and the origin's screen shows that copies exist, so an owner deleting the original sees what would be left behind.
  - 4. Automations bound to the original are not copied; the copy starts with none, and the copy screen says so in one line, because an automation silently firing for two forms would double every effect.
  - 5. Deleting the original does not delete its copies, and each copy shows its origin as deleted rather than hiding the link.
  - 6. A copy of a copy records the nearest original it was copied from, so the chain stays readable.
  - 7. A test copies a form and asserts it is unpublished with its own link and an empty inbox.
  - 8. A test submits to the original and asserts the copy's inbox and statistics are unchanged.
  - 9. A test deletes the original and asserts the copy works and marks its origin as deleted.
- **Data:** `forms.copied_from` (`new` column).
- **API and events:** `POST /api/forms/:id/copy` (`new`). Events `form.copied`.
- **UI:** the copy action, the copy's origin line and the origin's copies list.
- **Repo placement:** core `packages/core/src/forms/copy.ts` (`new`), tests (`new`).
- **Dependencies:** FTM-001, FFM-008, FRS-002, FRS-004, AUE-001.
- **Acceptance:**
  - [ ] A copy starts unpublished with its own link, inbox and statistics.
  - [ ] The origin is recorded and visible on both sides.
  - [ ] Automations are not copied and the copy screen says so.
  - [ ] Deleting the origin leaves copies working with the origin marked deleted.
  - [ ] A copy of a copy records the nearest original.
- **Test plan:** a fresh-copy test; a submission-isolation test; an origin-deleted test; a chain test.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy link exists.
- **Arabic and RTL:** The origin line is translated; form names keep their own script.
