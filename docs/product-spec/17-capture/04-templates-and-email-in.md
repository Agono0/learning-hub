# 17.4 Capture templates and email-in

**Status:** reachable - `apps/web/app/settings/capture/page.tsx` exists and the import graph reaches it; `packages/core/tests/template-gallery.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap5-templates-clipping-capture-v2.md` sections 3 to 9 (template lifecycle notes, provisional, dated) and `../research/obsidian-inventory-13-templates.md` (docs only). Template lifecycle rules that belong to the editor are in area 02; this file covers the capture side.

### TPL-001 Template applied at capture time

- **Parent / sub-features:** TPL-000 capture templates. Children TPL-002 variables, TPL-003 database defaults, TPL-004 dynamic blocks.
- **What it does:** A clip, a quick capture or an email-in item can be created from a chosen template, which prefills the title pattern, the body skeleton and the properties.
- **Rules and edge cases:**
  1. The template list in the clipper shows only templates the destination supports.
  2. Applying a template never overwrites text the user already typed; it fills empty fields only.
  3. A template with a required property that has no value blocks the save with the property named.
  4. The last template used per destination is preselected.
  5. Removing a template from the gallery does not change items already created with it.
- **Data:** `capture_templates(id, name, destination_type, title_pattern, body, properties, created_at)` in migration `040` (placeholder).
- **API and events:** `GET /api/capture/templates?destination=`, applied inside `POST /api/clip`; event `template.applied`.
- **UI:** template select in the popup and in the capture box, with a preview of the filled result.
- **Repo placement:** `packages/core/src/capture/templates.ts` (new), extension `apps/extension/src/popup.ts` (existing), tests `packages/core/tests/capture-templates.test.ts` (new).
- **Dependencies:** CLP-001, QCP-001.
- **Acceptance:**
  - [ ] Only supported templates are listed per destination.
  - [ ] Typed text is never overwritten.
  - [ ] A missing required property blocks with its name.
  - [ ] The last template per destination is preselected.
- **Test plan:** unit on the fill rule, extension test, manual with two destinations.
- **Sources:** our design; template lifecycle differences are described in `../research/gap5-templates-clipping-capture-v2.md` sections 3 to 5 as ideas only.
- **Baseline:** `[x]` the templates a destination supports, the fill that never overwrites typed text, the required property that blocks the save, the preselected last template and the item that outlives its template are in `packages/core/src/capture/template-apply.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the clipper list that renders them is `[ ]`.
- **Arabic and RTL:** the title pattern fills with Arabic text and the preview mirrors.

### TPL-002 Closed variable list with visible unknown variables

- **Parent / sub-features:** TPL-001.
- **What it does:** Templates use a closed list of variables: title, url, site, date, time, selection, clipboard, source app. An unknown variable is written as typed and flagged in the editor.
- **Rules and edge cases:**
  1. The list is fixed and documented in the template editor with one example per variable.
  2. An unknown variable is never silently blanked; it renders literally and the editor shows a warning with its position.
  3. A variable that has no value at capture time renders as an empty string and the item is marked with a missing-field note.
  4. Date variables follow the user's calendar choice from ARS-008 and the locale format.
  5. Variable names are case sensitive and use a single syntax, `{{name}}`.
- **Data:** none beyond the template body.
- **API and events:** validation in `POST /api/capture/templates` with a list of unknown variables.
- **UI:** template editor with a variable picker and inline warnings.
- **Repo placement:** `packages/core/src/capture/template-vars.ts` (new), page `apps/web/app/settings/templates/page.tsx` (new), tests `packages/core/tests/template-vars.test.ts` (new).
- **Dependencies:** TPL-001, ARS-008.
- **Acceptance:**
  - [ ] An unknown variable renders literally and is flagged.
  - [ ] A missing value marks the item.
  - [ ] Dates follow the calendar setting.
  - [ ] Only the `{{name}}` syntax is accepted.
- **Test plan:** unit over 12 templates, editor test for the warning, manual.
- **Sources:** our design; variable sets in clippers are described in `../research/obsidian-inventory-14-web-clipper.md` section 7 (docs only) as an idea.
- **Baseline:** `[x]` the closed variable list with an example each, the `{{name}}` syntax, the unknown variable left literal with its position, the missing value that becomes empty with a note and the date variable bound to the calendar choice are in `packages/core/src/capture/template-vars.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the editor that shows them is `[ ]`.
- **Arabic and RTL:** an Arabic date variable renders with Arabic month names and locale numerals.

### TPL-003 Database default property set

- **Parent / sub-features:** TPL-001, area 03.
- **What it does:** A database can define a default property set for rows created by capture, forms or automation, and changing it never rewrites existing rows unless the user asks.
- **Rules and edge cases:**
  1. Defaults apply only at creation, never on update.
  2. A default that conflicts with a value the user set wins for the user's value.
  3. Changing the default shows how many future rows it affects, not how many existing rows.
  4. A bulk apply to existing rows is a separate action with a preview and a count.
  5. A default value that references a deleted option is cleared with a warning.
- **Data:** `database_defaults(database_id, property_id, value_json)` in migration `040` (placeholder).
- **API and events:** `PUT /api/databases/:id/defaults`; event `database.defaults.changed`.
- **UI:** database settings, Defaults tab, with a row preview.
- **Repo placement:** `packages/core/src/capture/database-defaults.ts` (new), handler `apps/web/src/server/handlers/databases/defaults/route.ts` (new), tests `packages/core/tests/database-defaults.test.ts` (new).
- **Dependencies:** CLP-003, area 03.
- **Acceptance:**
  - [ ] Defaults apply only on create.
  - [ ] A user value wins over a default.
  - [ ] Bulk apply is separate and previewed.
  - [ ] A deleted option clears with a warning.
- **Test plan:** unit on precedence, handler test, manual with a 50 row database.
- **Sources:** our design; database template defaults are described in `../research/gap5-templates-clipping-capture-v2.md` section 5 (Coda) as an idea only.
- **Baseline:** `[x]` defaults applied at creation only, the person's value winning, the future row count with no existing row count, the bulk apply preview and the orphaned default cleared with a warning are in `packages/core/src/capture/template-defaults.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the database property editor is `[ ]`.
- **Arabic and RTL:** default values render in the database direction and select options are translated only if the option label is translated by the user.

### TPL-004 Dynamic blocks: expand once or stay live

- **Parent / sub-features:** TPL-001, area 02.
- **What it does:** A template can contain a block that expands to current query results or the current date. The template records whether it expands once at insertion or stays live.
- **Rules and edge cases:**
  1. The default is expand once; a live block must be chosen explicitly and is labeled in the editor.
  2. A live block records the query, not the results, so it re-evaluates on open.
  3. A live block that fails to evaluate shows its last result with a stale marker.
  4. Changing a template's dynamic block does not change items already created.
  5. A live block inside an exported markdown file becomes a static snapshot with a note.
- **Data:** block attribute `dynamic: once|live` with the query payload.
- **API and events:** none beyond block storage.
- **UI:** block settings toggle and a live badge in the editor.
- **Repo placement:** `packages/core/src/capture/dynamic.ts` (new), `apps/web/src/components/Editor.tsx` (existing, verify), tests `packages/core/tests/dynamic-blocks.test.ts` (new).
- **Dependencies:** TPL-001, area 03 queries.
- **Acceptance:**
  - [ ] The default expands once.
  - [ ] A live block re-evaluates on open.
  - [ ] A failed evaluation shows the last result with a stale marker.
  - [ ] An export turns a live block into a snapshot.
- **Test plan:** unit on the evaluator, e2e insert and reopen, export test.
- **Sources:** our design; the live versus once distinction is an idea taken from query-in-block behavior in `../research/logseq-inventory-02-queries.md` (docs only), not adopted as a rule.
- **Baseline:** `[x]` expand once by default with live chosen on purpose and labelled, the live block storing its query, the failed block showing its last result with a stale marker, created items unchanged and the export snapshot are in `packages/core/src/capture/template-blocks.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the block editor is `[ ]`.
- **Arabic and RTL:** the live badge is translated and the query result follows the block direction.

### TPL-005 Template gallery lifecycle

- **Parent / sub-features:** TPL-001, area 07.
- **What it does:** A gallery lets a user install, preview, update and remove templates without touching items already created from them.
- **Rules and edge cases:**
  1. Install adds the template to the user's list with the source and version recorded.
  2. Update is offered only when the version differs, and shows a diff of the body.
  3. Removing a template never removes items created from it.
  4. A template from the gallery is a copy, not a live link; a later gallery change does not reach the user unless they update.
  5. A template that uses an unknown variable or a paid dependency is refused at install with the reason.
- **Data:** `capture_templates.source, source_version` columns.
- **API and events:** `POST /api/capture/templates/install`, `POST /api/capture/templates/:id/update`; event `template.installed`.
- **UI:** gallery list with preview, install, update and remove actions.
- **Repo placement:** `apps/web/app/templates/page.tsx` (new), core `packages/core/src/capture/gallery.ts` (new), tests `packages/core/tests/template-gallery.test.ts` (new).
- **Dependencies:** TPL-001, area 07.
- **Acceptance:**
  - [ ] Install records source and version.
  - [ ] Update shows a diff.
  - [ ] Remove leaves created items untouched.
  - [ ] A template with a paid dependency is refused.
- **Test plan:** unit on the version comparison, e2e install and update, manual remove.
- **Sources:** our design; gallery lifecycle notes in `../research/gap5-templates-clipping-capture-v2.md` sections 4 and 5 as ideas only.
- **Baseline:** `[x]` install as a copy with source and version, the update offered only on a version change, removal that keeps items, the gallery change that reaches only an updated copy and the install refused for an unknown variable or a paid dependency are in `packages/core/src/capture/template-gallery.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the gallery screen is `[ ]`.
- **Arabic and RTL:** template names and descriptions render in the gallery language, with the original title kept as a subtitle.

### TPL-006 Template preview with sample data

- **Parent / sub-features:** TPL-001.
- **What it does:** The template editor shows a live preview filled with sample values, so a user sees the result before saving the template.
- **Rules and edge cases:**
  1. Sample values are a fixed set, not a random generator, so screenshots and tests are stable.
  2. The preview updates as the user types, debounced at 200 ms.
  3. A variable with no sample value shows its name in brackets.
  4. The preview renders in the interface direction and offers a toggle for the content direction.
  5. A template over 10,000 characters previews the first 2,000 with a note.
- **Data:** none.
- **API and events:** client-side render only.
- **UI:** split editor with preview pane, collapsible on narrow screens.
- **Repo placement:** `apps/web/app/settings/templates/page.tsx` (new), `apps/web/src/components/TemplatePreview.tsx` (new), tests `apps/web/tests/template-preview.test.ts` (new).
- **Dependencies:** TPL-002.
- **Acceptance:**
  - [ ] The preview uses fixed sample values.
  - [ ] Typing updates the preview within 300 ms.
  - [ ] An unknown variable shows in brackets.
  - [ ] A long template truncates with a note.
- **Test plan:** UI test with a snapshot, manual in both directions.
- **Sources:** our design.
- **Baseline:** `[x]` the fixed sample values, the 200 ms debounce, the unknown variable shown in brackets, the direction toggle and the 2000 character cut with a note are in `packages/core/src/capture/template-preview.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the editor pane that renders the preview is `[ ]`.
- **Arabic and RTL:** the preview direction toggle covers a template written in Arabic for a Latin interface.

### TPL-007 Template conflict with a destination schema

- **Parent / sub-features:** TPL-001, TPL-003.
- **What it does:** When a database schema changes, a template that references a removed property or option is marked broken and cannot be applied until it is fixed.
- **Rules and edge cases:**
  1. A schema change marks affected templates within one second of the change.
  2. A broken template shows the missing property name and a one-click fix that removes the reference.
  3. Applying a broken template is blocked with the reason, never silently partial.
  4. A fix keeps a copy of the previous version for 30 days.
  5. A template referencing an option that was renamed is remapped, not broken.
- **Data:** `capture_templates.broken_refs` JSON column.
- **API and events:** schema change event `database.schema.changed` triggers validation.
- **UI:** template list with a broken badge and a fix dialog.
- **Repo placement:** `packages/core/src/capture/template-validate.ts` (new), tests `packages/core/tests/template-validate.test.ts` (new).
- **Dependencies:** TPL-003.
- **Acceptance:**
  - [ ] A removed property marks the template broken.
  - [ ] A broken template cannot be applied.
  - [ ] The fix keeps a 30 day copy.
  - [ ] A renamed option is remapped.
- **Test plan:** unit on validation, handler test on schema change, manual fix flow.
- **Sources:** our design.
- **Baseline:** `[x]` the missing property after remapping a renamed one, the blocked apply with the reason, the one-click fix that removes the reference, the previous version kept 30 days and the one second marking window are in `packages/core/src/capture/template-schema.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the schema change watcher is `[ ]`.
- **Arabic and RTL:** the missing property name is shown in the database language.

### TPL-008 Template import and export

- **Parent / sub-features:** TPL-001, area 15.
- **What it does:** A template exports as a single JSON file and imports on another account, with its variables and property references checked on import.
- **Rules and edge cases:**
  1. The file carries a version field and a schema reference by name, not by id.
  2. Import maps property names to the target database and reports unmapped ones.
  3. Import never overwrites an existing template with the same name; it offers rename or replace.
  4. A file over 1 MB is refused with the limit named.
  5. The export includes no user data, only the template.
- **Data:** none.
- **API and events:** `GET /api/capture/templates/:id/export`, `POST /api/capture/templates/import`.
- **UI:** export button and import dialog with a mapping table.
- **Repo placement:** `packages/core/src/capture/template-file.ts` (new), tests `packages/core/tests/template-file.test.ts` (new).
- **Dependencies:** TPL-005, area 15.
- **Acceptance:**
  - [ ] Export contains no user data.
  - [ ] Import maps properties by name and reports misses.
  - [ ] Import never overwrites without a choice.
  - [ ] A 1 MB limit is enforced.
- **Test plan:** round trip test, manual import into a different account.
- **Sources:** our design.
- **Baseline:** `[x]` the version field with the schema named, the import mapping with unmapped properties reported, the collision that offers rename or replace, the 1 MB refusal with the limit named and the export that carries no user data are in `packages/core/src/capture/template-file.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the file picker and the writer are `[ ]`.
- **Arabic and RTL:** the exported JSON keeps Arabic text unescaped and the file is UTF-8.

### EML-001 Private capture address with rotation

- **Parent / sub-features:** EML-000 email-in. Children EML-002 body mapping, EML-003 forwarded mail, EML-004 limits, EML-005 untrusted content.
- **What it does:** Each account gets a private address that saves mail into the inbox. The address can be rotated, and mail from unknown senders is held rather than saved unless the user allows all senders.
- **Rules and edge cases:**
  1. The address is a random token at a domain we control and contains no account id.
  2. Rotation issues a new address and keeps the old one alive for 24 hours with a notice (proposal).
  3. Held mail is listed in settings with sender, subject and a release action.
  4. A sender allow list and a block list are both supported.
  5. Mail to a rotated address after the grace period is rejected with a bounce message.
  6. The address is shown masked in the UI with a copy action.
- **Data:** `capture_addresses(id, user_id, token_hash, created_at, retired_at)` and `held_mail(id, address_id, from_address, subject, received_at, state)` in migration `040` (placeholder).
- **API and events:** `POST /api/capture/address/rotate`, `POST /api/capture/held/:id/release`; events `capture.mail.received`, `capture.address.rotated`.
- **UI:** settings section with the masked address, copy, rotate and the held list.
- **Repo placement:** server route `apps/server/src/routes/capture-mail.ts` (new), core `packages/core/src/capture/mail-address.ts` (new), page `apps/web/app/settings/capture/page.tsx` (new).
- **Dependencies:** area 11 tokens, EML-004.
- **Acceptance:**
  - [ ] The address contains no account id.
  - [ ] Rotation keeps the old address for 24 hours.
  - [ ] Held mail is listed with a release action.
  - [ ] Mail to a retired address bounces after the grace period.
- **Test plan:** handler test with a signed fixture, manual send from three mail clients, rotation test.
- **Sources:** our design; mail-in capture appears in `../research/evernote-inventory-01-notes.md` (docs only) as an idea.
- **Baseline:** `[x]` the random token with no account id, rotation with the 24 hour grace and its notice, held mail listed with a release action, the allow and block lists with the block list winning, the bounce after the grace period and the masked display with a copy action are in `packages/core/src/capture/mail-address.ts`, covered by `packages/core/tests/templates-email-in.test.ts`. The receiver is now `POST /api/capture/mail/inbound` (`apps/web/src/server/handlers/capture/mail/inbound/route.ts`), off unless `CAPTURE_MAIL_INBOUND` is on and authenticated by the per-address token plus the provider shared secret: `inboundRefusal` gates the address, `afterGrace` refuses a rotated one past its grace, the block list is stored in `capture_mail_rules` and `blockedSender` bounces, and held mail is listed from `capture_mail_held` (test `apps/web/tests/capture-mail-inbound-api.test.ts`). The settings screen is `[x]` (`apps/web/src/components/capture/CaptureMailPanel.tsx`, covered by `apps/web/tests/dom/capture-mail-panel.test.tsx` and `apps/web/tests/capture-mail-settings-api.test.ts`); the mail receiving domain is `[ ]`, which is the provider choice and the MX record, deployment rather than code.
- **Arabic and RTL:** the address is Latin and stays LTR; the settings copy is translated.

### EML-002 Subject, body and attachment mapping

- **Parent / sub-features:** EML-001.
- **What it does:** The subject becomes the title, the HTML or text body becomes the page body after sanitization, and attachments are stored with size and type checks.
- **Rules and edge cases:**
  1. An HTML body is sanitized by the same path as CLP-006; a text body is stored as plain text with link detection.
  2. Inline images referenced by `cid:` are extracted and re-linked in the body.
  3. Attachments over 25 MB each and 50 MB total are dropped with a note naming them.
  4. An attachment type not in the allowed list is stored but not previewed, with a warning.
  5. A subject over 200 characters is trimmed with an ellipsis and the full subject kept in a property.
  6. An empty body creates a page with the title and an empty body, marked as such.
- **Data:** body and attachment rows through the existing ingest path.
- **API and events:** inbound mail handler; event `capture.mail.parsed`.
- **UI:** inbox item with attachments listed and a warning line for dropped files.
- **Repo placement:** `apps/server/src/routes/capture-mail.ts` (new), core `packages/core/src/capture/mail-parse.ts` (new), tests `packages/core/tests/mail-parse.test.ts` (new).
- **Dependencies:** EML-001, CLP-006.
- **Acceptance:**
  - [ ] An HTML body is sanitized.
  - [ ] Inline `cid:` images are re-linked.
  - [ ] Oversize attachments are dropped with a note.
  - [ ] A long subject is trimmed and kept in a property.
- **Test plan:** fixture mails for 6 shapes, handler test, manual with a real mail.
- **Sources:** our design.
- **Baseline:** `[x]` the subject trimmed at 200 with the full one kept, the inline `cid:` image extracted and re-linked, the 25 MB per attachment and 50 MB total drops with their note, the unpreviewable type stored with a warning, the empty body marked and the body sent down the clip sanitize path are in `packages/core/src/capture/mail-mapping.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the mail receiver itself is `[ ]`.
- **Arabic and RTL:** an Arabic subject and body keep direction, and the HTML sanitizer keeps `dir` attributes.

### EML-003 Forwarded mail keeps original sender and date

- **Parent / sub-features:** EML-002.
- **What it does:** A forwarded message stores the original sender, subject and date in properties, and the original body is kept as quoted content rather than being mixed into the new body.
- **Rules and edge cases:**
  1. Detection uses the forwarded header block when present, and the quoted lines otherwise.
  2. The original sender is stored as text, never as a contact link, unless the user confirms.
  3. Tracking pixels are stripped before storage; remote images are not fetched.
  4. A forward chain deeper than 5 levels is flattened with a note.
  5. The original date is stored as a date property in the user's calendar setting.
- **Data:** properties `original_sender`, `original_subject`, `original_date` on the item.
- **API and events:** part of the mail parse; event `capture.mail.forwarded`.
- **UI:** item properties block showing the original fields.
- **Repo placement:** `packages/core/src/capture/mail-parse.ts` (new), tests `packages/core/tests/mail-forward.test.ts` (new).
- **Dependencies:** EML-002.
- **Acceptance:**
  - [ ] The original sender is detected from the header block.
  - [ ] Tracking pixels are stripped.
  - [ ] A deep chain is flattened with a note.
  - [ ] The original date follows the calendar setting.
- **Test plan:** fixtures for 4 forward styles, manual with Gmail and Outlook forwards.
- **Sources:** our design.
- **Baseline:** `[x]` the header block read before the quoted lines, the original sender kept as text unless confirmed, the tracking pixel stripped with no remote fetch, the chain flattened past five levels and the original date stored in the chosen calendar are in `packages/core/src/capture/mail-forward.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the import path that calls it is `[ ]`.
- **Arabic and RTL:** an Arabic forwarded header is detected by its localized labels, listed as an `[unverified]` pattern until tested.

### EML-004 Rate limits and size limits on the capture address

- **Parent / sub-features:** EML-001.
- **What it does:** The capture address has a rate limit and a daily size limit so it cannot be used to flood an account, and the limits are visible in settings.
- **Rules and edge cases:**
  1. Limits (proposal): 200 messages per day and 200 MB per day per account, 20 messages per hour per sender.
  2. Mail over a limit is held, not bounced, and the user sees a held count.
  3. The limits are shown in settings with the current day usage.
  4. A limit hit by an allow-listed sender notifies the user once per day.
  5. Limits reset at local midnight, not UTC.
- **Data:** usage counters per day and per sender.
- **API and events:** 429 equivalent on the mail path; event `capture.mail.limited`.
- **UI:** settings usage bars and a held count.
- **Repo placement:** `packages/core/src/capture/mail-limits.ts` (new), tests `packages/core/tests/mail-limits.test.ts` (new).
- **Dependencies:** EML-001.
- **Acceptance:**
  - [ ] Mail over a limit is held, not bounced.
  - [ ] Usage is visible in settings.
  - [ ] One notice per day per sender.
  - [ ] Reset happens at local midnight.
- **Test plan:** unit with a fake clock, handler test, manual.
- **Sources:** our design; numbers are proposals.
- **Baseline:** `[x]` the 200 messages and 200 MB a day and 20 an hour per sender, the hold instead of a bounce, the usage line, the allow-listed sender notified once a day, the local midnight reset and the held count are in `packages/core/src/capture/mail-limits.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the counters are `capture_mail_messages` read by `usageFor` in `packages/db/src/repos/capture-mail.ts`, and the receiver applies `mailLimit` to them (test `apps/web/tests/capture-mail-inbound-api.test.ts`). `usageLine`, the allow-list notice and the held count are the settings panel, `[ ]`.
- **Arabic and RTL:** usage numbers use locale numerals and the bars mirror.

### EML-005 Mail content is untrusted and never triggers automation alone

- **Parent / sub-features:** EML-002, area 14.
- **What it does:** Email content is treated as untrusted data. It cannot trigger an automation, a webhook or a share unless the user created a rule that explicitly names mail as a source.
- **Rules and edge cases:**
  1. The default is no automation from mail.
  2. A rule that names mail must be created by the user and shows a warning on save.
  3. A mail body containing an instruction-like sentence is stored as text and has no effect.
  4. Links in a mail body are stored as plain links and are not prefetched.
  5. A mail from a sender in the allow list still does not trigger automation unless the rule names that sender.
- **Data:** automation rules with `source` enum including `mail` (new value) in area 14.
- **API and events:** automation engine refuses `mail` sources by default.
- **UI:** rule editor with a mail source warning.
- **Repo placement:** `packages/core/src/capture/mail-policy.ts` (new), area 14 automation engine, tests `packages/core/tests/mail-policy.test.ts` (new).
- **Dependencies:** EML-002, area 14 AUT entries.
- **Acceptance:**
  - [ ] No automation runs from mail by default.
  - [ ] A mail rule needs an explicit user save with a warning.
  - [ ] Links are not prefetched.
  - [ ] An allow-listed sender still needs a named rule.
- **Test plan:** unit on the policy, e2e with a crafted mail, manual rule creation.
- **Sources:** our design; the untrusted content rule follows area 11 PRM-071.
- **Baseline:** `[x]` no automation by default, the mail rule that only the person can create with its warning, the instruction-like body stored and not run, the links stored plain with no prefetch and the allow-listed sender that still needs the rule to name it are in `packages/core/src/capture/mail-policy.ts`, covered by `packages/core/tests/templates-email-in.test.ts`; the rule editor that shows the warning is `[ ]`.
- **Arabic and RTL:** instruction-like Arabic text is stored as text with no special handling.
