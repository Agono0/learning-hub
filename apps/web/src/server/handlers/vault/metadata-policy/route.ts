/**
 * Metadata policy (spec 27.17, ENC-160 to ENC-163).
 *
 * GET /api/vault/metadata-policy — the two inference lists the security note states, the size
 * buckets and the 1 MiB split, the batching interval with its idle flush and jitter, and the two
 * sentences about what the timing still shows and why there is no cover traffic. It reads the core
 * modules, so the note cannot drift from the rules.
 *
 * GUARDED (api/vault/metadata-policy): requirePrincipal runs before the handler answers, which refuses a caller
 * with no principal (401) and a non-owner (403 actor_not_owner). The body is a static policy constant with no user
 * data, and the only consumer is the authenticated note on /settings/vault-metadata.
 */
import { metadataPolicy } from '@learning-hub/core/vault/metadata'
import { MAX_ITEM_BYTES, bucketSizes } from '@learning-hub/core/vault/padding'
import {
  BATCH_INTERVAL_MS,
  IDLE_FLUSH_MS,
  MAX_JITTER_MS,
  NO_COVER_TRAFFIC_KEY,
  REMAINING_INFERENCE_KEY,
} from '@learning-hub/core/vault/sync'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'vault.read' })
  return Response.json({
    ...metadataPolicy(),
    buckets: bucketSizes(),
    maxItemBytes: MAX_ITEM_BYTES,
    timing: {
      batchIntervalMs: BATCH_INTERVAL_MS,
      idleFlushMs: IDLE_FLUSH_MS,
      maxJitterMs: MAX_JITTER_MS,
      remainingKey: REMAINING_INFERENCE_KEY,
      noCoverKey: NO_COVER_TRAFFIC_KEY,
    },
  })
})
