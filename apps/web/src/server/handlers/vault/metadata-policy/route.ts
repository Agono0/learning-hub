/**
 * Metadata policy (spec 27.17, ENC-160 to ENC-163).
 *
 * GET /api/vault/metadata-policy — the two inference lists the security note states, the size
 * buckets and the 1 MiB split, the batching interval with its idle flush and jitter, and the two
 * sentences about what the timing still shows and why there is no cover traffic. It reads the core
 * modules, so the note cannot drift from the rules.
 *
 * NOT public: this handler calls `requirePrincipal(req, { capability: 'vault.read' })`, so it answers 401
 * without a principal and 403 without the capability. An earlier docblock here said it was
 * declared PUBLIC_BY_DESIGN in the core `PUBLIC_ROUTES` table; it is not in that table, and the
 * handler never was public. The text is a static policy constant with no user data, which is what
 * made the claim look plausible - the route is still gated.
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

export const access = { public: false, scope: 'actor', capability: 'vault.read' } as const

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
