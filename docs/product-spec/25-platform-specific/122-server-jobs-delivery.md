# Headless server jobs and delivery: digest, web push and webhooks

Grounded in `apps/server/src/{digest,push,webhooks}.ts` (headers and bodies read this session).

### PLAT-1026 Weekly digest job

- **What it does:** apps/server/src/digest.ts is the one-shot weekly digest: it builds a compact weekly study summary from the local database and POSTs it to every configured webhook URL, plus a web-push notification when VAPID keys exist.
- **Repo placement:** `apps/server/src/digest.ts`.
- **Rules:**
  - The job is one-shot and externally scheduled (cron or Task Scheduler), invoked as `node --import tsx apps/server/src/digest.ts`; the server itself runs no timer for it.
  - The summary window is the trailing 7 days from job time.
  - Delivery fans out to every URL in `LEARNING_HUB_WEBHOOKS` (same env format as the webhook module) through `postDigestSummary`, and to browsers through `sendPushToAll` when VAPID is configured.
  - The digest reads the local database directly; no remote state is required to build it.
- **Acceptance:**
  - [ ] A run with two configured URLs posts to both.
  - [ ] A run without VAPID keys skips push and still posts webhooks.
  - [ ] The summary covers exactly the trailing 7 days.
- **Baseline:** [x] Implemented: `apps/server/src/digest.ts` shipped.
- **Dependencies:** PLAT-1027, PLAT-1028; DISC-379, DISC-393.
- **Notes:** One-shot-by-cron keeps the digest working even when the server process is not running between fires.

### PLAT-1027 Web-push delivery

- **What it does:** apps/server/src/push.ts sends reminder payloads to every stored browser subscription through the web-push library.
- **Repo placement:** `apps/server/src/push.ts`.
- **Rules:**
  - Configuration is env-based: `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (generated once with the web-push CLI), plus an optional `VAPID_SUBJECT` contact defaulting to the project address.
  - The public key is also what the web app's Settings panel reads from /api/push to subscribe browsers, so one pair serves both ends.
  - Delivery is best-effort: failures are logged, never thrown; a push failure never fails the job that triggered it.
  - Stale subscriptions (410 Gone) are removed from storage on delivery, so the subscription set self-cleans.
  - Subscriptions list through the db repo (`listPushSubscriptions`) and delete through it (`deletePushSubscription`); no inline storage access.
- **Acceptance:**
  - [ ] A 410 response removes that subscription and delivers to the rest.
  - [ ] A network failure logs and the caller continues.
  - [ ] The Settings panel's subscription key equals the configured public key.
- **Baseline:** [x] Implemented: `apps/server/src/push.ts` shipped.
- **Dependencies:** DISC-380 (push subscriptions are device-local, DISC-450), PLAT-1026.
- **Notes:** Self-cleaning on 410 is the only list maintenance; there is no separate reaper to keep in sync.

### PLAT-1028 Outbound webhook delivery policy

- **What it does:** apps/server/src/webhooks.ts subscribes configured URLs to events on the core event bus and POSTs each event's JSON as it fires.
- **Repo placement:** `apps/server/src/webhooks.ts`.
- **Rules:**
  - `LEARNING_HUB_WEBHOOKS="eventName=url,eventName2=url2"` maps each named event on core's `eventBus` singleton to its URL.
  - Delivery is best-effort with a 3-second AbortSignal timeout; failures log to console and are never fatal, because the learning engine never waits on a webhook.
  - Redirects are not followed: a 3xx is logged as non-delivery (status and Location host only), so operators configure the final URL; the Location host is logged, never the full URL, to avoid leaking redirected credentials into logs.
  - The env spec parses through zod; a malformed entry is reported, not silently dropped.
  - Webhook delivery never feeds back into the event bus: a failed POST emits no events.
- **Acceptance:**
  - [ ] A slow endpoint times out at 3 seconds without delaying the next event.
  - [ ] A 302 response logs non-delivery with the Location host and follows nothing.
  - [ ] A crashed webhook endpoint never affects review processing.
- **Baseline:** [x] Implemented: `apps/server/src/webhooks.ts` shipped.
- **Dependencies:** DISC-469, PLAT-1026.
- **Notes:** No-redirect-follow plus host-only logging is the SSRF-and-secrets posture for outbound calls.

### PLAT-1029 Webhook event catalog validation

- **What it does:** apps/server/src/webhooks.ts validates configured event names against core's `HubEventMap` catalog before subscribing them.
- **Repo placement:** `apps/server/src/webhooks.ts` (catalog validation).
- **Rules:**
  - Event names validate against the `HubEventMap` catalog, the platform's extension contract; an unknown name is warned about and skipped, since it could never fire.
  - Validation happens at subscription time (startup), so a typo'd event name surfaces immediately, not when the event should have fired.
  - The catalog is core's, so a new event added in core becomes configurable here with no server change.
  - Skipping an unknown name does not prevent other valid entries from subscribing.
- **Acceptance:**
  - [ ] A config with one typo'd name and one valid name subscribes the valid one and warns about the other.
  - [ ] A name not in `HubEventMap` never creates a subscription.
  - [ ] A newly added core event is configurable with no change to this module.
- **Baseline:** [x] Implemented: `apps/server/src/webhooks.ts` shipped.
- **Dependencies:** DISC-469, PLAT-1028.
- **Notes:** Fail-fast on names is the debugging kindness: silent no-subscription would read as "the event never fires".
