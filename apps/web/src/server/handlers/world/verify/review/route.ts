/**
 * /api/world/verify/review — the review mint.
 *
 * The quantity comes from the `revlog` row this install wrote when the review was executed: the route
 * reads `rating` and `time_ms` from that row, refuses a review for another card, an undone review, one
 * outside the claim window and one that already paid. The request used to carry `elapsedMs` and `rating`
 * as well; neither was ever read, and a field that does nothing invites the next reader to conclude the
 * client is trusted, so both are gone. A caller that still sends them is unaffected: unknown keys are
 * stripped.
 *
 * What was wrong here was the guard's shape rather than its inputs. "Has this review paid?" and "write
 * the entry" were two statements, so two concurrent requests for the same review could both pass the
 * first and both mint. The mint is now one `recordCoinTransactionOnce`, which checks and inserts inside a
 * single transaction - the same shape the focus mint uses.
 *
 * The ledger row's link is the mint link (`@learning-hub/core/world/mint-link`): an HMAC over the
 * workspace, the review reference, the economy actor, the server-derived quantity and the previous link,
 * keyed by `FOCUS_LEDGER_SECRET`. Unset means refuse, and a refusal is recorded rather than credited.
 */
import { z } from 'zod'
import {
  MINT_LINK_SECRET_ENV,
  mintLink,
  mintLinkSecretSet,
  reviewSourceDigest,
  verifyReviewForCoins,
} from '@learning-hub/core/world'
import {
  getCoinBalance,
  getLatestLedgerLink,
  getRecentCoinEarnings5m,
  ledgerWriteId,
  recordCoinTransactionOnce,
  recordFocusMintRefusal,
  resolvePayableReview,
} from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const verifyReviewSchema = z.object({
  cardId: z.number().int().positive(),
  /** the committed review row this coin pays for (spec 07/MKT-39201) */
  revlogId: z.number().int().positive().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, verifyReviewSchema)

  // The review is the caller's: its workspace comes from the card's deck, and the install's own
  // (null) pool is admitted rather than treated as another tenant (#2421).
  const review = resolvePayableReview(body.revlogId, body.cardId, userId, Date.now(), {
    workspaceId: principal.workspaceId,
  })
  if (!review.ok) {
    return Response.json({
      ok: true,
      valid: false,
      coinsAwarded: 0,
      balance: getCoinBalance(userId),
      reason: review.reason,
    })
  }

  const refuse = (reason: string, status: number) =>
    Response.json(
      { ok: false, valid: false, coinsAwarded: 0, balance: getCoinBalance(userId), reason },
      { status },
    )

  const secret = process.env[MINT_LINK_SECRET_ENV]
  if (!mintLinkSecretSet(secret)) {
    recordFocusMintRefusal({
      actorId: principal.actorId,
      sessionId: review.referenceId,
      reason: 'The mint cannot be verified: no signing key is configured',
    })
    return refuse('The mint cannot be verified: no signing key is configured', 503)
  }

  const recent5m = getRecentCoinEarnings5m(userId)
  // Rating and time come from the stored review row, not from the caller.
  const check = verifyReviewForCoins({
    cardId: body.cardId,
    elapsedMs: review.timeMs,
    rating: review.rating,
    recentReviewCoins5m: recent5m,
  })

  if (!check.valid || check.coinsAwarded <= 0) {
    return Response.json({
      ok: true,
      valid: check.valid,
      coinsAwarded: 0,
      balance: getCoinBalance(userId),
      reason: check.reason,
    })
  }

  const once = recordCoinTransactionOnce({
    userId,
    amount: check.coinsAwarded,
    reason: 'verified_review',
    referenceId: review.referenceId,
    link: mintLink(secret!, {
      workspaceId: review.workspaceId,
      referenceId: review.referenceId,
      actorId: ledgerWriteId(userId),
      quantity: check.coinsAwarded,
      previousLink: getLatestLedgerLink(userId),
      source: reviewSourceDigest(review),
    }),
  })

  return Response.json({
    ok: true,
    valid: true,
    coinsAwarded: once.applied ? check.coinsAwarded : 0,
    alreadyCredited: once.alreadyApplied,
    balance: once.balance,
    reason: once.alreadyApplied ? 'That review already paid' : check.reason,
  })
})
