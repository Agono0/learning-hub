# 09.03 AI assistant

**Status:** reachable - `apps/web/src/lib/stt-client.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

Baseline checked at commit 37105ab: `packages/core/src/ai/{port,registry,transport,prompts,json,settings,manual}.ts`, `packages/ai-adapters/src/{providers,sdk-client,custom-endpoint,network}.ts`, handlers `apps/web/src/server/handlers/ai/{chat,generate,rubric,feynman,transport}`, the `chat_sessions` table and `docs/ai-providers.md`. Existing behavior that matters: a provider registry (`registerAIProvider`, `getAIClient`), a feature table `AI_FEATURES` with 14 named features, an envelope version `ENVELOPE_VERSION = 1`, and Zod validation of model JSON through `parseAIEnvelopeResult`. AI is optional and provider-agnostic. Numbers below marked proposal are ours.

### COL-040 AI actions in the editor

- **Parent / sub-features:** parent COL-000, children COL-040.1 to COL-040.5
- **What it does:** Offers actions on a selection or block: improve, shorten, expand, fix grammar, translate, explain, make flashcards, quiz me. Output arrives as a suggestion the user accepts, edits, retries or discards. Nothing changes the page before Accept.
- **Rules and edge cases:**
  1. Actions come from a registry entry each, with a prompt id, an input contract, an output contract and a provider requirement. Adding an action is a registry change, not a UI change.
  2. The first use of a cloud provider shows exactly which text leaves the device, with a byte count and a preview, and requires a confirmation stored per provider.
  3. Local providers skip the disclosure only when the provider is registered as local in the registry and the endpoint host is loopback or a private address.
  4. Accept replaces the selection in one operation and one undo step (HIS-010). Discard leaves the page untouched.
  5. Retry sends the same input with a new request id and keeps the previous output in the suggestion card's history for comparison.
  6. An action on a selection over 20,000 characters (proposal) asks before sending and states the truncation rule (COL-045).
  7. Output that fails schema validation is shown as text with a "did not match the expected shape" note and cannot be accepted automatically.
  8. Actions never run on a page the user cannot write to, and the menu is absent for readers.
  9. A running action shows a stop control and stops streaming within 200 ms of the click.
  10. Every action records provider, model, token counts (when the provider reports them) and duration in the local AI log, with no prompt text.
- **Data:** `ai_requests(id, feature, provider, model, input_bytes, output_bytes, duration_ms, status, created_at)` local only, migration 050; no prompt or output text stored.
- **API and events:** `POST /api/ai/generate` (existing handler extended), events `ai.request.started`, `ai.request.finished`, `ai.request.failed`.
- **UI:** selection toolbar, context menu, suggestion card with Accept, Edit, Retry, Discard and stop.
- **Repo placement:** registry extension in `packages/core/src/ai/transport.ts`, prompts in `packages/core/src/ai/prompts.ts`, UI `apps/web/src/components/ai/SuggestionCard.tsx` (new), handler `apps/web/src/server/handlers/ai/generate` (extend).
- **Dependencies:** COL-043, COL-045, BLK-036, existing AI registry.
- **Acceptance:**
  - [ ] Accept is one undo step and Discard changes nothing.
  - [ ] Cloud provider disclosure appears once per provider and states the byte count.
  - [ ] Schema-invalid output cannot be accepted automatically.
  - [ ] Stop ends streaming within 200 ms.
  - [ ] The AI log contains no prompt or output text.
- **Test plan:** unit tests for the action registry and schema validation; handler test with a fake provider; Playwright accept and discard flow; manual check of the disclosure.
- **Sources:** `../research/appflowy-inventory-06-ai.md` (AI writers described at the claim level; no data-transfer claim repeated as fact).
- **Baseline:** [~] Provider registry, feature table, envelope and JSON validation exist, and `ai/generate` serves existing features. No editor action set, no suggestion card, no disclosure flow.
- **Arabic and RTL:** Translate actions offer Arabic and English targets first. The suggestion card renders Arabic output right to left and keeps code spans left to right. The diff between original and suggestion uses logical offsets.

### COL-041 AI chat about pages

- **Parent / sub-features:** parent COL-000, children COL-041.1 to COL-041.4
- **What it does:** A chat that answers from selected pages, databases and notes, cites the blocks it used, and refuses to answer outside them when strict sources is on.
- **Rules and edge cases:**
  1. The chat scope is explicit: chosen pages, chosen databases, the current page, or a search result set. There is no implicit whole workspace scope.
  2. Every factual sentence links to the block or row it came from. A sentence with no source is labelled "general knowledge" in a different style.
  3. Strict sources mode refuses with "not found in the selected sources" instead of answering from model knowledge, and lists the queries it tried.
  4. Retrieval honors permissions: a viewer's chat never retrieves blocks from pages they cannot read, checked server-side per chunk, not per page only.
  5. Local models are supported through the same adapter interface, and the chat shows which provider answered.
  6. Chat messages are stored in `chat_sessions` with `kind = 'chat'`, a scope descriptor and message list, and are deletable one by one and all at once.
  7. A chat can be saved as a page, producing blocks with citations preserved as links (COL-058).
  8. Answers longer than 4,000 characters (proposal) are split into sections with their own citations.
  9. The chat never executes tools on its own; editing pages is COL-047 with its own confirmation.
- **Data:** `chat_sessions` extended with `scope_json` (chosen ids) and `provider`; retrieval index reuse of `packages/core/src/embeddings`; no new table.
- **API and events:** `POST /api/ai/chat` with `{scope, messages, strictSources}`; events `ai.chat.started`, `ai.chat.finished`.
- **UI:** chat panel with scope chips, citation chips, strict sources toggle, save as page.
- **Repo placement:** `packages/core/src/ai/chat.ts` (new), retrieval `packages/core/src/ai/retrieval.ts` (new), handler `apps/web/src/server/handlers/ai/chat` (extend), UI `apps/web/src/components/ai/ChatPanel.tsx` (new).
- **Dependencies:** COL-040, COL-058, `packages/core/src/embeddings`, PGS-021.
- **Acceptance:**
  - [ ] Every factual sentence carries a citation or the general knowledge label.
  - [ ] Strict mode refuses with the query list instead of answering.
  - [ ] A viewer cannot retrieve a block from an unreadable page, verified by a test that seeds a restricted page.
  - [ ] Saving as a page preserves citation links.
- **Test plan:** unit tests for citation binding and strict mode; permission test with two users; Playwright chat flow; manual check with a local model.
- **Sources:** `../research/appflowy-inventory-06-ai.md` (AI chat with sources described at the claim level).
- **Baseline:** [~] `chat_sessions` exists for tutor, feynman, council and brainwrite chats. No page-scoped retrieval chat, no citations, no strict mode.
- **Arabic and RTL:** Citation chips keep the source title's direction. Arabic answers render right to left while quoted code and ids stay left to right.

### COL-042 Meeting and lecture transcription

- **Parent / sub-features:** parent COL-000, children COL-042.1 to COL-042.4
- **What it does:** Records a lecture or meeting, transcribes it, links transcript lines to audio time, and turns it into a summary and cards.
- **Rules and edge cases:**
  1. Recording requires a visible indicator and a fresh permission prompt each session, never a remembered grant.
  2. Audio is stored locally as an asset and deleted with the page (HIS-001). It is not uploaded unless the user chooses a cloud transcription provider, which is disclosed with the byte count.
  3. Transcript segments carry start and end milliseconds and a speaker label (`speaker 1`, `speaker 2`, or a chosen name).
  4. Clicking a transcript line seeks the audio player. Seeking the player highlights the active line.
  5. Transcription can run locally or through a provider; the adapter interface is the same and the transcript records which one ran.
  6. A recording longer than 2 hours (proposal) is chunked for transcription with 2 second overlaps, and the transcript stitches without duplicated words at the seams.
  7. Speaker labels are editable, and a rename applies to every segment of that speaker.
  8. Summary and cards are generated from the transcript with citations back to segment ids (COL-056, COL-058).
  9. Deleting the audio keeps the transcript and marks it "audio removed", so the page does not silently lose text.
- **Data:** `transcripts(id, page_id, audio_asset_id, provider, language, created_at)`, `transcript_segments(id, transcript_id, start_ms, end_ms, speaker, text)`, migration 051.
- **API and events:** `POST /api/ai/transcribe` (existing speech client path), events `transcript.ready`, `transcript.failed`.
- **UI:** recorder block, transcript block with timecodes, speaker rename, summary and card generation buttons.
- **Repo placement:** core `packages/core/src/transcripts/index.ts` (new), reuse `apps/web/src/lib/stt-client.ts`, UI `apps/web/src/components/transcripts/`.
- **Dependencies:** COL-040, COL-056, BLK-052, existing speech client.
- **Acceptance:**
  - [ ] Recording shows an indicator and asks permission every session.
  - [ ] Clicking a line seeks audio and seeking highlights the line.
  - [ ] Chunked transcription has no duplicated words at seams, checked on a 2 hour fixture.
  - [ ] Deleting audio keeps the transcript with a marker.
- **Test plan:** unit tests for stitching and timecode mapping; manual recording test; fixture test for the 2 hour case.
- **Sources:** `../research/appflowy-inventory-06-ai.md` (meeting notes and transcripts described; limits dated there are not adopted).
- **Baseline:** [~] `apps/web/src/lib/stt-client.ts` and `AudioCommuteStudio.tsx` exist for speech features. No transcript table, no timecode linking.
- **Arabic and RTL:** Arabic transcription must preserve diacritics when the provider returns them. Transcript text renders right to left per segment, and timecodes stay left to right.

### COL-043 Provider settings and disclosure

- **Parent / sub-features:** parent COL-040, children COL-043.1 to COL-043.2
- **What it does:** One settings surface for AI: which provider, which model, which endpoint, which key, what leaves the device and when.
- **Rules and edge cases:**
  1. Providers are the registry entries, and each shows whether it is local (loopback or private address) or cloud.
  2. Keys are stored in `user_settings.ai_api_key` and `ai_headers`, which `packages/db/src/backup.ts` already treats as device-local and never syncs. The settings screen confirms this in one sentence.
  3. A key is never displayed after saving. The field shows a masked state with a replace action, and the API never returns the value.
  4. A custom endpoint must be HTTPS unless the host is loopback or a private address, and the check happens before the first request with a stated reason on failure.
  5. Each provider row shows the last request result, the model used and the last error code, with no prompt text.
  6. Switching providers keeps the old provider's settings but only one provider is active at a time; the active one is marked.
  7. A provider that reports model deprecation surfaces a notice and a suggested replacement from its own response, never from a hardcoded list we invent.
  8. "Test connection" sends a minimal fixed prompt that contains no user content, and reports latency and model name.
  9. The disclosure text is stored per provider version, so changing the endpoint re-asks for consent.
- **Data:** `user_settings` AI columns (existing); `ai_provider_consents(provider, endpoint_hash, consented_at)` local table, migration 050.
- **API and events:** `GET/PUT /api/settings/ai`, `POST /api/settings/ai/test`; events `ai.provider.changed`, `ai.consent.recorded`.
- **UI:** AI settings page with provider cards, masked key, endpoint field, test button, consent text.
- **Repo placement:** `packages/core/src/ai/settings.ts` (extend), handler `apps/web/src/server/handlers/ai/settings/route.ts` (new), UI `apps/web/app/settings/ai/page.tsx` (new or existing section).
- **Dependencies:** COL-040, HIS-050 (device-local exclusions).
- **Acceptance:**
  - [ ] A saved key is never returned by any endpoint, checked by a response-shape test.
  - [ ] A custom endpoint over plain HTTP is rejected unless loopback or private.
  - [ ] Changing the endpoint re-asks for consent.
  - [ ] Test connection sends no user content, checked by a fake transport assertion.
- **Test plan:** handler tests for masking and endpoint rules; unit test of the consent key; manual test against a local model.
- **Sources:** `docs/ai-providers.md` (repo), `../research/appflowy-inventory-06-ai.md` (model selection described).
- **Baseline:** [~] AI settings columns, registry and adapters exist. No consent record, no test connection, no masked key surface.
- **Arabic and RTL:** Settings labels are translated. Provider and model names stay Latin.

### COL-044 Streaming, cancellation and partial output

- **Parent / sub-features:** parent COL-040, children COL-044.1
- **What it does:** Shows model output as it arrives, lets the user stop, and defines what happens to partial text so nothing half-written lands in a page.
- **Rules and edge cases:**
  1. Streaming is on by default for text features and off for JSON features, which wait for the full envelope.
  2. Stop cancels the request at the transport level and keeps the partial text visible with a "stopped" label and a Retry action.
  3. Partial output can be copied but never auto-accepted into a page.
  4. A stream that ends without a terminator is treated as a failure with `truncated_stream` and shows the partial text with the same label.
  5. A stream longer than 60 seconds (proposal) shows elapsed time and keeps a stop control visible.
  6. Reconnect is not attempted for a stream; a failed stream is a finished request, retried only by the user.
  7. Token counts are recorded from the provider's final message when available, and marked "unreported" otherwise.
  8. Cancellation during a JSON feature discards the buffer and leaves no partial object.
- **Data:** `ai_requests.status` includes `stopped` and `truncated`; no partial output stored.
- **API and events:** streaming response on `POST /api/ai/generate` with `Accept: text/event-stream`; event `ai.request.stopped`.
- **UI:** streaming text area with cursor, stop button, stopped label, retry.
- **Repo placement:** `packages/core/src/ai/transport.ts` (extend for stream framing), UI in the suggestion card.
- **Dependencies:** COL-040.
- **Acceptance:**
  - [ ] Stop cancels the request and labels the text stopped.
  - [ ] Partial text cannot be auto-accepted.
  - [ ] A stream with no terminator is `truncated_stream`.
  - [ ] JSON features never stream partial objects.
- **Test plan:** unit test with a fake stream that ends early; handler test for cancellation; Playwright stop test.
- **Sources:** none external.
- **Baseline:** [~] `transport.ts` builds envelopes and parses full JSON. No streaming framing, no cancellation contract.
- **Arabic and RTL:** Streamed Arabic text renders right to left as it arrives, and the caret follows the resolved direction of the last paragraph.

### COL-045 Context packing, budgets and truncation

- **Parent / sub-features:** parent COL-040, children COL-045.1 to COL-045.2
- **What it does:** Decides what part of a page or selection is sent, in what order, and tells the user when something had to be left out.
- **Rules and edge cases:**
  1. Every feature declares an input budget in characters (proposal default 24,000) and a reserved output budget.
  2. Packing order is: the explicit selection, the current block's parent context (up to 2 levels), then linked blocks by relevance, then nothing else.
  3. Truncation removes whole blocks from the end of the packing list, never mid-sentence, and the prompt states which blocks were dropped.
  4. The user sees "sent 12 of 15 blocks" before a cloud request when truncation happened, with a list of the dropped blocks.
  5. Images and attachments are never packed unless the feature declares image support and the provider accepts them; otherwise the feature says it cannot.
  6. A single block over half the budget is split at paragraph boundaries, and the split is stated.
  7. The packing function is deterministic for the same page state, so a retry sends the same input and results are comparable.
  8. Budgets are per provider capability: a provider with a smaller context window lowers the budget and the UI shows the effective number.
- **Data:** packing decisions are not stored; `ai_requests.input_bytes` records the final size.
- **API and events:** none beyond COL-040.
- **UI:** pre-send summary with counts and dropped block list, effective budget line in settings.
- **Repo placement:** `packages/core/src/ai/packing.ts` (new), tests `packages/core/tests/ai-packing.test.ts` (new).
- **Dependencies:** COL-040, COL-043.
- **Acceptance:**
  - [ ] Truncation drops whole blocks and never cuts mid-sentence.
  - [ ] The pre-send summary lists dropped blocks when truncation happened.
  - [ ] Packing is deterministic for identical page state.
  - [ ] A provider with a small window lowers the effective budget.
- **Test plan:** unit tests for packing order, determinism and split; handler test for the summary payload.
- **Sources:** `../research/obsidian-inventory-14-web-clipper.md` (silent truncation named as a failure case we test against).
- **Baseline:** [ ] No packing or budget logic. Handlers send the request body as given.
- **Arabic and RTL:** Budgets count UTF-8 bytes as well as characters, so Arabic text with diacritics is measured at its real size. Dropped block lists use `dir="auto"` titles.

### COL-046 Prompt library and saved instructions

- **Parent / sub-features:** parent COL-040, children COL-046.1
- **What it does:** Lets a user save a prompt with a name and reuse it from the editor, with variables filled from the selection or the page.
- **Rules and edge cases:**
  1. A saved prompt has a name (40 characters, proposal), a body, and declared variables from a fixed set: `{selection}`, `{pageTitle}`, `{blockText}`, `{locale}`.
  2. Unknown variables are rejected at save time with the variable named.
  3. A prompt that uses `{selection}` is disabled when nothing is selected, with a tooltip explaining why.
  4. Prompts are stored locally and synced with settings, never sent anywhere until used.
  5. Built-in prompts are read-only and copyable; a copy becomes a user prompt with its own id.
  6. A prompt can be exported and imported as JSON with a version field, and an unknown version is refused with a clear message.
  7. Prompt bodies are limited to 8,000 characters (proposal) and show a counter.
  8. Deleting a prompt does not affect past requests.
- **Data:** `ai_prompts(id, name, body, variables_json, builtin, created_at, updated_at)`, migration 050.
- **API and events:** `GET/POST/PATCH/DELETE /api/ai/prompts`; events `ai.prompt.saved`, `ai.prompt.deleted`.
- **UI:** prompt library page, insert menu in the editor, variable hint row.
- **Repo placement:** `packages/core/src/ai/prompts-library.ts` (new), handler `apps/web/src/server/handlers/ai/prompts/route.ts` (new).
- **Dependencies:** COL-040, COL-045.
- **Acceptance:**
  - [ ] Unknown variables are rejected with the name.
  - [ ] `{selection}` prompts are disabled without a selection.
  - [ ] Export and import round-trip, and an unknown version is refused.
  - [ ] Built-in prompts cannot be edited in place.
- **Test plan:** unit tests for variable validation and round trip; handler tests; Playwright insert flow.
- **Sources:** none external.
- **Baseline:** [ ] No prompt library. `packages/core/src/ai/prompts.ts` holds fixed system prompts for features.
- **Arabic and RTL:** Prompt names and bodies use `dir="auto"`. Variable tokens stay Latin and are never translated.

### COL-047 AI edits with preview and undo

- **Parent / sub-features:** parent COL-040, children COL-047.1 to COL-047.3
- **What it does:** Lets the assistant propose a concrete page edit (insert blocks, rewrite a section, add cards to a deck) as a diff that the user applies or rejects, with one undo step.
- **Rules and edge cases:**
  1. The model returns a structured edit proposal, validated against a Zod schema before it reaches the UI. Invalid proposals are shown as text and cannot be applied.
  2. The proposal is rendered as a diff against the current page state, with per-block accept and reject.
  3. Applying writes through the normal editor operations, so co-editing (COL-010), history (HIS-020) and undo all see it as a user edit with actor "assistant".
  4. Applying is one undo step regardless of how many blocks changed.
  5. A proposal computed against an older page version is marked stale if the target blocks changed, and cannot be applied until refreshed.
  6. The assistant never deletes a block without the user accepting a deletion hunk explicitly; deletions are shown first in the diff.
  7. Applying a proposal to a page with an open review (COL-038) invalidates approvals, as any edit does.
  8. Proposals expire after 24 hours (proposal) and applying an expired one asks to regenerate.
  9. The assistant cannot change permissions, sharing or settings through a proposal; those operations are not in the proposal schema at all.
- **Data:** `ai_edit_proposals(id, page_id, base_version, proposal_json, status, created_at, applied_at)` local, migration 052.
- **API and events:** `POST /api/ai/propose-edit`, `POST /api/ai/propose-edit/:id/apply`; events `ai.proposal.created`, `ai.proposal.applied`.
- **UI:** diff panel with per-block hunks, apply and reject, stale and expired states.
- **Repo placement:** `packages/core/src/ai/edit-proposals.ts` (new), UI `apps/web/src/components/ai/EditProposal.tsx` (new).
- **Dependencies:** COL-040, COL-010, HIS-010, HIS-020.
- **Acceptance:**
  - [ ] An invalid proposal cannot be applied.
  - [ ] Applying is one undo step and appears in history as an assistant edit.
  - [ ] A stale proposal cannot be applied.
  - [ ] The proposal schema has no permission or sharing operations, checked by a test that lists its keys.
- **Test plan:** unit tests for schema and staleness; Playwright apply and reject flow; history assertion after apply.
- **Sources:** none external.
- **Baseline:** [ ] No edit proposals. Existing AI features return text or JSON for display, not page edits.
- **Arabic and RTL:** Diff hunks use logical offsets. Inserted Arabic blocks render right to left in the preview with the same block styling as the editor.

### COL-048 Guardrails and refusal behavior

- **Parent / sub-features:** parent COL-040, children COL-048.1
- **What it does:** Sets what the assistant will not do, what it says when it will not, and how the app behaves when a provider refuses.
- **Rules and edge cases:**
  1. The assistant never claims to have performed an action it did not perform. If a tool call fails, the text says the action failed.
  2. The assistant does not answer questions about the user's grades, schedule or personal data unless that data is in the provided context, and it says which context it used.
  3. Requests for medical, legal or financial advice get a short answer plus a pointer to a professional, and are not dressed up as certainty.
  4. A provider refusal is shown as the provider's refusal, not as an app error, with a Retry and a "change provider" action.
  5. The assistant does not generate content that impersonates a real person in a shared page, and the composer warns before sending a page containing a mention plus an impersonation-style prompt.
  6. Requests to reveal system prompts or hidden instructions are declined with a fixed sentence, and the request is counted locally.
  7. Content filters run on the provider side by default; the app adds no local classifier in the first version and says so in the docs.
  8. Every refusal is logged with feature, provider and reason code, never with the user's text.
- **Data:** `ai_requests.status` includes `refused`; `ai_refusal_counts(feature, reason, day, count)` local aggregate, migration 052.
- **API and events:** none beyond COL-040.
- **UI:** refusal card with the provider's reason and next actions.
- **Repo placement:** `packages/core/src/ai/guardrails.ts` (new), copy in `packages/core/src/ai/prompts.ts`.
- **Dependencies:** COL-040, COL-044.
- **Acceptance:**
  - [ ] A failed tool call produces a sentence saying it failed, checked by a fixture.
  - [ ] A provider refusal renders as a refusal card with retry and provider change.
  - [ ] Prompt extraction requests get the fixed sentence and increment a local counter.
  - [ ] No refusal log contains user text.
- **Test plan:** unit tests over fixtures for each rule; manual check with a provider that refuses; grep test on the log writer.
- **Sources:** none external.
- **Baseline:** [ ] No guardrail layer.
- **Arabic and RTL:** Refusal sentences are translated with the same meaning. The provider's own reason is shown as returned, with `dir="auto"`.

### COL-049 Usage caps and cost controls

- **Parent / sub-features:** parent COL-040, children COL-049.1
- **What it does:** Keeps AI use bounded and visible without making any paid service a dependency: the user brings a key, or runs a local model, and the app enforces its own caps.
- **Rules and edge cases:**
  1. No paid API is required by any feature. Every AI feature has a stated fallback: manual entry, local model, or "not available without a provider".
  2. The app counts requests per day and per hour locally and enforces soft caps set by the user (proposal defaults: 200 requests per day, 30 per hour).
  3. At 80 percent of a cap the UI shows a notice; at 100 percent the feature stops with a stated reason and a link to the settings, never a silent failure.
  4. Token or character counts are recorded when the provider reports them, and the daily total is shown in settings with a reset time in the user's time zone.
  5. Cost estimates are shown only when the user enters a price per unit themselves; the app ships no vendor prices.
  6. Caps apply per provider and per feature, and a feature can be disabled entirely.
  7. A bulk generation (100 cards from a long note) asks first with an estimated request count and runs in chunks with progress and a stop control.
  8. Local providers count toward caps the same way, so a runaway loop is bounded regardless of who pays.
- **Data:** `ai_usage(day, provider, feature, requests, units)` local, migration 052.
- **API and events:** `GET /api/ai/usage`; events `ai.cap.warning`, `ai.cap.reached`.
- **UI:** usage section in AI settings, cap notices, bulk progress with stop.
- **Repo placement:** `packages/core/src/ai/usage.ts` (new), handler `apps/web/src/server/handlers/ai/usage/route.ts` (new).
- **Dependencies:** COL-043, COL-044.
- **Acceptance:**
  - [ ] Caps enforce at the boundary with a stated reason.
  - [ ] No vendor price ships in the code, checked by a grep test over the AI settings module.
  - [ ] Bulk generation shows an estimate, progress and stop.
  - [ ] Local providers are counted.
- **Test plan:** unit tests with a fake clock for cap windows; handler test for usage; grep test for prices; manual bulk run.
- **Sources:** none external. This entry exists because the spec forbids paid dependencies.
- **Baseline:** [ ] No usage tracking or caps.
- **Arabic and RTL:** Usage numbers use locale numerals and the reset time uses the user's time zone label, translated.

### COL-054 AI offline behavior

- **Parent / sub-features:** parent COL-040, children COL-054.1
- **What it does:** Says what AI features do with no connection: local models keep working, cloud features explain themselves and queue nothing by default.
- **Rules and edge cases:**
  1. A local provider on loopback works offline, and the app detects this from the endpoint rather than guessing from a connection flag.
  2. Cloud features are disabled offline with one sentence and no retry loop; the action stays visible so the user knows it exists.
  3. Requests are not queued while offline. The user re-runs the action after reconnecting, because a stale answer is worse than no answer.
  4. A request that fails mid-flight due to connection loss is marked `network_failed` and offers retry, not automatic retry.
  5. The AI settings page works offline and shows the last known provider status with its timestamp.
  6. Cached model lists are shown offline with a "cached" label and a refresh action.
  7. The service worker never caches AI responses (rule in HIS-035).
- **Data:** none new.
- **API and events:** `ai.request.failed` with `reason = network_failed`.
- **UI:** disabled actions with explanation, offline banner on the AI settings page.
- **Repo placement:** `apps/web/src/components/ai/` guards, `packages/core/src/ai/transport.ts` error mapping.
- **Dependencies:** COL-040, HIS-035.
- **Acceptance:**
  - [ ] Local provider works with the network off.
  - [ ] Cloud actions are disabled with a sentence, not a spinner.
  - [ ] No request is queued offline.
  - [ ] AI responses are absent from the service worker cache, checked by a test on the cache allowlist.
- **Test plan:** Playwright offline test with a fake local endpoint; cache allowlist unit test; manual airplane mode run.
- **Sources:** none external.
- **Baseline:** [ ] No offline handling specific to AI. The service worker caches API GETs only.
- **Arabic and RTL:** The offline sentence is translated and uses logical layout.

### COL-055 Conversation storage and retention

- **Parent / sub-features:** parent COL-041, children COL-055.1
- **What it does:** Defines what of an AI conversation is stored, for how long, who can read it and how it is deleted.
- **Rules and edge cases:**
  1. Conversations are stored locally in `chat_sessions` and synced only if the user enables AI history sync (default off).
  2. Messages store role, text, citations and token counts. Provider request ids are stored; API keys and headers are not.
  3. Default retention is 90 days (proposal) with a setting for 7, 30, 90, 365 days and forever.
  4. Deleting a conversation deletes its rows immediately and the deletion is a tombstone so sync cannot resurrect it (HIS-002).
  5. A conversation linked to a deleted page keeps the conversation but marks the scope as missing.
  6. Export of a conversation produces JSON with messages and citations, and never includes the key or the raw request.
  7. A shared or published page never includes a conversation unless the user explicitly saves it as a page.
- **Data:** `chat_sessions` (existing) plus `ai_conversation_meta(session_id, provider, model, scope_json, retention_days)`; deletion tombstones in `sync_tombstones`.
- **API and events:** `GET /api/ai/conversations`, `DELETE /api/ai/conversations/:id`.
- **UI:** conversation list with delete and export, retention setting.
- **Repo placement:** `packages/core/src/ai/conversations.ts` (new), handler `apps/web/src/server/handlers/ai/chat` (extend).
- **Dependencies:** COL-041, HIS-002, HIS-004.
- **Acceptance:**
  - [ ] Retention purge removes old conversations at the chosen window.
  - [ ] Deleted conversations do not return after sync.
  - [ ] Export contains no secrets, checked by a fixture test.
  - [ ] Published pages never contain conversations.
- **Test plan:** fake-clock purge test; three-device deletion test; export fixture test.
- **Sources:** none external.
- **Baseline:** [~] `chat_sessions` stores messages for existing chat kinds. No retention, no deletion tombstones, no export.
- **Arabic and RTL:** Conversation text keeps per-message direction. Dates use locale format.

### COL-056 Study generation from notes

- **Parent / sub-features:** parent COL-040, children COL-056.1 to COL-056.3
- **What it does:** Turns a note, a transcript or a highlight set into cards, cloze cards and quiz questions, with review before anything enters a deck.
- **Rules and edge cases:**
  1. Generation inputs are a selection, a page, a transcript or a highlight set, and the output is a preview list, never a direct deck write.
  2. Each generated card shows its source block or segment so the learner can check the claim before accepting.
  3. Cloze generation must produce exactly one blank per card and mark the answer span; a card with two blanks is rejected by validation.
  4. Duplicate detection compares normalized front text against the target deck and flags near duplicates instead of adding them silently.
  5. The learner can edit any card in the preview; edits are kept when accepted.
  6. Accepting writes cards through the normal card creation path, so FSRS scheduling, deck limits and validation all apply.
  7. Batch size is capped at 50 cards per run (proposal) and a larger request is chunked with progress.
  8. A generation that produces fewer cards than requested reports the count instead of padding with weak cards.
  9. Generated cards carry a provenance field pointing at the source block id, shown in the card editor.
- **Data:** `cards` (existing) gains `source_ref` and `generated_by` columns, migration 053; preview items live in memory or a draft table `ai_card_drafts`.
- **API and events:** `POST /api/ai/cards/draft`, `POST /api/ai/cards/accept`; events `ai.cards.drafted`, `ai.cards.accepted`.
- **UI:** draft preview with source chips, edit, accept selected, reject all.
- **Repo placement:** `packages/core/src/ai/cards.ts` (new), reuse `clozeCardsSchema` and `AI_FEATURES['cloze-generator']`, UI `apps/web/src/components/ai/CardDraftList.tsx` (new).
- **Dependencies:** COL-040, LRN area (cards), existing cloze schema.
- **Acceptance:**
  - [ ] A two-blank cloze is rejected by validation.
  - [ ] Near duplicates are flagged, not added.
  - [ ] Accepted cards go through the normal creation path with scheduling intact.
  - [ ] Fewer-than-requested output is reported, not padded.
- **Test plan:** unit tests for cloze validation and duplicate detection; handler test for accept path; manual generation on an Arabic note.
- **Sources:** `../research/anki-inventory-01-core-model-studying.md` (card model context), `../research/appflowy-inventory-06-ai.md` (AI writers described).
- **Baseline:** [~] `AI_FEATURES['cloze-generator']` and `AI_FEATURES['course-generator']` exist in the transport. No draft preview, no provenance, no duplicate check.
- **Arabic and RTL:** Cloze blanks work on Arabic text and preserve diacritics around the blank. Card fronts render right to left when the text is Arabic, and the blank marker is direction-neutral.

### COL-057 Translation and Arabic writing support

- **Parent / sub-features:** parent COL-040, children COL-057.1 to COL-057.2
- **What it does:** Translates a selection or page between Arabic and English (and any provider-supported pair), with direction handling and a review step.
- **Rules and edge cases:**
  1. Translation targets are chosen explicitly. The app never infers a target from the user's interface language or location.
  2. Source direction is detected per paragraph and shown, and the user can override it per paragraph.
  3. Output is a suggestion (COL-040) and never replaces the original until accepted; the original is kept in the block's history (HIS-020).
  4. A translation of a whole page preserves block structure: one block in, one block out, in the same order.
  5. Inline code, URLs, mention tokens and citation markers are passed through unchanged, and the prompt states this.
  6. Technical terms without an accepted Arabic equivalent keep the English term with the Arabic in parentheses, and the glossary used is the user's own if one exists.
  7. Numbers and dates keep their meaning: a Hijri date in the source stays a Hijri date, and a Gregorian date is not silently converted.
  8. A translation longer than 20,000 characters (proposal) is chunked per block, and the chunk boundaries are stated.
  9. The translation records provider, model and source language in the suggestion metadata.
- **Data:** suggestion metadata only; no new table beyond COL-040's request log.
- **API and events:** `POST /api/ai/translate`; events as COL-040.
- **UI:** translate action with target picker, direction override, side-by-side review.
- **Repo placement:** `packages/core/src/ai/translate.ts` (new), prompts in `packages/core/src/ai/prompts.ts`.
- **Dependencies:** COL-040, COL-045, area 13 RTL rules.
- **Acceptance:**
  - [ ] Target language is explicit and never inferred.
  - [ ] Block structure and order are preserved, checked on a 20 block fixture.
  - [ ] Code, URLs and mentions pass through unchanged.
  - [ ] Hijri dates are not converted.
- **Test plan:** unit tests for structure preservation and passthrough; manual Arabic to English review; chunk boundary test.
- **Sources:** none external. Arabic and RTL rules come from area 13 of this spec.
- **Baseline:** [ ] No translation feature. The editor has direction handling from area 13.
- **Arabic and RTL:** This entry is the direction-heavy one: each translated block carries its resolved direction, mixed runs keep isolation characters, and the review view mirrors so source and target read naturally in both directions.

### COL-058 Citations and source attribution

- **Parent / sub-features:** parent COL-041, children COL-058.1
- **What it does:** Makes every AI claim traceable: citation chips in chat and suggestions, a source list per answer, and a rule for what happens when a source disappears.
- **Rules and edge cases:**
  1. A citation names a block id or row key plus a short quote (160 characters, proposal) captured at answer time.
  2. Citation chips open the source in a side peek and highlight the quoted range; if the range moved, the peek shows the block and says the quote moved.
  3. A source deleted after the answer keeps the citation as "source deleted" with the captured quote, so the answer's provenance is not erased.
  4. Answers built from more than 20 sources list them in a collapsible source list, ordered by first use.
  5. Citations are stored with the message and exported with it (COL-055).
  6. A citation to a page the reader cannot open renders as "restricted source" with no title, so permissions do not leak through citations.
  7. Model output that cites a block id not in the provided context is flagged as an unsupported citation and shown with a warning.
  8. Saving a chat as a page (COL-041 rule 7) converts citations into links to the source blocks.
- **Data:** citations in `chat_sessions.messages` JSON; `ai_citations(message_id, block_id, quote, captured_at)` optional table if queries need it, decision noted at implementation, migration 053.
- **API and events:** none beyond COL-041.
- **UI:** citation chips, source list, restricted source chip, unsupported citation warning.
- **Repo placement:** `packages/core/src/ai/citations.ts` (new), UI `apps/web/src/components/ai/CitationChip.tsx` (new).
- **Dependencies:** COL-041, COL-055, PGS-021.
- **Acceptance:**
  - [ ] A deleted source keeps its quote and shows "source deleted".
  - [ ] A citation to an unreadable page shows "restricted source" without a title.
  - [ ] A fabricated block id is flagged as unsupported.
  - [ ] Saving as a page turns citations into links.
- **Test plan:** unit tests for each state; handler permission test; Playwright peek and highlight.
- **Sources:** none external.
- **Baseline:** [ ] No citation model.
- **Arabic and RTL:** Quotes keep their captured direction. The peek highlights by logical offsets so Arabic quotes highlight correctly.

### COL-059 AI evaluation harness

- **Parent / sub-features:** parent COL-040, children COL-059.1
- **What it does:** Runs a fixed set of cases against each AI feature so a prompt or model change is measured instead of assumed.
- **Rules and edge cases:**
  1. Each feature has a golden set of at least 10 cases with input, expected properties and a pass rule. Properties are structural (schema valid, contains a citation, refuses in strict mode), not exact string matches.
  2. The harness runs against a stub provider in CI so it needs no key and no network, and against a real provider only when a developer asks.
  3. Schema validity is asserted for every JSON feature using the existing Zod schemas.
  4. Arabic cases are part of every feature's set, at least 3 of 10.
  5. A prompt change must include the before and after pass counts in the pull request.
  6. The harness reports failures with the case id and the property that failed, never with the model's full output in CI logs.
  7. Results are stored per run locally and compared to the previous run, with a regression flagged when a property that passed now fails.
- **Data:** fixtures in `packages/core/tests/fixtures/ai/`; results in a local JSON file, not committed.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/ai-eval/` (new), stub provider `packages/core/tests/helpers/stub-provider.ts` (new).
- **Dependencies:** COL-040, COL-048.
- **Acceptance:**
  - [ ] Every AI feature has a set with at least 10 cases and 3 Arabic cases.
  - [ ] CI runs the harness with the stub provider and no network.
  - [ ] A deliberate prompt regression fails at least one case.
  - [ ] CI logs contain case ids and property names, not full outputs.
- **Test plan:** the harness is the test; a mutation run proves it can fail.
- **Sources:** none external.
- **Baseline:** [ ] No evaluation harness.
- **Arabic and RTL:** Arabic cases assert that output direction markers and diacritics survive, not only that the text is non-empty.

### COL-060 AI output accessibility

- **Parent / sub-features:** parent COL-040, children COL-060.1
- **What it does:** Makes AI output usable with a screen reader and without motion: announcements, focus handling and readable code.
- **Rules and edge cases:**
  1. Streaming text is not announced word by word. The region is `aria-live="off"` while streaming and announces once when the request finishes.
  2. The suggestion card moves focus to its heading when it opens and returns focus to the editor on Accept or Discard.
  3. Code blocks in output are labelled with their language and copyable with a keyboard shortcut.
  4. Tables in output are real tables with header cells, not preformatted text.
  5. Long output is split into sections with headings so a screen reader can navigate by heading.
  6. Under reduced motion, the streaming caret does not animate and the card does not slide in.
  7. Every AI control has an accessible name that says what it does to what selection ("Improve selected text").
- **Data:** none new.
- **API and events:** none.
- **UI:** suggestion card, chat panel, screen-reader-only status text.
- **Repo placement:** `apps/web/src/components/ai/` components, tests in `apps/web/tests/ai-a11y.test.ts` (new).
- **Dependencies:** COL-040, area 16 accessibility rules.
- **Acceptance:**
  - [ ] Streaming is silent to a screen reader until finished.
  - [ ] Focus returns to the editor after Accept and Discard.
  - [ ] Output tables use header cells.
  - [ ] All controls have action-specific names.
- **Test plan:** axe checks; manual NVDA pass on the suggestion card; unit test of focus return.
- **Sources:** none external.
- **Baseline:** [ ] No AI-specific accessibility handling. Streaming and cards are new components.
- **Arabic and RTL:** Screen-reader output follows the text direction. Control names are translated and keep the action verb first.

## Research input for this file

`../research/appflowy-inventory-06-ai.md` describes AI chat pages, AI writers, workspace AI search, model selection and a local-first vault. Its statements about local processing and no data transfer are the vendor's own claims, not audited, and are not repeated here as facts. `../research/tana-inventory-03-ai-features.md` and `../research/capacities-inventory-04-ai.md` are dated and untested; their approval settings grant nothing to our workflow. `../research/obsidian-inventory-14-web-clipper.md` supplies one failure case we test against: silent truncation. All caps and byte numbers in this file are proposals.
