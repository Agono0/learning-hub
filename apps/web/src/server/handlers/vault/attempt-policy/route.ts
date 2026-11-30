/**
 * Wrong passphrase attempt policy (spec 27.106, ENC-1044 and ENC-1045).
 *
 * GET /api/vault/attempt-policy — the wait after each wrong try, computed by the same function the
 * unlock path will call, the free-try count and the cap, and the two sentences that admit what the
 * device counter cannot stop.
 */
import {
  FREE_TRIES,
  MAX_WAIT_MS,
  waitAfterWrong,
} from '@learning-hub/core/private-vault/unlock-attempts'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () => {
  const schedule = Array.from({ length: 12 }, (_, index) => ({
    attempt: index + 1,
    waitMs: waitAfterWrong(index + 1),
  }))
  return Response.json({
    freeTries: FREE_TRIES,
    maxWaitMs: MAX_WAIT_MS,
    schedule,
    limits: { copyKey: 'attempts.limit.copy', rootedKey: 'attempts.limit.rooted' },
  })
})
