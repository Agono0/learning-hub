# 14.3 Form publishing, responses and abuse control

**Status:** reachable - `apps/web/src/server/handlers/export/route.ts` exists and the import graph reaches it; `packages/core/tests/forms-publish.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens after a form is built: publishing, who can submit, what the owner sees, how responses are exported and how abuse is handled. The builder is in `02-form-builder-and-fields.md`; public page publishing for documents is in `04-public-sites-and-wikis.md`.

Read in the tree before writing:

- `packages/core/src/share-channels/`: `engine.ts` (visibility `link` or `invite`, invite tokens with the `lh2.` prefix and a minimum secret length of 8, manifest verification), `host-policy.ts` (`MAX_REDIRECT_HOPS = 3`, pinned host check), `bounded-body.ts`, `transport.ts`, `publish.ts`, `import.ts`.
- `packages/core/src/notification-center/`: `NOTIFICATION_CHANNELS`, `NOTIFICATION_CATEGORIES`, `notificationPrefsSchema`, `defaultNotificationPrefs`, `evaluateDelivery`, `deliverViaOs`, DND presets, `localDayBoundsIso`.
- `packages/core/src/permissions/index.ts`: the device permission catalog with `notifications` and `push` among `PERMISSION_IDS`.
- Handlers: `apps/web/src/server/handlers/export/route.ts` (exists), `apps/web/src/server/handlers/notifications/` (`log`, `prefs`).
- Tables: `notification_log`, `reminder_log`, `reminder_clicks`, `push_subscriptions` exist. No form or submission table exists.

### FRS-001 Publishing states and the submit link

- **Parent / sub-features:** root of 14.3. Children FRS-008 (closing), FRS-005 (abuse). Related PUB-001, PRM-013.
- **What it does:** A form is published as a link that anyone with the link can open, or as an invite-only link for named people. The state is one of draft, published or closed, and the link's behavior follows the state immediately.
- **Rules and edge cases:**
  - 1. Publishing is an explicit action with a confirmation that names what becomes reachable: the form's fields, its help text and its title.
  - 2. The link is a capability: it works without an account unless the form is invite-only. The confirmation says which.
  - 3. The published link id is unguessable and is separate from the form id, so the form id cannot be used to probe.
  - 4. Closing a form makes the link return the closed state at once, and the page states that the form no longer accepts answers.
  - 5. Reopening keeps the same link, so a link already sent keeps working; the alternative (a new link) is a separate action and is labelled.
  - 6. An invite-only form uses the invite token path already implemented for share channels: `lh2.` prefix, minimum secret length 8, and a token that can be revoked per recipient.
  - 7. Revoking one invite token leaves other invitees unaffected.
  - 8. A published form never exposes the database name, other rows or the workspace name.
  - 9. Unpublishing returns the same not-found response as a deleted form, so a closed form cannot be used to confirm that a workspace exists (PUB-022 for pages, same rule here).
  - 10. The link's page sets a restrictive referrer policy and no index meta tag by default.
- **Data:** `forms.state`, `forms.public_id`, `forms.public_id_rotated_at` (`new`); invite tokens reuse the share channel token table (`shareChannelManifests` and the invite path in `engine.ts`).
- **API and events:** `POST /api/forms/:id/publish`, `POST /api/forms/:id/close`, `POST /api/forms/:id/rotate-link` (`new`). Events `form.published`, `form.closed`, `form.link.rotated`.
- **UI:** publish sheet with the link, a copy action, the visibility choice, and a closed state page for submitters.
- **Repo placement:** core `packages/core/src/forms/publish.ts` (`new`) reusing `share-channels/engine.ts`, handler (`new`), public page `apps/web/app/f/[publicId]/page.tsx` (`new`), tests (`new`).
- **Dependencies:** FFM-009, PRM-013, PUB-022, FRS-002.
- **Acceptance:**
  - [ ] A closed form returns the closed state and accepts nothing.
  - [ ] Reopening keeps the same link.
  - [ ] Revoking one invite leaves others working.
  - [ ] An unpublish and a delete return the same not-found response.
  - [ ] The published page carries no index meta tag.
- **Test plan:** state transition tests; an invite revocation test; a response-identity test for the not-found path; a header test on the published page.
- **Sources:** our design; `engine.ts` and the invite rules were read in the tree. Sharing tiers in `../research/typeform-inventory-01-forms.md` are a comparison only, and no plan gating is adopted.
- **Baseline:** `[~]` the invite token and publish machinery exists for share channels; no form uses it.
- **Arabic and RTL:** The public page direction comes from the form's language; the copy action copies the raw URL as Latin text, and the closed state text is translated.

### FRS-002 The response inbox

- **Parent / sub-features:** FRS-001. Children FRS-002.1 (list), FRS-002.2 (detail), FRS-002.3 (triage).
- **What it does:** The owner reads submissions in the form's own screen, filtered and sorted, and each response shows the field labels from the version the submitter saw.
- **Rules and edge cases:**
  - 1. The list shows one row per submission with the submitted time, the first three answers and a status.
  - 2. Status values are new, read and archived; the state is per owner, not global.
  - 3. A response detail shows every field with its label from `form_version_id` (FFM-008 rule 3) and its value, plus the version link.
  - 4. Filters are by date range, by status and by any field value; the filter is a query over the rows, not a client-side pass over a page.
  - 5. The list paginates with a cursor and a bounded page size (API-003).
  - 6. Sorting is by submitted time by default and can be changed to a chosen field.
  - 7. A response from a form version whose field no longer exists still renders its label and value.
  - 8. Bulk archive is one action on a selection, and the selection is limited to a page.
  - 9. The inbox never shows a response to anyone without the database's read permission (PRM-004).
  - 10. Deleting a response deletes the row from the database, since the response is the row; the confirmation says so and offers archive instead.
- **Data:** the submission is a database row; `form_submissions` is not a second store, so the inbox reads rows with `form_id` and `form_version_id` metadata (`new` columns on the row or a side table).
- **API and events:** `GET /api/forms/:id/responses` (`new`), `PATCH /api/forms/:id/responses/:rowId` (`new`). Events `form.response.read`, `form.response.archived`.
- **UI:** response list page under `apps/web/app/forms/[id]/responses` (`new`), a detail sheet, and a filter bar.
- **Repo placement:** repo `packages/db/src/repos/forms.ts` (`new`), handler (`new`), page (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-008, API-003, PRM-004.
- **Acceptance:**
  - [ ] A response renders labels from its own version.
  - [ ] A filter runs server-side, proven by a query count test.
  - [ ] The list is cursor paginated with a bounded size.
  - [ ] A reader without permission sees no responses.
  - [ ] Deleting a response deletes the database row and offers archive first.
- **Test plan:** version label test; a pagination test; a permission test; a delete-versus-archive test.
- **Sources:** our design.
- **Baseline:** `[ ]` no response inbox exists.
- **Arabic and RTL:** Values render in their own direction inside the label row; the detail sheet mirrors and the date column stays at the reading start.

### FRS-003 Telling the owner a response arrived

- **Parent / sub-features:** FRS-001. Children FRS-003.1 (channel), FRS-003.2 (digest), FRS-003.3 (quiet hours).
- **What it does:** The owner is told when a response arrives, on a channel they chose, with a digest option so a busy form does not send a message per answer.
- **Rules and edge cases:**
  - 1. The notification uses the existing notification center, so the channel set is `NOTIFICATION_CHANNELS` and the category is a new form category (`proposal`).
  - 2. Delivery respects `evaluateDelivery`, including do-not-disturb presets, so a response at 3 AM does not ring a phone whose quiet hours are on.
  - 3. The default is one digest per day at a chosen hour, not one message per response, because a public form can produce hundreds.
  - 4. Immediate mode is available per form and states that it can be noisy.
  - 5. A digest counts responses and names the first three by time, and links to the inbox with the right filter applied.
  - 6. A notification body never contains answer text, since an answer may be sensitive; it names the form and the count.
  - 7. The notification log records what was sent, so a missed alert can be checked rather than guessed.
  - 8. Browser push requires the `push` permission from the catalog and asks through the existing permission prompt throttle.
  - 9. Turning notifications off for a form stops all channels for that form and keeps the log.
  - 10. A digest for a form with zero new responses is not sent.
- **Data:** `notification_log` (exists), `forms.settings.notify` (`new` field in settings JSON).
- **API and events:** the form settings route; delivery through `packages/core/src/notification-center/`. Events `form.response.notified`.
- **UI:** a notify section in the form settings with channel, mode (digest or immediate) and hour.
- **Repo placement:** `packages/core/src/notification-center/` (exists), `packages/core/src/forms/notify.ts` (`new`), handler `apps/web/src/server/handlers/notifications/` (exists), tests (`new`).
- **Dependencies:** FRS-002, NTF entries, PRM device permissions.
- **Acceptance:**
  - [ ] Quiet hours suppress an immediate message and the log shows why.
  - [ ] A digest for zero responses is not sent.
  - [ ] A notification body contains no answer text, proven by a fixture test.
  - [ ] Immediate mode can be turned on per form.
  - [ ] The log records channel and outcome.
- **Test plan:** delivery decision tests at the DND boundary; a digest composition test; a body content test; a log test.
- **Sources:** our design; the notification center and its decision function were read in the tree.
- **Baseline:** `[~]` the notification center, log and prefs exist; no form category or digest exists.
- **Arabic and RTL:** The digest is written in the owner's language; counts use their digits and the hour uses their clock format.

### FRS-004 One submission per answer set, even on a flaky connection

- **Parent / sub-features:** FFM-003. Children FRS-004.1 (key), FRS-004.2 (response), FRS-004.3 (client behavior).
- **What it does:** A submit that is retried by the network creates one row, not two, and the submitter sees the same confirmation both times.
- **Rules and edge cases:**
  - 1. The client generates an idempotency key per form session and sends it with the submit.
  - 2. The server stores the key with the row and returns the original result for a repeat within 24 hours (`proposal`).
  - 3. A repeat with the same key but a different body is refused as a conflict, since the two bodies cannot both be the answer.
  - 4. The key is scoped to the form, so two forms can share a key value without colliding.
  - 5. A double click on the submit button is blocked in the client as well, but the server rule is what makes it safe.
  - 6. The confirmation page is rendered from the stored row, so a retry shows the same reference.
  - 7. A submission that failed validation writes no key, so a corrected resubmit is a new submission.
  - 8. Draft submissions (FFM-004) use their own draft id and never an idempotency key.
  - 9. Keys are stored hashed, so a leaked table cannot be used to replay a submission.
  - 10. The rule applies to API submissions as well, where the caller supplies the key explicitly.
- **Data:** `form_submission_keys(form_id, key_hash, row_id, created_at)` (`new`), unique on form and key hash.
- **API and events:** the submit route reads the key header or body field (`new`). Event `form.submit.duplicate`.
- **UI:** submit button disabled after the first press, and a retry banner on network failure.
- **Repo placement:** core `packages/core/src/forms/idempotency.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FFM-003, API-006 for the API path.
- **Acceptance:**
  - [ ] The same key twice produces one row and the same confirmation.
  - [ ] The same key with a different body is refused as a conflict.
  - [ ] Keys are stored hashed.
  - [ ] A failed validation leaves no key.
  - [ ] Two forms with the same key value do not collide.
- **Test plan:** repeat submit test; conflict test; hash storage test; cross-form test.
- **Sources:** our design. The ping-then-pull and transaction-number dedupe described in `../research/gap4-forms-publishing-apis.md` is an idea input for the shape, and no vendor number is adopted.
- **Baseline:** `[ ]` no idempotency path exists.
- **Arabic and RTL:** No direction-specific behavior beyond the confirmation page following the form's language.

### FRS-005 Spam and abuse control on a public form

- **Parent / sub-features:** FRS-001. Children FRS-005.1 (honeypot), FRS-005.2 (rate limits), FRS-005.3 (challenge), FRS-005.4 (owner tools).
- **What it does:** A public form resists automated submissions with layered, cheap checks, and the owner can close it, rotate its link or clear a burst without losing real responses.
- **Rules and edge cases:**
  - 1. A honeypot field is present in the HTML and hidden from people; a submission that fills it is refused and counted.
  - 2. Rate limits apply per link and per client address, and the numbers are `[unverified]` until measured on our own infrastructure (FRM-004).
  - 3. A repeated identical body from the same address within a short window is refused as a duplicate burst, and the rule is stated in the form's help for the owner.
  - 4. A challenge is offered when the rate limit is approached, not only when it is hit, so a person is not blocked by someone else's burst.
  - 5. The challenge is a local, accessible proof of work or a simple question, never a third party widget that would break the no-paid-dependency rule.
  - 6. Refusals return a generic message and never reveal which check fired.
  - 7. The owner sees counts of refused submissions per day, so a spam wave is visible without reading logs.
  - 8. Clearing a burst archives matching responses in one action with a preview of the count, and the action is logged.
  - 9. Rotating the link stops the old link at once and invalidates invite tokens unless the owner keeps them.
  - 10. No check requires a cookie that would break a private browsing window, since a person in private mode is a legitimate submitter.
- **Data:** `form_abuse_events(id, form_id, kind, day, count)` (`new`) aggregated per day, no raw addresses stored beyond a salted hash.
- **API and events:** the submit path; `POST /api/forms/:id/rotate-link` (FRS-001); `POST /api/forms/:id/purge-burst` (`new`). Events `form.abuse.refused`, `form.burst.purged`.
- **UI:** an abuse panel in the form settings with the daily refusal counts and the purge action.
- **Repo placement:** core `packages/core/src/forms/abuse.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FRS-001, FFM-003, PRM-030.
- **Acceptance:**
  - [ ] A filled honeypot is refused and counted.
  - [ ] A refusal message does not name the check.
  - [ ] A person approaching the limit gets a challenge instead of a block.
  - [ ] The purge action previews its count and logs itself.
  - [ ] No raw address is stored, only a salted hash.
- **Test plan:** honeypot test; rate limit test with a fixed clock; challenge test; purge test; a storage inspection test for addresses.
- **Sources:** our design; the rate limit numbers are marked `[unverified]` because nothing was measured. Abuse mechanics in `../research/gap4-forms-publishing-apis.md` are a comparison only.
- **Baseline:** `[ ]` no abuse control exists.
- **Arabic and RTL:** The challenge question is generated in the form's language; the refusal message is translated and carries no layout that would reveal a hidden field.

### FRS-006 Who a submission is from, and what the submitter is told

- **Parent / sub-features:** FFM-001. Children FRS-006.1 (anonymous), FRS-006.2 (identified), FRS-006.3 (consent text).
- **What it does:** A form either accepts anonymous answers or requires a sign-in, and the submitter is told in one line what the owner will see, before they type anything.
- **Rules and edge cases:**
  - 1. Anonymous is the default. The form states that the owner will see the answers and the time, and will not see an account.
  - 2. Requiring sign-in is a per form setting, and the sign-in prompt explains why it is needed.
  - 3. A signed-in submission records the submitter's account id on the row; an anonymous one records none.
  - 4. The row is written as the form owner (FFM-001 rule 10), and the submitter identity is a field on the row, not an impersonation.
  - 5. Consent text is owner-authored, shown above the submit button, and is stored in the form version so an old response can be read with the text the person agreed to.
  - 6. A form that asks for sensitive personal data can be marked as such, and the published page then shows a warning line the owner cannot remove (`proposal`).
  - 7. The submitter's address is never shown to the owner unless the form has an email field.
  - 8. The confirmation page never shows other responses (FRM-008).
  - 9. An identified form cannot be made anonymous retroactively; changing the setting affects new submissions only.
  - 10. The submitter can ask the owner to delete their response through a link in the confirmation, and the request lands as a task for the owner (`proposal`).
- **Data:** `submissions.submitter_account_id` (nullable, `new`), `form_versions.consent_text` (`new`).
- **API and events:** the submit path; `POST /api/forms/:id/responses/:rowId/deletion-request` (`new`). Events `form.submit.identified`, `form.deletion.requested`.
- **UI:** a consent block above submit, a sign-in prompt when required, and a deletion request link on the confirmation.
- **Repo placement:** core `packages/core/src/forms/identity.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** PRM-004, FFM-008, FRS-002.
- **Acceptance:**
  - [ ] An anonymous submission stores no account id.
  - [ ] A signed-in submission stores one and the row is still owned by the form owner.
  - [ ] The consent text shown matches the version recorded on the response.
  - [ ] Changing the identity setting does not alter old responses.
  - [ ] The confirmation shows no other responses.
- **Test plan:** identity tests for both modes; a consent version test; a confirmation isolation test.
- **Sources:** our design; sharing visibility rules were read in `packages/core/src/share-channels/engine.ts`.
- **Baseline:** `[ ]` no submission identity model exists.
- **Arabic and RTL:** Consent text is owner-authored per language; the block mirrors and the warning line is translated, not owner-editable.

### FRS-007 Exporting responses

- **Parent / sub-features:** FRS-002. Children FRS-007.1 (CSV), FRS-007.2 (encoding), FRS-007.3 (partial export).
- **What it does:** The owner exports responses as CSV for one form, with a header row per field, a documented encoding, and a filter so a subset can be exported.
- **Rules and edge cases:**
  - 1. One file per form, one row per submission, one column per field in field order plus submitted time and status.
  - 2. The encoding is UTF-8 with a byte order mark, so a spreadsheet opens Arabic text correctly (EXP-002 for the same rule on database export).
  - 3. A multi select value is written with a stated separator and the separator is documented in the header comment, not guessed by the reader.
  - 4. A newline inside an answer is quoted, and the file is RFC 4180 compliant, tested with an answer containing a comma, a quote and a newline.
  - 5. The export honors the current filter and says so in the filename.
  - 6. An export over a stated row count runs as a job with a download link (EXP-003), and the link expires.
  - 7. The export includes the form version per row when the owner asks for it, because labels can change between versions.
  - 8. File uploads are exported as references (name and hash) with a separate archive option for the bytes.
  - 9. The export never includes another form's rows and never includes deleted responses.
  - 10. Every export writes an audit event with the filter and the row count.
- **Data:** no new table; the existing export handler `apps/web/src/server/handlers/export/route.ts` is extended for form scope (`[~]`).
- **API and events:** `GET /api/forms/:id/export.csv` (`new`). Event `form.responses.exported`.
- **UI:** export action in the response inbox with a format choice, a filter note and a progress state for large exports.
- **Repo placement:** handler `apps/web/src/server/handlers/export/route.ts` (exists), core `packages/core/src/forms/export.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-002, EXP-002, EXP-003, PRM-040 audit.
- **Acceptance:**
  - [ ] A value containing a comma, a quote and a newline round-trips through CSV.
  - [ ] The file starts with a byte order mark and Arabic text opens correctly.
  - [ ] The filename states the filter.
  - [ ] A large export becomes a job with an expiring link.
  - [ ] An export writes an audit event with its row count.
- **Test plan:** CSV round-trip tests; an encoding test read back by a parser; a filter naming test; a job path test.
- **Sources:** our design; the export handler was read in the tree.
- **Baseline:** `[~]` a workspace export handler exists; no form-scoped export exists.
- **Arabic and RTL:** Cells keep their own direction; the header row is translated when the owner asks for localized headers, and the raw field keys are available as a second option.

### FRS-008 Closing a form by switch, date or count

- **Parent / sub-features:** FRS-001. Children FRS-008.1 (switch), FRS-008.2 (date), FRS-008.3 (count), FRS-008.4 (closed page).
- **What it does:** A form closes on an owner switch, on a date, or when it reaches a response count, and the closed page says which limit was reached.
- **Rules and edge cases:**
  - 1. The three closing rules are independent and any one closes the form.
  - 2. A date closes at the end of that day in the form's declared time zone, and the form states the zone.
  - 3. A count closes after the nth accepted submission; a refused submission does not count.
  - 4. The closed page says which rule closed it, without exposing internal numbers beyond the count the owner chose to show.
  - 5. Reopening clears the switch and the count but keeps the date rule, so a date in the past must be changed explicitly.
  - 6. A form that closes by count while a submission is in flight returns the closed state for the late one, and the row is not written.
  - 7. The owner is notified once when a form closes by date or count.
  - 8. A closed form keeps its responses, its versions and its link, and the owner can export after closing.
  - 9. A form with no closing rule stays open until the owner closes it, and the settings screen says "no end date".
  - 10. Closing is not deletion: the rows stay, and the delete path is separate with its own confirmation.
- **Data:** `forms.closes_at`, `forms.max_responses`, `forms.closed_reason` (`new`).
- **API and events:** `PATCH /api/forms/:id` for the rules; the submit path checks them. Events `form.closed.by-date`, `form.closed.by-count`.
- **UI:** closing section in the settings with the three controls, and a closed page naming the reason.
- **Repo placement:** core `packages/core/src/forms/closing.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FRS-001, FRS-002.
- **Acceptance:**
  - [ ] A date rule closes at the end of the day in the stated zone.
  - [ ] A refused submission does not count toward the cap.
  - [ ] Reopening keeps a past date rule and requires a change.
  - [ ] A late submission after a count close writes no row.
  - [ ] The closed page names the reason.
- **Test plan:** three rule tests with a fixed clock; a reopen test; a race test on the count; a closed page test.
- **Sources:** our design.
- **Baseline:** `[ ]` no closing rules exist.
- **Arabic and RTL:** The closed page is translated; dates use the form's calendar setting and the learner's digits.

### FRS-009 What a submitter can and cannot see

- **Parent / sub-features:** FFM-001. Children FRS-009.1 (no others' answers), FRS-009.2 (own confirmation), FRS-009.3 (edit window).
- **What it does:** A submitter sees a confirmation with a reference, never another person's answers, and can correct their own answer only inside a short window if the owner allows it.
- **Rules and edge cases:**
  - 1. The confirmation shows a reference, the time and the owner's message; nothing else.
  - 2. The confirmation is reachable only with the submission's own token, and a token from one submission cannot read another.
  - 3. Editing is off by default. When the owner enables it, the window is stated (default 15 minutes, `proposal`) and the edit is recorded as an edit with both versions.
  - 4. An edit after the window is refused with the window named.
  - 5. An edit that would make the submission invalid is refused like a new submission (FFM-003).
  - 6. The owner sees that a response was edited and can see the previous values, because a silent edit would change the record.
  - 7. A submitter cannot delete their own response in the first release; they can request deletion from the owner (FRS-006 rule 10).
  - 8. The token is single purpose and expires with the form's stated period.
  - 9. The confirmation page sets no index meta tag and no cache headers that would leave the answers on a shared device.
  - 10. The same rules apply whether the submitter was anonymous or signed in.
- **Data:** `submission_tokens(token_hash, row_id, expires_at)` (`new`), `submissions.edited_at` (`new`).
- **API and events:** `GET /api/forms/submission/:token`, `PATCH /api/forms/submission/:token` (`new`). Events `form.submission.edited`.
- **UI:** confirmation page with the reference, and an edit form inside the window when enabled.
- **Repo placement:** core `packages/core/src/forms/submission-token.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FRS-006, FFM-003, FRS-002.
- **Acceptance:**
  - [ ] One submission's token cannot read another.
  - [ ] An edit after the window is refused with the window named.
  - [ ] An edit is visible to the owner with the previous values.
  - [ ] The confirmation page carries no index meta tag.
  - [ ] Edit is off unless the owner enables it.
- **Test plan:** token isolation test; window boundary test; edit visibility test; header test.
- **Sources:** our design.
- **Baseline:** `[ ]` no submission token or edit path exists.
- **Arabic and RTL:** The confirmation mirrors and the reference is an identifier that stays left to right; the edit form follows the form's language.
