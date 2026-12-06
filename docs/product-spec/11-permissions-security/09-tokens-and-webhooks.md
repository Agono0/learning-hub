# 11.10 Tokens, webhooks and integrations

**Status:** reachable - `apps/web/app/settings/account/page.tsx` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Machine access is the easiest place to lose control: a token that outlives its purpose, a webhook nobody verifies, an integration that keeps a copy after it is disconnected. These entries fix the rules for all three. PRM-009 introduces the token principal; this file extends it.

> **Removal note (2026-12-06).** The personal API token system these first entries specify was removed
> in section S56: a token authenticated nothing. `packages/core/src/permissions/tokens.ts` and its
> test were deleted in #2148, `packages/db/src/repos/api-tokens.ts` went with the table, migration
> 642 drops `api_tokens`, and `apps/web/tests/tokens-removed.test.ts` fails if the route, the
> handlers, the studio or a caller comes back. The credential system that exists is `api_keys`, with
> its own entries. PRM-125 and PRM-126 are kept below as the record of what was built and then
> removed, not as a description of the tree; their baseline markers are `[ ]` for that reason. The
> webhook and integration entries (PRM-127 to PRM-133) are unaffected: `packages/core/src/permissions/webhooks.ts`
> is still there.

### PRM-125 Token scopes and lifetime

- **Parent / sub-features:** children PRM-126 (rotation), PRM-134 (rate limits), PRM-135 (activity)
- **What it does:** A token carries an explicit capability list, a mandatory expiry and a label. It can never hold a capability the creator does not have, and its lifetime is capped by the workspace session policy.
- **Rules and edge cases:**
  - 1. The capability list is a subset of the creator's capabilities at creation time; a superset is refused with `token_scope_too_broad`.
  - 2. Expiry is required, at most 365 days (`proposal`), and at most the workspace `max_session_days` when that is shorter (PRM-112).
  - 3. The label is 1 to 60 characters and is shown in every place the token appears.
  - 4. The secret is returned once, is 32 bytes of CSPRNG output in base64url, and is stored as a SHA-256 hash with a random salt.
  - 5. A token cannot hold `billing`, `member.manage`, `workspace.delete` or `audit.read` in release 1.
  - 6. Deleting the creator's account revokes every token they created, in the same transaction.
- **Data:** `api_tokens` from PRM-009 with `salt`, `expires_at`, `capabilities text[]`, migration `097`.
- **API and events:** `POST /api/workspace/tokens` (PRM-009), `GET /api/workspace/tokens`. Events `token.created`, `token.expired`.
- **UI:** Creation dialog with the capability checkboxes limited to the creator's set, the expiry select and the one-time secret panel.
- **Repo placement:** core `packages/core/src/permissions/tokens.ts` (deleted in #2148), handler `apps/web/src/server/handlers/workspace/tokens/route.ts` (deleted), page `apps/web/app/settings/developer/page.tsx` (deleted).
- **Dependencies:** PRM-009, PRM-112, PRM-003.
- **Acceptance:**
  - [x] A superset of the creator's capabilities is refused.
  - [x] Expiry is required and capped by the session policy.
  - [x] The secret is stored hashed with a salt.
  - [x] Account deletion revokes the creator's tokens.
- **Test plan:** unit (scope subset, lifetime cap), handler (create with a broad scope), UI (checkbox set), manual script (use a token after its expiry).
- **Sources:** our design; PRM-009 sets the principal and this entry tightens it.
- **Baseline:** `[ ]` removed in S56, deleted in #2148 - what was built and then deleted: `packages/core/src/permissions/tokens.ts` (the scope subset, the reserved four, the expiry cap, the 32 byte secret, the salted SHA-256, the state, the rotation window, the last-use throttle), migration 097 (`api_tokens`), `packages/db/src/repos/api-tokens.ts`, `GET/POST /api/workspace/tokens` with rotate and revoke, and the `/settings/developer` screen. As built: the creator's capabilities are resolved from their membership on the server, never taken from the request; `revokeTokensForCreator` exists and is tested but the account-deletion route does not call it yet, and no audit event is emitted because there is no auth audit writer.
- **Arabic and RTL:** The label may be Arabic; the secret is LTR and the copy action keeps the whole value.

### PRM-126 Token rotation and last use

- **Parent / sub-features:** children PRM-126.1 (rotate), PRM-126.2 (overlap), PRM-126.3 (last used)
- **What it does:** A token can be rotated with a short overlap so a running integration does not break, and the list shows when each token was last used.
- **Rules and edge cases:**
  - 1. Rotation creates a new token with the same scope and a 24 hour overlap (`proposal`) during which the old token still works.
  - 2. The overlap end time is shown, and the old token is revoked automatically at that time even if the integration never switches.
  - 3. `last_used_at` is updated at most once per minute per token to avoid a write on every request.
  - 4. A token never used after 30 days is flagged `unused` in the list, not revoked automatically.
  - 5. Rotation is audited with both token ids and no secrets.
  - 6. Rotating a token that already has an overlap in progress is refused with `rotation_in_progress`.
- **Data:** `api_tokens.rotated_from`, `api_tokens.overlap_ends_at`, `api_tokens.last_used_at`, migration `097`.
- **API and events:** `POST /api/workspace/tokens/:id/rotate`. Events `token.rotated`, `token.overlap_ended`.
- **UI:** Row menu `Rotate` with the overlap notice and the new secret panel; the list shows last used as a relative time.
- **Repo placement:** core `packages/core/src/permissions/tokens.ts` (deleted in #2148), handler `apps/web/src/server/handlers/workspace/tokens/route.ts` (deleted), page `apps/web/app/settings/developer/page.tsx` (deleted).
- **Dependencies:** PRM-125, PRM-009, PRM-040.
- **Acceptance:**
  - [x] The overlap is 24 hours and ends automatically.
  - [x] `last_used_at` is written at most once a minute.
  - [x] Unused tokens are flagged, not revoked.
  - [x] A second rotation is refused.
- **Test plan:** unit (overlap timing, last-used throttle), handler (rotate, use old inside overlap, use old after), UI (relative time), manual script (rotate and switch a script).
- **Sources:** our design.
- **Baseline:** `[ ]` removed in S56 with the table it rotated - what was built and then deleted: rotation created a token with the same scope and a 24 hour overlap, `endFinishedOverlaps` revokes the old one when the window passes, a second rotation inside an overlap is refused with `rotation_in_progress`, `last_used_at` is written at most once a minute, and a token unused for 30 days is flagged rather than revoked. As built: nothing presents a token yet, so `touchTokenLastUsed` and `verifyApiToken` are what a middleware calls.
- **Arabic and RTL:** The relative time uses the format from 13; the overlap end date follows the locale calendar.

### PRM-127 Webhook payloads are signed

- **Parent / sub-features:** children PRM-127.1 (signature), PRM-127.2 (timestamp), PRM-127.3 (headers)
- **What it does:** Every webhook delivery carries an HMAC-SHA256 signature over the timestamp and the exact body, so a receiver can reject a forged or edited delivery.
- **Rules and edge cases:**
  - 1. The signed string is `<timestamp>.<raw body>`, and the signature header is `x-lh-signature: t=<unix>,v1=<hex>`.
  - 2. The key is the webhook secret, 32 bytes of CSPRNG output shown once at creation.
  - 3. The receiver compares with a constant-time function; our own client sample does so and the docs show that code.
  - 4. A body that is re-serialized by a proxy fails the signature, so the docs tell receivers to verify the raw bytes.
  - 5. The signature covers the delivery id header too, through the body field `deliveryId`.
  - 6. A missing signature header is refused by the sample receiver with `no_signature`.
- **Data:** `webhooks(id, workspace_id, url, secret_hash, secret_enc, events text[], created_by, created_at, disabled_at)`, migration `098`.
- **API and events:** `POST /api/workspace/webhooks`. Event `webhook.created`.
- **UI:** Creation dialog with the endpoint URL, the event checkboxes, the one-time secret and a `Send test` action.
- **Repo placement:** core `packages/core/src/permissions/webhooks.ts` (new), worker `apps/worker/src/webhook-delivery.ts` (new), page `apps/web/app/settings/developer/page.tsx`.
- **Dependencies:** ENC-011, PRM-128, PRM-129.
- **Acceptance:**
  - [ ] The signed string includes the timestamp and the raw body.
  - [ ] The header format is fixed.
  - [ ] The sample receiver verifies raw bytes.
  - [ ] A missing header is refused by the sample.
- **Test plan:** unit (signature over raw bytes, re-serialization failure), worker test (delivery headers), UI (one-time secret), manual script (receive a delivery in the sample).
- **Sources:** our design; `hmacSha256` in `packages/core/src/crypto-sync.ts` is the implementation used.
- **Baseline:** `[ ]` no webhooks.
- **Arabic and RTL:** The endpoint URL renders LTR; the event names are English keys with translated descriptions beside them.

### PRM-128 Delivery ids and the replay window

- **Parent / sub-features:** children PRM-128.1 (id), PRM-128.2 (window), PRM-128.3 (duplicate)
- **What it does:** Each delivery has a unique id and a timestamp, and a receiver rejects a delivery whose timestamp is outside five minutes or whose id it has already seen.
- **Rules and edge cases:**
  - 1. The delivery id is a UUIDv4 and appears in the body as `deliveryId` and in a header.
  - 2. The timestamp is the send time in Unix seconds and is inside the signature.
  - 3. A delivery older than five minutes is refused by the sample receiver with `stale_delivery`.
  - 4. A repeated delivery id is refused with `duplicate_delivery`; the sample keeps ids in a small set with a five minute window.
  - 5. A retry of the same event keeps the same delivery id, so a receiver can deduplicate a retry.
  - 6. A new event gets a new id even when the payload is identical.
- **Data:** no new table; the id lives in the delivery payload.
- **API and events:** delivery worker sets the fields.
- **UI:** The webhook log lists each delivery with its id and time so a receiver can compare.
- **Repo placement:** core `packages/core/src/permissions/webhooks.ts`, worker `apps/worker/src/webhook-delivery.ts`, page `apps/web/app/settings/developer/page.tsx`.
- **Dependencies:** PRM-127, PRM-129.
- **Acceptance:**
  - [ ] The id is a UUIDv4 in both places.
  - [ ] Retries keep the id.
  - [ ] New events get a new id.
  - [ ] The sample refuses stale and duplicate deliveries.
- **Test plan:** unit (id stability on retry), worker test (payload), UI (log rows), manual script (replay a captured delivery at the sample).
- **Sources:** our design.
- **Baseline:** `[ ]` no webhooks.
- **Arabic and RTL:** Ids are LTR; the log table mirrors and the time uses the workspace timezone.

### PRM-129 Retries and the dead letter list

- **Parent / sub-features:** children PRM-129.1 (schedule), PRM-129.2 (dead letter), PRM-129.3 (manual retry)
- **What it does:** A failed delivery is retried on a fixed schedule, then parked in a dead letter list where a person can inspect it and retry by hand.
- **Rules and edge cases:**
  - 1. The schedule is 1 minute, 5 minutes, 30 minutes, 2 hours and 6 hours, five attempts in total (`proposal`).
  - 2. A 2xx response stops retries; a 4xx other than 408 and 429 stops retries immediately, because a bad request will not improve.
  - 3. After five failures the delivery moves to the dead letter list with the last status code and the last response body truncated to 1,000 characters.
  - 4. A webhook with more than 100 dead letters is disabled and the owner is notified once.
  - 5. A manual retry keeps the original delivery id and counts as a new attempt.
  - 6. Dead letters are kept 30 days, then deleted with the retention job.
- **Data:** `webhook_deliveries(id, webhook_id, event, payload_json, attempts, last_status, last_body, next_attempt_at, delivered_at, dead_at)`, migration `099`.
- **API and events:** `POST /api/workspace/webhooks/:id/deliveries/:deliveryId/retry`, `GET /api/workspace/webhooks/:id/dead-letters`.
- **UI:** Webhook detail page with a delivery log, a dead letter tab and a retry action per row.
- **Repo placement:** worker `apps/worker/src/webhook-delivery.ts` (new), handler `apps/web/src/server/handlers/workspace/webhooks/route.ts` (new), page `apps/web/app/settings/developer/page.tsx`.
- **Dependencies:** PRM-127, PRM-128, PRM-116.
- **Acceptance:**
  - [ ] The five-attempt schedule is used.
  - [ ] A non-retryable 4xx stops immediately.
  - [ ] 100 dead letters disable the webhook with one notice.
  - [ ] Dead letters expire after 30 days.
- **Test plan:** unit (schedule, retryable classification), worker test (dead letter transition), UI (tabs), manual script (point a webhook at a 500 endpoint).
- **Sources:** our design.
- **Baseline:** `[ ]` no webhooks.
- **Arabic and RTL:** Status codes and response bodies are LTR code spans; the schedule is described in translated words with locale digits.

### PRM-130 Rotating a webhook secret

- **Parent / sub-features:** children PRM-130.1 (rotate), PRM-130.2 (dual secret), PRM-130.3 (end)
- **What it does:** A webhook secret can be rotated with a 24 hour window in which both secrets are accepted, so a receiver can switch without dropping deliveries.
- **Rules and edge cases:**
  - 1. Rotation returns the new secret once and stores both hashes with an overlap end time.
  - 2. During the overlap, a delivery carries two signature headers, `x-lh-signature` for the new secret and `x-lh-signature-old` for the previous one.
  - 3. After the overlap the old header is dropped and the old hash is deleted.
  - 4. Rotating twice inside an overlap is refused with `rotation_in_progress`.
  - 5. The sample receiver checks the new header first and falls back to the old one, and the docs say so.
  - 6. Rotation is audited with the webhook id and no secret.
- **Data:** `webhooks.secret_prev_hash`, `webhooks.overlap_ends_at`, migration `098`.
- **API and events:** `POST /api/workspace/webhooks/:id/rotate-secret`. Event `webhook.secret_rotated`.
- **UI:** `Rotate secret` with the new secret panel and the overlap end time.
- **Repo placement:** core `packages/core/src/permissions/webhooks.ts`, worker `apps/worker/src/webhook-delivery.ts`, page `apps/web/app/settings/developer/page.tsx`.
- **Dependencies:** PRM-127, PRM-129.
- **Acceptance:**
  - [ ] Both secrets are accepted during the overlap.
  - [ ] Both headers are sent during the overlap.
  - [ ] The old header disappears after the overlap.
  - [ ] A second rotation is refused.
- **Test plan:** unit (dual verification), worker test (headers), UI (panel), manual script (rotate and verify at the sample).
- **Sources:** our design.
- **Baseline:** `[ ]` no webhooks.
- **Arabic and RTL:** The overlap time is described in translated words; the secret is LTR and masked after the first view.

### PRM-131 Integration consent screen

- **Parent / sub-features:** children PRM-131.1 (scopes), PRM-131.2 (data list), PRM-131.3 (refusal)
- **What it does:** Connecting an integration shows exactly which capabilities it asks for and which data it will read, in a list a person can scan, before any token is issued.
- **Rules and edge cases:**
  - 1. The screen lists each capability with a plain sentence, not a scope string.
  - 2. It names the data categories the integration reads and whether it writes anything.
  - 3. The approve button is disabled until the person scrolls to the end of the list on small screens.
  - 4. Declining returns to the previous screen and issues no token.
  - 5. A scope increase later requires a new consent screen; an existing token is never widened silently.
  - 6. The consent record stores the scopes, the time and the principal, and is audited.
- **Data:** `integration_consents(id, principal_id, integration_id, scopes text[], granted_at, revoked_at)`, migration `100`.
- **API and events:** `POST /api/integrations/:id/consent`. Events `integration.consented`, `integration.declined`.
- **UI:** Full-screen consent page with the capability list, the data list and two actions.
- **Repo placement:** core `packages/core/src/permissions/integrations.ts` (new), handler `apps/web/src/server/handlers/integrations/consent/route.ts` (new), page `apps/web/app/integrations/[id]/consent/page.tsx` (new).
- **Dependencies:** PRM-125, PRM-003, PRM-040.
- **Acceptance:**
  - [ ] Every capability has a plain sentence.
  - [ ] Data categories are named.
  - [ ] Declining issues no token.
  - [ ] A scope increase needs a new consent.
- **Test plan:** unit (scope rendering), handler (consent then token), UI (scroll gate), manual script (connect and decline).
- **Sources:** our design.
- **Baseline:** `[ ]` no integrations.
- **Arabic and RTL:** Capability sentences are authored in Arabic; scope strings appear only in an LTR details expander for support.

### PRM-132 Disconnecting an integration

- **Parent / sub-features:** children PRM-132.1 (revoke), PRM-132.2 (data purge), PRM-132.3 (confirmation)
- **What it does:** Disconnecting revokes the token, deletes the stored credentials, and offers to delete the data the integration created, with the counts shown before the choice.
- **Rules and edge cases:**
  - 1. Revocation happens first, so the integration cannot write while the purge runs.
  - 2. Stored credentials are deleted in the same transaction as the revocation.
  - 3. The data purge is a separate choice with counts per content type, and the default is keep.
  - 4. Content the person edited by hand after import is never purged automatically; the dialog lists it as kept.
  - 5. The disconnect is audited with the integration id and the purge choice.
  - 6. A reconnect creates a new consent and a new token; the old consent stays revoked.
- **Data:** `integration_consents.revoked_at`, `integration_data(id, integration_id, content_type, content_id)` for the purge mapping, migration `100`.
- **API and events:** `DELETE /api/integrations/:id`. Events `integration.disconnected`, `integration.purged`.
- **UI:** Disconnect dialog with the credential list, the purge choice and per-type counts.
- **Repo placement:** core `packages/core/src/permissions/integrations.ts`, handler `apps/web/src/server/handlers/integrations/route.ts` (new), page `apps/web/app/settings/integrations/page.tsx` (new).
- **Dependencies:** PRM-131, PRM-133, PRM-040.
- **Acceptance:**
  - [ ] Revocation precedes the purge.
  - [ ] Credentials are deleted with the revocation.
  - [ ] The purge default is keep.
  - [ ] Hand-edited content is kept and listed.
- **Test plan:** unit (purge plan), handler (disconnect then attempt a write), UI (dialog), manual script (disconnect with imported content).
- **Sources:** our design.
- **Baseline:** `[ ]` no integrations.
- **Arabic and RTL:** Counts use locale digits and the per-type list is a definition list that mirrors.

### PRM-133 Storing third-party credentials

- **Parent / sub-features:** children PRM-133.1 (encryption), PRM-133.2 (refresh), PRM-133.3 (failure)
- **What it does:** An OAuth access or refresh token from an integration is stored encrypted with the device or workspace key, never in plain text and never in a log.
- **Rules and edge cases:**
  - 1. A token is encrypted with AES-256-GCM under a key derived from the workspace secret store, with the integration id as additional data.
  - 2. A refresh token is used only by the worker that owns the integration, never by the browser.
  - 3. A refresh failure marks the integration `needs attention` and notifies the person once.
  - 4. An expired access token is refreshed before use and the new value replaces the old one atomically.
  - 5. A token is never returned by any read route; the settings page shows the integration state and the last successful call.
  - 6. Removing the integration deletes the encrypted token (PRM-132).
- **Data:** `integration_credentials(integration_id, access_enc, refresh_enc, expires_at, updated_at)`, migration `100`.
- **API and events:** internal only.
- **UI:** Integration row shows `Connected, last checked 3 minutes ago` and a `Reconnect` action on failure.
- **Repo placement:** core `packages/core/src/permissions/integrations.ts`, worker `apps/worker/src/integration-refresh.ts` (new).
- **Dependencies:** ENC-032, PRM-131, PRM-132.
- **Acceptance:**
  - [ ] Tokens are encrypted with additional data binding them to the integration.
  - [ ] Refresh runs only in the worker.
  - [ ] A failure notifies once.
  - [ ] No read route returns a token.
- **Test plan:** unit (encrypt and decrypt, additional data mismatch), worker test (refresh failure), UI (state row), manual script (revoke access at the provider and watch the state).
- **Sources:** our design.
- **Baseline:** `[ ]` no integrations.
- **Arabic and RTL:** The state sentence is translated and the relative time uses the format from 13.

### PRM-134 Rate limits per token

- **Parent / sub-features:** children PRM-134.1 (limits), PRM-134.2 (headers), PRM-134.3 (burst)
- **What it does:** Each token has a request budget per minute and a smaller burst allowance, and a response carries the remaining budget in headers so a client can back off before it is refused.
- **Rules and edge cases:**
  - 1. Default budget is 600 requests per minute per token and 60 in a one second burst (`proposal`).
  - 2. A response carries `x-lh-ratelimit-remaining` and `x-lh-ratelimit-reset`.
  - 3. An over-budget request returns 429 with `retryAfterSeconds`, and the refusal does not consume budget.
  - 4. The budget is per token, not per IP, so two tokens from one host do not share it.
  - 5. A token that hits the limit 10 minutes in a row is flagged in the token list and the owner is notified once.
  - 6. The counters live in the database so a restart does not reset a budget.
- **Data:** `rate_counters` from PRM-025 with a token key namespace.
- **API and events:** enforced in the token guard. Event `rate_limit.hit` sampled (PRM-025).
- **UI:** The token row shows the current budget usage on hover; the developer page documents the headers.
- **Repo placement:** core `packages/core/src/permissions/rate-limit.ts`, server `apps/web/src/server/handlers/guard.ts`.
- **Dependencies:** PRM-125, PRM-025.
- **Acceptance:**
  - [ ] Budget and burst are both enforced.
  - [ ] Headers are present on every response.
  - [ ] A 429 does not consume budget.
  - [ ] Counters survive a restart.
- **Test plan:** unit (window and burst math), handler (429 and headers), UI (usage), manual script (a loop of 700 requests).
- **Sources:** our design.
- **Baseline:** `[~]` a fixed-window counter exists in `packages/core/src/leagues/authority.ts`; nothing applies it to tokens.
- **Arabic and RTL:** The header values are numbers in LTR; the documentation page is translated and keeps header names LTR.

### PRM-135 Token activity visibility

- **Parent / sub-features:** children PRM-135.1 (log), PRM-135.2 (shape), PRM-135.3 (retention)
- **What it does:** A token's recent activity is visible to the workspace: which capability was used, when, and from which route, without request bodies.
- **Rules and edge cases:**
  - 1. Each entry stores the token id, the capability, the route pattern, the status code and the time.
  - 2. No request body, query string or header is stored.
  - 3. Entries are aggregated per minute per route for display, and the raw rows expire after 7 days (`proposal`).
  - 4. An admin can filter by token and by status code.
  - 5. A 403 from a token is visible, because a token trying capabilities it does not hold is worth noticing.
  - 6. The log is separate from the audit log, which keeps only the sensitive actions from PRM-047.
- **Data:** `token_activity(token_id, minute, route, status, count)`, migration `101`.
- **API and events:** `GET /api/workspace/tokens/:id/activity`.
- **UI:** Token detail drawer with an activity table and a status filter.
- **Repo placement:** core `packages/core/src/permissions/tokens.ts` (deleted in #2148), handler `apps/web/src/server/handlers/workspace/tokens/route.ts` (deleted), page `apps/web/app/settings/developer/page.tsx` (deleted).
- **Dependencies:** PRM-125, PRM-047, PRM-045.
- **Acceptance:**
  - [ ] Only the five fields are stored.
  - [ ] Aggregation is per minute.
  - [ ] Raw rows expire after 7 days.
  - [ ] A 403 is visible.
- **Test plan:** unit (aggregation), handler (activity read), UI (drawer), manual script (use a token and read the table).
- **Sources:** our design.
- **Baseline:** `[ ]` no token table.
- **Arabic and RTL:** Route patterns stay LTR; the table mirrors and times use the workspace timezone.

### PRM-136 Credential change revokes machine access

- **Parent / sub-features:** children PRM-136.1 (password), PRM-136.2 (second factor), PRM-136.3 (notice)
- **What it does:** Changing the account password, resetting the second factor or removing a device revokes every session and every token the principal created, and the person is told before the change is saved.
- **Rules and edge cases:**
  - 1. A password change revokes all sessions and all tokens, in one transaction.
  - 2. A second-factor reset does the same, because the reset is the recovery path an attacker would use.
  - 3. Device revocation (ENC-026) revokes sessions bound to that device only, not every token.
  - 4. The confirmation lists the counts (`3 sessions and 2 tokens will be signed out`).
  - 5. A token owner who wants to keep a token running must re-create it after the change, and the docs say so.
  - 6. The revocation writes one audit event per token and one for the session sweep, not one per session.
- **Data:** no new table.
- **API and events:** inside the password and factor routes. Events `credentials.changed`, `token.revoked_all`.
- **UI:** Confirmation dialog before the change with the counts, and a result screen listing what was revoked.
- **Repo placement:** core `packages/core/src/permissions/sessions.ts`, handler `apps/web/src/server/handlers/auth/password/route.ts` (new), page `apps/web/app/settings/account/page.tsx`.
- **Dependencies:** PRM-075, PRM-125, PRM-122.
- **Acceptance:**
  - [ ] A password change revokes sessions and tokens together.
  - [ ] A factor reset does the same.
  - [ ] Device revocation stays device scoped.
  - [ ] The counts are shown before the change.
- **Test plan:** unit (revocation plan), handler (change then use a token), UI (confirmation), manual script (change the password and watch a script fail).
- **Sources:** our design.
- **Baseline:** `[ ]` no session sweep exists; `packages/core/src/permissions/` holds only `index.ts` (verified).
- **Arabic and RTL:** The count sentence uses Arabic plural forms for both nouns and the result list keeps token labels in their own direction.
