# 11.23 Workspace templates

A template carries structure and settings into a new workspace. These entries cover what a template may set, where it comes from, and why importing one is treated as hostile input.

### PRM-270 What a template may contain

- **Parent / sub-features:** children PRM-271 (policies), PRM-273 (import), PRM-276 (updates)
- **What it does:** A template defines page structure, sample content and a set of workspace settings, and it never carries people, grants or credentials.
- **Rules and edge cases:**
  - 1. Allowed: a page tree, sample blocks, database schemas with no rows, and workspace settings from a fixed list.
  - 2. Never allowed: members, guests, teams, grants, share links, publications, tokens, webhooks, secrets and audit events.
  - 3. Settings a template may set: the security-relevant defaults from PRM-088 only where they make the workspace stricter, plus naming and locale defaults.
  - 4. A template that tries to set a weaker default is refused at save with a sentence naming the setting.
  - 5. The template file is JSON with a version field, and a version newer than the app is refused (ENC-123 style).
  - 6. The allowed settings list is closed for release 1 and adding one requires an entry here.
- **Data:** `templates` (new): `id`, `name`, `owner_id`, `version`, `payload`, `created_at`.
- **API and events:** `POST /api/templates`; audit `template.saved`.
- **UI:** A template editor listing the allowed settings with the fixed list.
- **Repo placement:** `packages/core/src/templates/index.ts` (new), `apps/web/src/app/(app)/templates/` (new).
- **Dependencies:** PRM-088, PRM-073, PRM-002.
- **Acceptance:**
  - [ ] Four allowed kinds of content.
  - [ ] Eight prohibited kinds.
  - [ ] Only stricter settings are allowed.
  - [ ] A weaker default is refused at save.
  - [ ] The version field is checked.
  - [ ] The settings list is closed.
- **Test plan:** integration test per rule, manual script (save a template that lowers a default).
- **Sources:** our design.
- **Baseline:** `[ ]` no templates.
- **Arabic and RTL:** The editor labels are Arabic and setting names come from the settings catalog.

### PRM-271 A template cannot grant access

- **Parent / sub-features:** children PRM-271.1 (rule), PRM-271.2 (crafted), PRM-271.3 (check)
- **What it does:** Applying a template creates no grant, invite or share, and a template file containing one is refused rather than ignored.
- **Rules and edge cases:**
  - 1. The parser rejects any key that is not in the allowed schema, including `members`, `grants`, `shares` and `tokens`.
  - 2. A rejected file is refused whole with a sentence naming the first offending key, and nothing is created.
  - 3. The refusal is the same whether the file was hand-edited or produced by another tool.
  - 4. Applying a template creates the structure and the settings and leaves sharing off, which the preview states.
  - 5. A template cannot set the workspace region or the seat limit, since those are creation-time choices (PRM-221, PRM-106).
  - 6. A test asserts that applying a template with a hand-added `grants` array creates no grant rows.
- **Data:** no new table.
- **API and events:** the apply route validates strictly.
- **UI:** The preview stating that sharing stays off.
- **Repo placement:** `packages/core/src/templates/validate.ts` (new).
- **Dependencies:** PRM-270, PRM-010, PRM-085.
- **Acceptance:**
  - [ ] Unknown keys are rejected.
  - [ ] The first offending key is named.
  - [ ] Hand-edited and generated files behave the same.
  - [ ] Sharing stays off after apply.
  - [ ] Region and seats are not settable.
  - [ ] The no-grants test exists.
- **Test plan:** the no-grants test in CI, manual script (apply a tampered template).
- **Sources:** our design.
- **Baseline:** `[ ]` no templates.
- **Arabic and RTL:** The refusal sentence names the key in Latin inside an Arabic sentence.

### PRM-272 A template can be shared as a file

- **Parent / sub-features:** children PRM-272.1 (export), PRM-272.2 (no secrets), PRM-272.3 (provenance)
- **What it does:** A template can be exported as a file and imported elsewhere, and the file carries a provenance block naming the author and the save time.
- **Rules and edge cases:**
  - 1. The export is the same JSON the editor saves, with a provenance block added.
  - 2. The provenance block holds the author's display name, the workspace name, the save time and a hash of the payload.
  - 3. The block is not trusted on import; it is displayed as a claim and marked as such.
  - 4. The hash is recomputed on import and a mismatch is shown as a warning, which the importer can accept.
  - 5. A template exported from a workspace does not carry that workspace's id, since an id would let an import target the source.
  - 6. A test asserts that an exported template contains no address, no workspace id and no item id.
- **Data:** the template file.
- **API and events:** `GET /api/templates/:id/export`.
- **UI:** The provenance block in the preview, labelled as a claim.
- **Repo placement:** `packages/core/src/templates/export.ts` (new).
- **Dependencies:** PRM-270, PRM-073, PRM-010.
- **Acceptance:**
  - [ ] The export equals the editor file plus provenance.
  - [ ] Four provenance fields.
  - [ ] Provenance is shown as a claim.
  - [ ] The hash mismatch warns and can be accepted.
  - [ ] No workspace or item ids.
  - [ ] The id test exists.
- **Test plan:** the id test in CI, manual script (export and re-import a template).
- **Sources:** our design.
- **Baseline:** `[ ]` no export.
- **Arabic and RTL:** The claim label is one Arabic word before the block.

### PRM-273 Importing a template is hostile input

- **Parent / sub-features:** children PRM-273.1 (limits), PRM-273.2 (blocks), PRM-273.3 (preview)
- **What it does:** An imported template is parsed with the same distrust as any other file, with size limits, a block allowlist and a preview before anything is created.
- **Rules and edge cases:**
  - 1. Limits: 5 MB file size, 2,000 items, depth 12, and 50 settings keys.
  - 2. Only known block types are accepted, and an unknown block type is dropped with a count in the preview.
  - 3. No block may carry HTML, a script, an embed, a form or a remote image reference, per PRM-071 and PRM-074.
  - 4. A remote image reference is replaced with a placeholder and the count is shown.
  - 5. The preview lists item count, settings that will change, dropped blocks and placeholder images before the apply action.
  - 6. Apply requires the preview to have been shown, which the route enforces with a token from the preview call.
- **Data:** no new table.
- **API and events:** `POST /api/templates/preview`, `POST /api/templates/apply`.
- **UI:** The preview with four counts and the apply action.
- **Repo placement:** `packages/core/src/templates/validate.ts`, `apps/web/src/app/(app)/templates/`.
- **Dependencies:** PRM-271, PRM-071, PRM-074.
- **Acceptance:**
  - [ ] Four limits.
  - [ ] Unknown blocks are dropped and counted.
  - [ ] Five prohibited constructs.
  - [ ] Remote images become placeholders.
  - [ ] The preview lists four things.
  - [ ] Apply needs a preview token.
- **Test plan:** integration test with a tampered file, manual script (import a template with a script block).
- **Sources:** our design.
- **Baseline:** `[ ]` no import.
- **Arabic and RTL:** The four counts are labelled in Arabic and the apply label is one verb.

### PRM-274 Where templates come from

- **Parent / sub-features:** children PRM-274.1 (sources), PRM-274.2 (built in), PRM-274.3 (no marketplace)
- **What it does:** Templates come from the workspace, from a file, or from a small built-in set, and there is no marketplace in release 1.
- **Rules and edge cases:**
  - 1. Sources: workspace templates, an imported file, and the built-in set.
  - 2. The built-in set ships with the app, is versioned with it, and is the only source that is not marked as a claim.
  - 3. There is no marketplace, no template gallery from other users, and no ranking, since each would need moderation.
  - 4. A workspace template is visible to its members and editable by admins.
  - 5. A built-in template cannot be edited, and using it creates a workspace copy that can be edited.
  - 6. The source of the template in use is recorded on the workspace as a note, not as a permanent link.
- **Data:** `templates.source` (`workspace`, `file`, `builtin`).
- **API and events:** none.
- **UI:** Three source sections on the templates page.
- **Repo placement:** `packages/core/src/templates/index.ts`, `apps/web/src/app/(app)/templates/`.
- **Dependencies:** PRM-270, PRM-272, PRM-115.
- **Acceptance:**
  - [ ] Three sources.
  - [ ] Built-ins are versioned and not claims.
  - [ ] No marketplace or gallery.
  - [ ] Workspace templates are member visible and admin editable.
  - [ ] Built-ins are copied on use.
  - [ ] The source is a note on the workspace.
- **Test plan:** manual script (use a built-in and edit the copy), integration test on visibility.
- **Sources:** our design.
- **Baseline:** `[ ]` no templates.
- **Arabic and RTL:** The three section headings are Arabic and built-in names are as authored.

### PRM-275 Applying a template to an existing workspace

- **Parent / sub-features:** children PRM-275.1 (scope), PRM-275.2 (conflicts), PRM-275.3 (undo)
- **What it does:** A template can be applied to an existing workspace, and it adds structure and settings without touching existing items or removing anyone.
- **Rules and edge cases:**
  - 1. The apply creates a new top-level folder named after the template and its date, and nothing existing is modified.
  - 2. Settings that the template sets are applied only where the workspace has no explicit value, and the preview lists which will change.
  - 3. A setting already set to a stricter value is not loosened, and the preview says so.
  - 4. Applying never removes a member, a grant or an item.
  - 5. The apply is one transaction, so a failure leaves neither the folder nor the settings.
  - 6. The folder can be deleted as a normal folder, which is the undo.
- **Data:** no new table.
- **API and events:** the apply route with a workspace target.
- **UI:** The preview listing settings changes and the folder name.
- **Repo placement:** `packages/core/src/templates/apply.ts` (new).
- **Dependencies:** PRM-273, PRM-142, PRM-236.
- **Acceptance:**
  - [ ] A new folder, nothing modified.
  - [ ] Only unset settings change.
  - [ ] Stricter values are kept.
  - [ ] Nothing is removed.
  - [ ] The apply is one transaction.
  - [ ] Deleting the folder is the undo.
- **Test plan:** integration test on a workspace with existing settings, manual script (apply and delete the folder).
- **Sources:** our design.
- **Baseline:** `[ ]` no apply to existing.
- **Arabic and RTL:** The folder name combines the template name with a date in the app's digit style.

### PRM-276 Template updates do not reach existing workspaces

- **Parent / sub-features:** children PRM-276.1 (rule), PRM-276.2 (notice), PRM-276.3 (manual)
- **What it does:** Editing a template does not change any workspace created from it, and the only path is a manual re-apply.
- **Rules and edge cases:**
  - 1. A workspace created from a template keeps its own copy of everything, so a template edit affects nothing.
  - 2. The template page shows how many workspaces were created from it, as a count and no names.
  - 3. An admin can copy the new version into a workspace by re-applying, which follows PRM-275.
  - 4. The notice about a new version goes only to template owners, not to workspace owners, since a change may not concern them.
  - 5. A template version is recorded on each apply, so a later audit can tell which version a folder came from.
  - 6. There is no automatic update path and no such option in settings.
- **Data:** `templates.version`, item metadata recording the apply.
- **API and events:** none.
- **UI:** The use count on the template page.
- **Repo placement:** `packages/core/src/templates/apply.ts`.
- **Dependencies:** PRM-275, PRM-274, PRM-043.
- **Acceptance:**
  - [ ] No propagation.
  - [ ] The use count is shown without names.
  - [ ] Re-apply is the path.
  - [ ] Owners of templates get the notice only.
  - [ ] The version is recorded per apply.
  - [ ] No automatic update exists.
- **Test plan:** integration test on propagation, manual script (edit a template and check a workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` no versions.
- **Arabic and RTL:** The use count uses the Arabic plural form.

### PRM-277 Templates and the audit log

- **Parent / sub-features:** children PRM-277.1 (events), PRM-277.2 (no content), PRM-277.3 (retention)
- **What it does:** Template saves, exports and applies are audited with counts and ids, and the audit log never holds the template body.
- **Rules and edge cases:**
  - 1. Events: `template.saved`, `template.exported`, `template.applied`, `template.refused`.
  - 2. An applied event carries the template id, the version and the created item count.
  - 3. A refused event carries the offending key name and no body.
  - 4. The template body is never written to the audit log, since it may contain sample content.
  - 5. The events follow the workspace audit retention (PRM-116).
  - 6. A test asserts that no audit event body contains a template payload field.
- **Data:** `audit_events`.
- **API and events:** the handlers write the events.
- **UI:** The events appear in the workspace log.
- **Repo placement:** `packages/core/src/templates/index.ts`, `packages/core/src/audit/write.ts`.
- **Dependencies:** PRM-270, PRM-042, PRM-078.
- **Acceptance:**
  - [ ] Four events.
  - [ ] The apply event carries three facts.
  - [ ] The refusal names the key only.
  - [ ] No body in the log.
  - [ ] Retention follows the workspace rule.
  - [ ] The body test exists.
- **Test plan:** the body test in CI, manual script (apply a template and read the log entry).
- **Sources:** our design.
- **Baseline:** `[ ]` no events.
- **Arabic and RTL:** Event labels are four fixed Arabic phrases.

### PRM-278 Deleting a template

- **Parent / sub-features:** children PRM-278.1 (effect), PRM-278.2 (confirm), PRM-278.3 (record)
- **What it does:** Deleting a template removes it from the list and changes nothing in any workspace created from it.
- **Rules and edge cases:**
  - 1. Only the template owner or a workspace admin can delete a template.
  - 2. The confirmation names the use count so the person knows how many workspaces came from it.
  - 3. Deleting does not touch workspaces, folders or settings.
  - 4. A deleted template's applies remain in the audit log with the template id, and the log shows the id without a name.
  - 5. A built-in template cannot be deleted.
  - 6. The deletion is audited with the actor and the use count.
- **Data:** `templates.deleted_at`.
- **API and events:** `DELETE /api/templates/:id`; audit `template.deleted`.
- **UI:** The delete action with the use count.
- **Repo placement:** `packages/core/src/templates/index.ts`, `apps/web/src/app/(app)/templates/`.
- **Dependencies:** PRM-276, PRM-274, PRM-042.
- **Acceptance:**
  - [ ] Two roles can delete.
  - [ ] The use count is shown.
  - [ ] No workspace is touched.
  - [ ] The audit keeps the id without a name.
  - [ ] Built-ins cannot be deleted.
  - [ ] The deletion is audited with the count.
- **Test plan:** integration test on the built-in case, manual script (delete a used template).
- **Sources:** our design.
- **Baseline:** `[ ]` no deletion.
- **Arabic and RTL:** The confirmation sentence uses a numeral and the Arabic plural form.

### PRM-279 A template is not a security control

- **Parent / sub-features:** children PRM-279.1 (statement), PRM-279.2 (copy), PRM-279.3 (review)
- **What it does:** The product says a template sets a starting point and does not enforce anything after the workspace exists.
- **Rules and edge cases:**
  - 1. The templates page carries one line saying a template is a starting point and later changes are the workspace's own.
  - 2. No copy says a template enforces, locks or guarantees a setting.
  - 3. The line appears in the preview before applying.
  - 4. The line is reviewed with the security copy rule (PRM-089).
  - 5. A support answer for the common question says the same thing.
  - 6. The statement is true of the implementation, since applying copies values and keeps no link (PRM-276).
- **Data:** no table.
- **API and events:** none.
- **UI:** The line on the page and in the preview.
- **Repo placement:** `apps/web/src/app/(app)/templates/`, `apps/web/src/i18n/`.
- **Dependencies:** PRM-276, PRM-270, PRM-089.
- **Acceptance:**
  - [ ] The line exists in both languages.
  - [ ] Three forbidden words are absent.
  - [ ] The line appears in the preview.
  - [ ] The review is part of the copy check.
  - [ ] The support answer matches.
  - [ ] The statement matches the implementation.
- **Test plan:** catalog grep for the forbidden words, manual script (read the preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no template module exists in `packages/core/src/` (verified).
- **Arabic and RTL:** The line is one Arabic sentence kept under 110 characters.
