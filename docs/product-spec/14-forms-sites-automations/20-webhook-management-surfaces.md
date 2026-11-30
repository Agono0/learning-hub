# 14.20 Webhook management surfaces

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the screens an operator uses to run webhooks day to day: the subscription list with its health, the delivery log with its filters, and the rotate-and-disable actions with their confirmations. Delivery semantics, retries and the payload contract are `08-webhooks.md` (WHK-001 to WHK-007); the signed-request verification is `13-request-signing.md`; this file states only what the operator sees and does.

Read in the tree before writing:

- `apps/worker/src/signed-request.ts` verifies signed requests with a key, timestamp, signature and host check; the rotation flow here rotates the key the signer and verifier share.
- `08-webhooks.md` WHK entries own the retry schedule, the dead-letter state and the payload shape; nothing here restates them. This file owns the list, the log and the actions.
- No webhook table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.

### WMG-001 The subscription list shows health at a glance, not just URLs

- **Parent / sub-features:** root of 14.20. Children WMG-002 (the delivery log), WMG-003 (rotate and disable).
- **What it does:** The webhook list shows each subscription with its URL, its events, and a plain health state derived from recent deliveries, so a broken endpoint is visible without opening anything.
- **Rules and edge cases:**
  - 1. Each row shows the URL, the subscribed events, and one of three stated states: healthy, failing, or dead-lettered, derived from the retry and dead-letter state WHK defines.
  - 2. The row shows the last delivery time and the last failure reason in one line, so the operator sees what the endpoint said without opening the log.
  - 3. The list is ordered with failing and dead-lettered subscriptions first, because a healthy list hides the one that needs attention.
  - 4. A subscription whose URL was edited shows when the edit happened and who made it, per the audit rule.
  - 5. The list never shows the signing secret; the secret is shown once at creation and rotate, and the list shows only that a secret exists.
  - 6. A test creates subscriptions in each state and asserts the list shows the right state, reason and order.
  - 7. A test asserts the secret appears nowhere in the list's rendered HTML.
- **Data:** the webhook subscription and delivery rows (`new`).
- **API and events:** `GET /api/webhooks` (`new`). No new events.
- **UI:** the webhook list.
- **Repo placement:** core `packages/core/src/webhooks/manage.ts` (`new`), web route (`new`), tests (`new`).
- **Dependencies:** WHK-001, WHK-003, WHK-005.
- **Acceptance:**
  - [ ] Each row shows URL, events and one of three stated states.
  - [ ] Last delivery time and failure reason are on the row.
  - [ ] Failing and dead-lettered subscriptions sort first.
  - [ ] The secret never renders in the list.
- **Test plan:** a per-state list test; an ordering test; a secret-leak render test.
- **Sources:** our design.
- **Baseline:** `[ ]` no webhook row exists.
- **Arabic and RTL:** The list is translated; URLs stay left-to-right.

### WMG-002 The delivery log is filterable by subscription, event and outcome

- **Parent / sub-features:** WMG-001. Children WMG-002.1 (the log), WMG-002.2 (a single delivery).
- **What it does:** Each subscription keeps a delivery log the operator can filter by event type, outcome and time, and each delivery opens to show the request, the response and the retry trail.
- **Rules and edge cases:**
  - 1. The log lists each delivery with its event, its outcome, its response status and its time, filterable by event type, outcome and a time range.
  - 2. A delivery opens to show the payload sent, the response status and body the endpoint returned, and the full retry trail with each attempt's time and result, per WHK's retry semantics.
  - 3. Payload bodies in the log are stored for a stated number of days and then trimmed to metadata, and the trim rule is stated on the screen, so the log does not grow without bound.
  - 4. The log shows redacted values for any field the payload contract marks sensitive, and the redaction is the same one the payload uses at send time, so the log cannot leak what the wire did not.
  - 5. The operator can replay a delivery from the log; a replay sends the stored payload again with a new delivery id and a marker naming the original, so a replay is never mistaken for a fresh event.
  - 6. A test filters the log by event, outcome and time and asserts only matching rows appear.
  - 7. A test opens a delivery and asserts the payload, response and retry trail render.
  - 8. A test replays a delivery and asserts the new delivery carries the original's marker.
  - 9. A test asserts a sensitive field is redacted in the log exactly as on the wire.
- **Data:** the delivery row with its trim policy (`new`).
- **API and events:** `GET /api/webhooks/:id/deliveries`, `POST /api/webhooks/:id/deliveries/:id/replay` (`new`). Events `webhook.delivery.replayed`.
- **UI:** the delivery log and the delivery detail.
- **Repo placement:** core `packages/core/src/webhooks/log.ts` (`new`), tests (`new`).
- **Dependencies:** WMG-001, WHK-002, WHK-004, WHK-006.
- **Acceptance:**
  - [ ] The log filters by event, outcome and time.
  - [ ] A delivery shows payload, response and the full retry trail.
  - [ ] Bodies trim on a stated rule that is shown.
  - [ ] Sensitive fields are redacted as on the wire.
  - [ ] A replay is marked with its original.
- **Test plan:** a filter test; a detail test; a trim test; a redaction test; a replay test.
- **Sources:** our design.
- **Baseline:** `[ ]` no delivery row exists.
- **Arabic and RTL:** The log is translated; payloads keep their own encoding and direction.

### WMG-003 Rotating the secret and disabling a subscription are typed, audited actions

- **Parent / sub-features:** WMG-001. Children WMG-003.1 (rotate), WMG-003.2 (disable).
- **What it does:** Rotating a subscription's signing secret and disabling the subscription are deliberate actions with a stated grace window or an immediate stop, and both write an audit row.
- **Rules and edge cases:**
  - 1. Rotating issues a new secret shown once, and the old secret keeps verifying for a stated grace window so a receiver can be updated without downtime; the screen states the window's length before the rotate is confirmed.
  - 2. During the grace window the subscription row shows that two secrets are live and when the old one stops, so the overlap is never a surprise.
  - 3. After the window the old secret stops verifying, and a request signed with it is refused the same way any bad signature is, per the fail-closed rule in `signed-request.ts`.
  - 4. Disabling stops deliveries immediately, keeps the subscription and its log, and is reversible; the confirm screen says deliveries stop at once and that nothing is deleted.
  - 5. Both actions require the same typed confirmation a destructive action does, and both write an audit row with the actor and the time.
  - 6. A test rotates and asserts both secrets verify during the window and only the new one after.
  - 7. A test disables and asserts deliveries stop, the log is kept, and re-enabling resumes.
  - 8. A test asserts the audit rows exist for both actions.
- **Data:** the secret rows with their windows (`new`).
- **API and events:** `POST /api/webhooks/:id/rotate`, `POST /api/webhooks/:id/disable`, `POST /api/webhooks/:id/enable` (`new`). Events `webhook.secret.rotated`, `webhook.disabled`, `webhook.enabled`.
- **UI:** the rotate and disable screens.
- **Repo placement:** core `packages/core/src/webhooks/manage.ts` (`new`), tests (`new`).
- **Dependencies:** WMG-001, WHK-001, WHK-007.
- **Acceptance:**
  - [ ] Rotation shows the new secret once and keeps the old for a stated window.
  - [ ] The overlap is visible on the row.
  - [ ] The old secret fails closed after the window.
  - [ ] Disable is immediate, keeps the log and is reversible.
  - [ ] Both actions are typed and audited.
- **Test plan:** a window test; an after-window refusal test; a disable-resume test; an audit test.
- **Sources:** `apps/worker/src/signed-request.ts` read for the fail-closed verification rule.
- **Baseline:** `[ ]` no secret or disable state exists.
- **Arabic and RTL:** The screens are translated; secrets are Latin-only and never mirrored.
