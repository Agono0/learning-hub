# 16.87 Prompt transport panel

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the copy and paste AI panel, read from `apps/web/src/components/TransportPanel.tsx`, `packages/core/src/ai/transport.ts`, the transport route and `apps/web/src/lib/transport.ts`. The validation error defect in TRP-002 comes from reading the code and was not run.

### TRP-001 Prompt transport panel flow
- **Parent / sub-features:** TRP-000 copy and paste AI flow. Children TRP-002, TRP-003.
- **What it does:** The panel lets a user run any AI feature with their own chatbot: copy a prompt packet, paste the reply, and have it checked.
- **Rules and edge cases:**
  1. Verified: the panel loads the packet for a feature with `GET /api/ai/transport?feature=...`; when the cleaned parameters serialize to over 3000 characters it uses `POST {feature, params}` instead, because GET query strings have size limits. Empty, null or blank parameters are dropped first.
  2. Verified packet shape `AIEnvelope {v: 1, feature, system, prompt, schema?}`; `buildAIEnvelope` throws when the feature name is blank; the user copies the whole envelope as JSON with 2 space indent.
  3. Verified: the pasted reply goes to `POST /api/ai/transport {feature, result}`; a text feature returns `{ok, kind:'text', result: trimmed}`; a JSON feature is parsed (fences stripped, JSON extracted) and checked with the feature's zod schema; success returns `{ok, kind:'json', data}`.
  4. Verified: `onValidated(data, kind)` is called only when the reply is ok; the panel also shows a collapsible manual mode (title, summary, numbered steps) for people who use no AI at all.
  5. Verified: the Validate button is disabled while the textarea is blank or a check is running; the label changes to 'Validating...'; there is no size cap on the pasted text in the panel (a server cap is not seen in the lines read; unverified).
  6. Rule: the panel works with the network cut to the local server only; nothing is sent to any AI provider by the panel itself (it only copies and validates).
  7. Rule: the pasted text is never stored by the panel; only the validated data goes to the caller.
  8. Rule: a pasted reply over 200000 characters is refused with 'Reply is too long' before sending (proposal).
- **Data:** Types `TransportInfo`, `TransportResult`, `ManualModeInfo` in the component; `AIEnvelope` in core (verified).
- **API and events:** `GET` and `POST /api/ai/transport` (exist); `useAiStatus` reads provider status with a 30 s stale time (exists).
- **UI:** Header row (title, Copy envelope, manual mode, Hide or Show prompt), prompt preview (max height 160 px, scrolls), expected reply shape, paste box, Validate and use, result text.
- **Repo placement:** `packages/core/src/apps/web/src/components/TransportPanel.tsx (exists).ts` (new), tests `packages/core/tests/TransportPanel.tsx (exists).test.ts` (new)
- **Dependencies:** TRP-002
- **Acceptance:**
  - [ ] A 3001 character parameter set uses POST.
  - [ ] Blank parameters are not sent.
  - [ ] A valid JSON reply calls onValidated with data.
  - [ ] A text feature returns the trimmed reply.
  - [ ] The 200001 character reply is refused locally.
  - [ ] The panel works offline against the local server.
- **Test plan:** Tests (new, `apps/web/tests/transport-panel.test.tsx`; none exists, `transport-retry.test.ts` covers another helper): `params_3000_uses_get`, `params_3001_uses_post`, `blank_params_dropped`, `envelope_copy_has_indent_2`, `validate_disabled_blank`, `valid_json_calls_on_validated`, `text_feature_trimmed`, `reply_200001_refused`, `manual_steps_render_numbered`.
- **Sources:** `apps/web/src/components/TransportPanel.tsx`, `packages/core/src/ai/transport.ts`, `apps/web/src/server/handlers/ai/transport/route.ts` and `apps/web/src/lib/transport.ts` (read).
- **Baseline:** `[x]` the panel, envelope and checks exist (verified); the reply size cap and a component test file are `[ ]`.
- **Arabic and RTL:** Prompt packets stay as written by the feature; the panel chrome is in Arabic and the packet preview stays left to right.

### TRP-002 Validation errors show as network error
- **Parent / sub-features:** TRP-001.
- **What it does:** A verified defect: a bad pasted reply is reported as a network error, hiding the helpful message the server sends.
- **Rules and edge cases:**
  1. Verified server behavior: for a JSON reply that fails the schema the route answers HTTP 400 with `{ok:false, error}`, where the error names the feature and every schema problem as 'path: message' joined by '; ' (from `parseAIEnvelopeResult`).
  2. Verified client behavior: `apiSend` goes through `expectJson`, which throws for any status outside 200 to 299, so the mutation ends in its error state and `validate.data` stays empty.
  3. Verified panel code: the sentence for `validate.data?.ok === false` can never show for this path, while `validate.isError` shows the fixed text 'network error'. So a user who pastes a reply with a missing field sees 'network error' and not 'cards.0.text: Too small'. This was found by reading the code, not by running it.
  4. Fix (proposal): read the thrown error message and show it; keep 'network error' only when no HTTP status is present; the error text is plain text, never HTML.
  5. Rule: show at most 3 schema problems and 'and 4 more' for the rest, each on its own line.
  6. Rule: the error region is a polite live region so a screen reader hears it (`role='status'`), not red color only.
  7. Rule: after an error the pasted text stays in the box and focus returns to it.
  8. Rule: a retry button is not needed; editing the text and pressing Validate again is the flow.
- **Data:** No stored data.
- **API and events:** `POST /api/ai/transport` error body `{ok:false, error}` with status 400 (exists).
- **UI:** Under the paste box: a status line with the schema problems; the box keeps the text.
- **Repo placement:** `packages/core/src/apps/web/src/components/TransportPanel.tsx (exists).ts` (new), tests `packages/core/tests/TransportPanel.tsx (exists).test.ts` (new)
- **Dependencies:** TRP-001
- **Acceptance:**
  - [ ] A reply missing a required field shows the field path and message.
  - [ ] A real network failure still shows 'network error'.
  - [ ] Only 3 problems show with 'and N more'.
  - [ ] The text stays in the box and focus returns.
  - [ ] A screen reader hears the error.
- **Test plan:** Tests (new): `schema_error_message_shown` (input '{"cards":[{"text":"ab"}]}' for the cloze feature expects a message containing 'cards.0.text'), `network_failure_shows_network_error`, `problems_capped_3_plus_n_more`, `error_region_role_status`, `text_kept_after_error`, `focus_returns_to_box`, `error_text_not_html`.
- **Sources:** `apps/web/src/components/TransportPanel.tsx`, `packages/core/src/ai/transport.ts`, `apps/web/src/server/handlers/ai/transport/route.ts` and `apps/web/src/lib/transport.ts` (read).
- **Baseline:** `[ ]` the defect is open in the code read; the 400 body and the throwing client are verified by reading.
- **Arabic and RTL:** Schema paths stay in English and left to right inside the Arabic sentence.

### TRP-003 Panel accessibility
- **Parent / sub-features:** TRP-001, TRP-002.
- **What it does:** Gaps in labels, status and keyboard use found in the panel code.
- **Rules and edge cases:**
  1. Verified: the paste box has only a placeholder and no label; the prompt preview is a `pre` with no name; the copy button changes its icon to a check for 1500 ms but gives no text or announcement; the 'Hide prompt' button has `aria-expanded` but the manual mode toggle has none.
  2. Verified: copying uses `navigator.clipboard?.writeText(...).then(...)`; if the browser has no clipboard API nothing happens and no message appears, and a rejected write is not handled.
  3. Verified: the loading text 'Loading prompt...' and the load failure sentence are plain divs, not live regions.
  4. Rule: the paste box has a visible label 'Reply from your chatbot'; the preview has an accessible name 'Prompt to copy'.
  5. Rule: copy shows the text 'Copied' for 2500 ms (as the Arena button) in a polite live region, and 'Copy failed. Select the text and copy it by hand' on error or when the API is missing, with the preview text selectable.
  6. Rule: both toggles carry `aria-expanded`; the manual steps list is an ordered list (already `ol`).
  7. Rule: the buttons are at least 44 px high on coarse pointers (the button class sizes are not verified here).
  8. Rule: `ml-auto` on the Hide button is a physical margin; use `ms-auto` so it sits at the end in Arabic.
- **Data:** No stored data.
- **API and events:** Clipboard API with a fallback message.
- **UI:** Labeled paste box, named preview, text status for copy, expanded states on both toggles.
- **Repo placement:** `packages/core/src/apps/web/src/components/TransportPanel.tsx (exists).ts` (new), tests `packages/core/tests/TransportPanel.tsx (exists).test.ts` (new)
- **Dependencies:** TRP-001, TRP-002
- **Acceptance:**
  - [ ] The paste box has a label.
  - [ ] Copy announces 'Copied'.
  - [ ] Missing clipboard API shows the fallback sentence.
  - [ ] Both toggles expose their state.
  - [ ] The Hide button sits at the end in Arabic.
- **Test plan:** Tests (new): `paste_box_has_label`, `preview_has_name`, `copy_success_text_2500ms`, `copy_api_missing_fallback_text` (navigator.clipboard undefined), `copy_rejected_fallback_text`, `toggles_have_aria_expanded`, `hide_button_logical_margin`, `loading_text_is_status`, `touch_targets_44px_coarse`.
- **Sources:** `apps/web/src/components/TransportPanel.tsx`, `packages/core/src/ai/transport.ts`, `apps/web/src/server/handlers/ai/transport/route.ts` and `apps/web/src/lib/transport.ts` (read).
- **Baseline:** `[~]` aria-expanded on one toggle and an ordered steps list exist (verified); labels, copy text, fallback and logical margin are `[ ]`.
- **Arabic and RTL:** Labels exist in Arabic; the envelope text stays as served.
