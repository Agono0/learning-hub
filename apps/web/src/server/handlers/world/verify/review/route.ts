/**
 * /api/world/verify/review — Anti-cheat validation and study coin minting for card reviews.
 */
import { z } from 'zod'
import { verifyReviewForCoins } from '@learning-hub/core/world'
import {
  getCoinBalance,
  getRecentCoinEarnings5m,
  recordCoinTransaction,
  resolvePayableReview,
} from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const verifyReviewSchema = z.object({
  cardId: z.number().int().positive(),
  elapsedMs: z.number().int().nonnegative(),
  rating: z.number().int().min(1).max(4),
  /** the committed review row this coin pays for (spec 07/MKT-39201) */
  revlogId: z.number().int().positive().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, verifyReviewSchema)

  const review = resolvePayableReview(body.revlogId, body.cardId, principal.actorId)
  if (!review.ok) {
    return Response.json({
      ok: true,
      valid: false,
      coinsAwarded: 0,
      balance: getCoinBalance(principal.actorId),
      reason: review.reason,
    })
  }

  const recent5m = getRecentCoinEarnings5m(principal.actorId)
  // Rating and time come from the stored review row, not from the caller.
  const check = verifyReviewForCoins({
    cardId: body.cardId,
    elapsedMs: review.timeMs,
    rating: review.rating,
    recentReviewCoins5m: recent5m,
  })

  let newBalance = getCoinBalance(principal.actorId)

  if (check.valid && check.coinsAwarded > 0) {
    const tx = recordCoinTransaction({
      userId: principal.actorId,
      amount: check.coinsAwarded,
      reason: 'verified_review',
      referenceId: review.referenceId,
    })
    newBalance = tx.balanceAfter
  }

  return Response.json({
    ok: true,
    valid: check.valid,
    coinsAwarded: check.coinsAwarded,
    balance: newBalance,
    reason: check.reason,
  })
})
