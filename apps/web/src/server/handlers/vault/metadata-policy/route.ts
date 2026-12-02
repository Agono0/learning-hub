/**
 * Metadata policy (spec 27.17, ENC-160 to ENC-163).
 *
 * GET /api/vault/metadata-policy — the two inference lists the security note states, and the batching
 * interval with its idle flush and jitter, plus the two sentences about what the timing still shows
 * and why there is no cover traffic. It reads the core modules, so the note cannot drift from the
 * rules. It reports no size buckets: sealed items stay on the device and are never uploaded, so no
 * server observes a ciphertext length (ENC-161).
 */
import { metadataPolicy } from '@learning-hub/core/vault/metadata'
import {
  BATCH_INTERVAL_MS,
  IDLE_FLUSH_MS,
  MAX_JITTER_MS,
  NO_COVER_TRAFFIC_KEY,
  REMAINING_INFERENCE_KEY,
} from '@learning-hub/core/vault/sync'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () =>
  Response.json({
    ...metadataPolicy(),
    timing: {
      batchIntervalMs: BATCH_INTERVAL_MS,
      idleFlushMs: IDLE_FLUSH_MS,
      maxJitterMs: MAX_JITTER_MS,
      remainingKey: REMAINING_INFERENCE_KEY,
      noCoverKey: NO_COVER_TRAFFIC_KEY,
    },
  }),
)
