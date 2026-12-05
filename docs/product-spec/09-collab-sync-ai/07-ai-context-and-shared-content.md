# 09.07 AI context over shared content

**Status:** reachable - `packages/core/src/ai/json.ts` exists and the import graph reaches it; `packages/core/tests/extract-json-linear.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/core/src/ai/port.ts` (`AIClient`, `ChatMessage`, `AIClientFactory`), `registry.ts` (`registerAIProvider`, `getAIClient` returning null, `DEFAULT_MODELS`, `defaultModelFor`), `transport.ts` (`ENVELOPE_VERSION = 1`, `AIEnvelope`, `buildAIEnvelope`), `settings.ts` (`getAISettingsFromDb` reading the single `user_settings` row, corrupt `aiHeaders` treated as unset), `manual.ts` (`MANUAL_MODES`, `assertEveryFeatureHasManualMode`) and `prompts.ts` (`SOCRATIC_SYSTEM`, `TUTOR_SUMMARY_SYSTEM`, `NL_SEARCH_SYSTEM`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

The AI layer today is per learner: one `user_settings` row holds the provider, model, base URL, key and headers, and a feature call builds an envelope from a system prompt and a user prompt. Nothing in it knows about a second person. These entries state what changes when the content in a prompt belongs to a shared page, a comment thread or a room.

### COL-100 What an AI request may include from shared content

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-100.1 to COL-100.3
- **What it does:** Fixes the rule for what a feature may put into a prompt when the content is shared, so a learner's AI call cannot become a way to read a page they cannot open or a note they cannot see.
- **Rules and edge cases:**
  1. The prompt builder runs under the requesting learner's permissions, checked at build time against the same permission function the page read uses, not against a cached role.
  2. Only content the learner can read is included. A block, comment or attachment they cannot open is omitted, and the omission is stated in the answer ("2 items were not included").
  3. A member's private notes are never included, even for the page owner, because a private note is not page content.
  4. Content from another member's draft or unpublished version is never included.
  5. The request includes the page id and version so the answer can be tied to what was sent, and the answer states the version it saw.
  6. A feature that would need content the learner cannot read fails with `insufficient-context` and names what is missing, rather than answering from partial data silently.
  7. Comment threads are included only up to the 100 most recent comments (proposal) and only comments the learner can read.
  8. Attachment text is included only when it has been extracted locally and the learner can open the attachment; a file that failed extraction is named as skipped.
  9. Nothing about other members is included beyond what is already visible on the page: no emails, no device names, no presence history.
  10. The permission check runs once per build and its result is logged with the request id, so a wrong answer can be traced to a permission decision rather than guessed at.
- **Data:** no new table. Request record keeps `page_id`, `page_version`, `items_included`, `items_omitted`, `permission_check_at`.
- **API and events:** prompt builders in `packages/core/src/ai/prompts.ts` take a resolved context object; error `insufficient-context`.
- **UI:** the answer footer states the page version and the omitted count when nonzero.
- **Repo placement:** `packages/core/src/ai/prompts.ts`, `packages/core/src/ai/transport.ts` (`AIEnvelope` gains `pageId` and `pageVersion` marked `new`), permission call in `packages/core/src/` permissions module.
- **Dependencies:** PGS-021 (permissions), COL-020 (comments), COL-002 (presence), area 12 history for the version number.
- **Acceptance:**
  - [ ] A learner without access to a block gets an answer that omits it and says so.
  - [ ] A private note never appears in a prompt, asserted with a unique marker string.
  - [ ] A permission revoked mid-session is respected on the next build.
  - [ ] `insufficient-context` names the missing item kind.
- **Test plan:** unit tests over the context builder with fixtures per permission case; a marker-string leak test.
- **Sources:** none external.
- **Baseline:** [~] Prompt builders and the envelope exist and take plain text. [ ] No shared-content context, no permission check, no omitted count, no version stamp.
- **Arabic and RTL:** Included content keeps its own direction inside the prompt as plain text; the answer footer is localized and the omitted count uses locale digits.

### COL-101 Citations from an AI answer back to the page

- **Parent / sub-features:** parent COL-100, children COL-101.1 to COL-101.3
- **What it does:** States how an answer points at the block or comment it used, so a reader can check it instead of trusting it.
- **Rules and edge cases:**
  1. Every answer over shared content carries at least one citation when it makes a claim about the content, in the form `block:<id>` or `comment:<id>` resolved against the version that was sent.
  2. A citation that does not resolve at that version is shown as broken rather than dropped, so a reader sees that the answer referenced something gone.
  3. Citations are produced by the app from the context it sent, not parsed out of model prose, because a model can invent an id.
  4. The model may name which items it used by index; the app maps index to id and drops an index that was not sent.
  5. An answer with no citations over shared content is labelled "not tied to this page" so a reader knows it is general knowledge.
  6. Clicking a citation scrolls to the block and highlights it for 3 seconds (proposal), or opens the comment thread anchored at it.
  7. Citations to comments include the comment author's display name as it appears on the page, never a handle from another system.
  8. A citation never exposes an id the learner could not have seen anyway; ids are page-local and opaque.
  9. The answer stores its citation list so a reopened answer still resolves, and the list is versioned with the answer.
  10. Citations are not added to the page's own links or backlinks, because an AI answer is not content the page owns.
- **Data:** `ai_answers` (id, page_id, page_version, question, answer, citations json, created_at) stored locally.
- **API and events:** post-processing step in the AI route in `apps/web/src/server/handlers/ai/`; local event `ai.answer`.
- **UI:** inline citation chips under the answer, a broken-citation style, and a "not tied to this page" label.
- **Repo placement:** `apps/web/src/server/handlers/ai/` (extend), `packages/core/src/ai/transport.ts` (envelope gains item index list marked `new`), answer view in `apps/web/src/`.
- **Dependencies:** COL-100, COL-020, HIS-021 (page history).
- **Acceptance:**
  - [ ] A model-named index that was not sent produces no citation.
  - [ ] A citation to a deleted block renders as broken and the answer still opens.
  - [ ] An answer with no citations carries the label.
  - [ ] Reopening an answer after a page edit still resolves its citations at its stored version.
- **Test plan:** unit tests over the citation mapper with an invented index; manual reopen after editing the page.
- **Sources:** none external.
- **Baseline:** [ ] No answer record and no citation mapping exist. AI answers are rendered prose.
- **Arabic and RTL:** Citation chips are inline elements that do not break the surrounding bidi run; the chip label is localized and the block id inside it stays LTR.

### COL-102 No provider configured

- **Parent / sub-features:** parent COL-100, children COL-102.1 to COL-102.3
- **What it does:** States what a shared-page feature does when the learner has no AI provider, since the app must work without one and must not look broken in front of other people.
- **Rules and edge cases:**
  1. With `provider: 'none'`, `getAIClient` returns null and every AI surface is hidden rather than shown disabled, except where a manual mode exists.
  2. Every feature that has an AI path must have a `MANUAL_MODES` entry; `assertEveryFeatureHasManualMode` fails the build when one is missing.
  3. In a shared page, a learner with no provider sees the manual mode and a one-line note that the assistant needs a provider, never an error dialog.
  4. The note is visible only to that learner. Other members must not see who has a provider and who does not.
  5. A request made with no provider answers `no-provider` locally and never reaches the network.
  6. A provider configured with `openai-compatible` or `custom-endpoint` and an empty model refuses the call with `model-required`, because the endpoint defines the model and guessing one is wrong.
  7. Corrupt stored `aiHeaders` JSON is treated as unset, as `getAISettingsFromDb` already does, and the call proceeds without custom headers rather than failing every request.
  8. A provider whose key is missing is `no-provider` for routing purposes, with a distinct message naming the missing key.
  9. Turning the provider off mid-session takes effect on the next request, with no restart.
  10. Nothing about provider choice, key presence or model name is written into shared content, a comment, or an answer another member can see.
- **Data:** `user_settings` row as today (`aiProvider`, `aiModel`, `aiBaseUrl`, `aiApiKey`, `aiHeaders`).
- **API and events:** `getAIClient`, `defaultModelFor`; errors `no-provider`, `model-required`.
- **UI:** manual mode inline in the shared page; provider note shown to the learner only.
- **Repo placement:** `packages/core/src/ai/registry.ts`, `manual.ts`, `settings.ts` (all existing, small extensions).
- **Dependencies:** COL-100, area 05 settings ownership.
- **Acceptance:**
  - [ ] With no provider, no network call is made, proven by a fetch spy.
  - [ ] A build with a feature missing from `MANUAL_MODES` fails.
  - [ ] An `openai-compatible` provider with an empty model refuses with `model-required`.
  - [ ] Another member's view never shows the provider note.
- **Test plan:** unit tests per error with fake settings; a manual-mode coverage test over the feature list.
- **Sources:** none external.
- **Baseline:** [x] `getAIClient` returns null for `none`, `DEFAULT_MODELS` allows an empty model for two providers, and `assertEveryFeatureHasManualMode` exists. [ ] No per-learner visibility rule, no `model-required` message, no shared-page surface.
- **Arabic and RTL:** The note is one localized sentence. The manual mode content is user text with `dir="auto"`.

### COL-103 Which model sees shared content

- **Parent / sub-features:** parent COL-100, children COL-103.1 to COL-103.3
- **What it does:** States that the provider choice is the learner's own and that shared content leaves the app only to that provider, so a page owner cannot be surprised by where a member's prompt went.
- **Rules and edge cases:**
  1. The provider and model come from the requesting learner's `user_settings`, never from the page owner's settings and never from a workspace default.
  2. A shared page states once, in its AI section, that using the assistant sends the selected content to the learner's own provider, with the provider name.
  3. The statement names the provider, not a marketing description, and does not claim the provider's retention policy.
  4. A member on `ollama` or a `custom-endpoint` sends content only to that endpoint; the app does not fall back to a hosted provider when a local endpoint fails.
  5. A page owner cannot restrict which provider a member uses, and a member cannot restrict the owner. Provider choice is per learner and stays that way.
  6. Model defaults come from `DEFAULT_MODELS` per provider; an empty default means the learner must name the model before the first call.
  7. A model change takes effect on the next call and does not rewrite past answers, which keep the model name they were produced with.
  8. The answer record stores the provider and model name so a later reader knows what produced it, and that record is local to the learner.
  9. Shared content sent to a provider is the minimum the feature needs: no page history, no other members' names beyond the text itself, no ids beyond the page id.
  10. Nothing in this entry adds a shared workspace provider or a billing relationship between members. Each learner pays their own provider if they pay at all.
- **Data:** `ai_answers.provider`, `ai_answers.model`.
- **API and events:** `getAISettingsFromDb`, `defaultModelFor`; no new route.
- **UI:** the AI section statement, and the model name under a reopened answer.
- **Repo placement:** `packages/core/src/ai/settings.ts`, `registry.ts`, answer view in `apps/web/src/`.
- **Dependencies:** COL-100, COL-102, COL-105.
- **Acceptance:**
  - [ ] A member's call uses their provider, proven with two settings rows in a test.
  - [ ] A failing local endpoint does not fall back to a hosted provider.
  - [ ] Past answers keep the model name after a model change.
  - [ ] The statement text contains the provider name and no retention claim.
- **Test plan:** unit tests with two fake settings rows; a text assertion on the statement.
- **Sources:** none external. Provider retention is deliberately not claimed.
- **Arabic and RTL:** Provider and model names stay Latin inside localized sentences; the statement is a paragraph with the provider name in an LTR span.
- **Baseline:** [x] Provider, model, base URL, key and headers are per learner in the single `user_settings` row. [ ] No statement on a shared page, no provider and model recorded per answer.

### COL-104 Envelope version and transport failure

- **Parent / sub-features:** parent COL-100, children COL-104.1 to COL-104.3
- **What it does:** States what happens when the wire format changes or a provider call fails, so a shared page's feature degrades in a stated way instead of hanging.
- **Rules and edge cases:**
  1. `AIEnvelope.v` is `ENVELOPE_VERSION` (1 today) and is bumped when the wire format changes. A reader refuses an envelope version it does not know with `envelope-version`.
  2. `buildAIEnvelope` refuses an empty feature name, as it does today, because a call without a feature cannot be logged or manual-mapped.
  3. A request has a timeout of 30 seconds (proposal) and is cancelled when the learner leaves the page.
  4. A timeout answers `ai-timeout` and offers a retry; a retry is a new request with a new id, never a resend of the same id.
  5. A provider error response is mapped to `ai-error` with the status code kept in the local record and never shown as raw provider text to the learner.
  6. Retries are bounded: two retries on a 5xx or a timeout, none on a 4xx.
  7. A JSON feature whose reply does not parse is answered with `ai-bad-format` and the raw reply is kept locally for diagnostics, capped at 4 KB.
  8. The request id is generated by the app and included in the envelope so a learner's support report and the local record line up.
  9. In a shared page the failure text is neutral and short, because the learner may be on a call with other members watching the screen.
  10. No partial answer is rendered. Either the answer parses and renders with its citations, or the failure state shows.
- **Data:** local `ai_requests` record (id, feature, provider, model, status, error_code, latency_ms, created_at), capped at 200 rows (proposal).
- **API and events:** `buildAIEnvelope`, `ENVELOPE_VERSION`; errors `envelope-version`, `ai-timeout`, `ai-error`, `ai-bad-format`.
- **UI:** a compact failure line with retry; no provider stack traces.
- **Repo placement:** `packages/core/src/ai/transport.ts`, `apps/web/src/server/handlers/ai/` (timeout and mapping), `packages/core/src/ai/json.ts` (`extractJson` unchanged).
- **Dependencies:** COL-100, COL-103.
- **Acceptance:**
  - [ ] An unknown envelope version is refused with `envelope-version`.
  - [ ] A 30 second hang ends in `ai-timeout` and one retry produces a new request id.
  - [ ] A 4xx is not retried.
  - [ ] An unparseable JSON reply renders the failure state, not partial content.
- **Test plan:** unit tests with a fake client per failure; a timeout test with a fake clock.
- **Sources:** none external. The 30 second timeout and 200 row cap are proposals.
- **Baseline:** [~] `ENVELOPE_VERSION`, `buildAIEnvelope` and `extractJson` exist. [ ] No timeout, no retry bound, no error mapping, no request record.
- **Arabic and RTL:** Failure lines are localized; provider status codes stay Western digits.

### COL-105 An AI answer inside a comment thread

- **Parent / sub-features:** parent COL-100, children COL-105.1 to COL-105.3
- **What it does:** States how an assistant reply becomes visible to other members, and who it is attributed to, so nobody mistakes a model for a colleague.
- **Rules and edge cases:**
  1. An AI answer posted into a thread is labelled with the model name and the member who asked, in the comment header, not in a footnote.
  2. The label is part of the stored comment, not a client-side decoration, so it survives a reload and a different client.
  3. Posting an AI answer into a shared thread is always an explicit action by the asker. There is no auto-post and no background posting.
  4. The answer is posted as the asker's comment with the AI label; the app does not create a synthetic member account for the model.
  5. A member may edit the text before posting, and the label stays. Removing the label is not possible, because the text may then read as a person's words.
  6. A thread notification for an AI-labelled comment follows the normal rules, and the notification sentence names the asker, not the model.
  7. Deleting an AI-labelled comment follows the ordinary comment delete path and its trash rules.
  8. An AI answer posted to a thread is never marked as a resolution of the thread.
  9. The thread shows the model name only, never a version hash or a provider key.
  10. A member who cannot read the page cannot post an AI answer to its thread, because posting runs the same permission check as a normal comment.
- **Data:** comment rows gain `ai_label` (provider, model) nullable; no new table.
- **API and events:** comment create path extended; event `comment.created` carries the label.
- **UI:** AI badge in the comment header with the model name; an edit affordance that preserves the badge.
- **Repo placement:** `apps/web/src/server/handlers/collaborative/` (comment create), `packages/db/src/schema.ts` (comment label column marked `new`), comment view in `apps/web/src/`.
- **Dependencies:** COL-020 (comments), COL-103, PGS-021.
- **Acceptance:**
  - [ ] A posted AI answer carries the label after reload on a second client.
  - [ ] The label cannot be removed by editing.
  - [ ] The notification names the asker, not the model.
  - [ ] A member without read access cannot post.
- **Test plan:** route tests for create with a label; UI test for edit preserving the badge.
- **Sources:** none external.
- **Baseline:** [ ] Comments carry no AI label. There is no path from an AI answer into a thread.
- **Arabic and RTL:** The badge is a separate element so it does not join the comment text's bidi run; the model name inside it stays LTR.

### COL-106 The assistant never writes shared content on its own

- **Parent / sub-features:** parent COL-100, children COL-106.1 to COL-106.3
- **What it does:** Draws the line between a suggestion and a write, so no model output reaches a page another person reads without a person committing it.
- **Rules and edge cases:**
  1. No AI call mutates page content, comments, tasks, members or permissions. Model output is data returned to the client and nothing else.
  2. A feature that offers to insert text into a block shows a diff and requires an explicit accept; accepting is the learner's write under their own permissions.
  3. An accepted insertion goes through the same operation path as a typed edit, so it appears in history, undo and sync like any other edit.
  4. Undo of an accepted insertion is the ordinary undo, and it is attributed to the learner who accepted it.
  5. A model cannot accept, approve, resolve, assign or delete anything, and no code path takes a model-produced flag as a decision.
  6. Batch acceptance is not offered in this entry. Each insertion is accepted on its own, because a single accept over 20 suggestions is how unreviewed text lands on a shared page.
  7. If the page version changed between generating a suggestion and accepting it, acceptance is refused with `stale-suggestion` and the suggestion is regenerated against the new version.
  8. An insertion into a block the learner cannot edit is refused by the permission check, not by a UI state.
  9. Nothing is queued for a later accept. An unaccepted suggestion is discarded when the panel closes.
  10. The AI never sends a comment, a message or a notification on a learner's behalf.
- **Data:** no new table. Accepted insertions are ordinary operations with the learner as actor.
- **API and events:** suggestion endpoints return data only; `stale-suggestion` error; operations path unchanged.
- **UI:** a suggestion panel with a diff, accept and discard; accept is one action per insertion.
- **Repo placement:** `apps/web/src/server/handlers/ai/` (data only), `packages/core/src/collaborative/` (operations path unchanged), editor UI in `apps/web/src/`.
- **Dependencies:** COL-001, COL-002, HIS-020 (page history), PGS-021.
- **Acceptance:**
  - [ ] No route under the AI handler performs a write, proven by a route audit test.
  - [ ] An accepted insertion appears in page history attributed to the learner.
  - [ ] Acceptance against a changed version fails with `stale-suggestion`.
  - [ ] Closing the panel discards suggestions with no write.
- **Test plan:** route audit test listing write methods under the AI handler; integration test for stale acceptance.
- **Sources:** none external.
- **Baseline:** [ ] No suggestion path exists, so nothing can write. The rule is stated here so the first implementation does not add one.
- **Arabic and RTL:** The diff view shows text in its own direction per line; the accept and discard actions sit at the logical end and accept is not the default focus.

### COL-107 What is stored about an AI request

- **Parent / sub-features:** parent COL-100, children COL-107.1 to COL-107.3
- **What it does:** States what the app keeps about AI calls over shared content, so a learner can answer "what did the assistant see" without reading logs.
- **Rules and edge cases:**
  1. The app stores a request record with id, feature, provider, model, status, latency and error code, and does not store the prompt or the answer by default.
  2. The prompt and answer are stored only when the learner turns on "keep AI history" in settings, which is off by default.
  3. When history is on, the stored prompt is the exact envelope that was sent, so "what did it see" is answerable without reconstruction.
  4. Stored history is local to the learner, never synced, never shared with the page owner and never visible to other members.
  5. Turning history off deletes stored prompts and answers immediately and keeps the request records, which contain no content.
  6. Request records are capped at 200 rows and pruned oldest first.
  7. A support export includes request records and, only when history is on, includes prompts after the learner confirms once.
  8. Other members' names appear in a stored prompt only as they appeared in the content; there is no separate list of participants.
  9. Keys, base URLs and custom headers are never written to a request record, and the record stores the provider name only.
  10. Deleting a page does not delete the learner's stored prompts, because they are the learner's record of their own calls; the UI says so where history is enabled.
- **Data:** `ai_requests` (as COL-104) plus optional `ai_history` (request_id, prompt, answer, created_at).
- **API and events:** settings toggle; local deletion path; no route for other members.
- **UI:** a history list with a per-item delete and a "delete all" action, both with the consequence stated.
- **Repo placement:** `packages/core/src/ai/` (record types), local storage writer in `apps/web/src/`, settings UI.
- **Dependencies:** COL-104, COL-100, HIS-093 (storage use display).
- **Acceptance:**
  - [ ] With history off, no prompt is stored, proven by a table count.
  - [ ] Turning history off deletes stored prompts and keeps request records.
  - [ ] A request record contains no key or header value.
  - [ ] The cap prunes at 201 rows.
- **Test plan:** unit tests over the writer with history on and off; a redaction test for key and header fields.
- **Sources:** none external.
- **Baseline:** [ ] No request record and no AI history exist.
- **Arabic and RTL:** History items show the feature name localized and the prompt text in its own direction; timestamps use localized formats.
