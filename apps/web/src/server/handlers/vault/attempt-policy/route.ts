/**
 * Wrong passphrase attempt policy (spec 27.106, ENC-1044 and ENC-1045).
 *
 * GET /api/vault/attempt-policy — the wait after each wrong try, computed by the same function the
 * unlock path will call, the free-try count and the cap, and the two sentences that admit what the
 * device counter cannot stop.
 */
import {
  COPY_LIMIT_KEY,
  FREE_TRIES,
  MAX_WAIT_MS,
  ROOTED_LIMIT_KEY,
  waitForFailures,
} from '@learning-hub/core/vault/attempts'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () => {
  const schedule = Array.from({ length: 12 }, (_, index) => ({
    attempt: index + 1,
    waitMs: waitForFailures(index + 1),
  }))
  return Response.json({
    freeTries: FREE_TRIES,
    maxWaitMs: MAX_WAIT_MS,
    schedule,
    limits: { copyKey: COPY_LIMIT_KEY, rootedKey: ROOTED_LIMIT_KEY },
  })
})
