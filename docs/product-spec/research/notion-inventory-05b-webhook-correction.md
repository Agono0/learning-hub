# Chunk 5 correction: Notion webhook delivery guarantee

Replaces one entry only: the claim "at-most-once with up to 8 retries ending about 24h after the trigger".

## Product-documented [V]

Source: https://developers.notion.com/reference/webhooks-events-delivery (section "Delivery retries").
Fetched 2026-11-28 22:47:02Z to 22:47:03Z UTC. Same text in the `.md` variant of that page, fetched 22:47:13Z to 22:47:14Z UTC.

- "We aim for at-most-once event delivery."
- "If your webhook endpoint fails to acknowledge receipt of an event, we will retry delivery up to 8 times using an exponential backoff schedule."
- "The final retry attempt occurs approximately 24 hours after the initial event trigger."
- Event property `attempt_number`: "Attempt number (1-8) of the current event delivery".

Same page, relevant neighbors [V]:

- Latency: "Events should be delivered within 5 minutes of their occurrences. Most should be delivered within a minute."
- Ordering: "Events may arrive in a different order than they occurred."
- Aggregation can drop events: "you may only receive the final event, or none at all if the page ends up back where it started."

## Retry schedule and duplicates [V]

- No retry interval table is published. The page says only "an exponential backoff schedule"; no intervals, jitter, or per-attempt timing appear anywhere on it. (Negative result from a full-page search for "backoff" and "retry".)
- The page never uses the words "duplicate" or "idempotent".
- Notion's developer docs elsewhere do: "Implement retry logic: Notion retries failed deliveries; idempotency is your responsibility", at https://developers.notion.com/skill.md, fetched 2026-11-28 22:47:09Z to 22:47:10Z UTC.

## Correction [I]

- "At-most-once" is a stated aim, not a guarantee. The retry is conditional on the endpoint failing to acknowledge, so an event that was delivered but whose ack was lost can be sent again. At the endpoint that is a duplicate.
- The peer's "self-contradictory" flag is fair against the compressed summary, not against the docs: both sentences sit together on one page, and Notion's separate "idempotency is your responsibility" line confirms duplicates are possible.
- Replacement sentence: "Notion aims for at-most-once delivery; when an endpoint does not acknowledge an event it retries with exponential backoff, up to 8 attempts, the last about 24h after the event triggered. No retry intervals are published and Notion puts idempotency on the developer, so treat deliveries as possibly duplicated and out of order."

## Unresolved, do not state as fact

- Whether "up to 8 times" means 8 total attempts or the initial attempt plus 8 retries. `attempt_number` is documented as 1-8, which reads as 8 total [I].
- What HTTP status counts as acknowledgment. The delivery page does not define it; skill.md says "respond with HTTP 200". Statuses other than 200 are [U].
- Whether a retried event reuses the same event `id` [U].
- Whether a paused subscription queues or drops events. The webhooks page only says events "won't be delivered" while paused, pending verification, or deleted [V]; queueing behavior is [U].
