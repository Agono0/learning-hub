/**
 * /api/world/verify/focus — Anti-cheat validation and study coin minting for completed focus blocks.
 */
import { z } from 'zod'
import { verifyFocusSessionForCoins } from '@learning-hub/core/world'
import { getCoinBalance, recordCoinTransactionOnce } from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

const verifyFocusSchema = z.object({
  // The session id is the ledger reference (spec 30/ECO-407): replaying the same
  // session reports already credited instead of minting again.
  sessionId: z.string().min(1).max(200),
  plannedMinutes: z.number().int().min(1).max(600),
  actualSeconds: z.number().int().positive(),
  heartbeatsCount: z.number().int().nonnegative(),
  completedWithoutExit: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, verifyFocusSchema)

  const check = verifyFocusSessionForCoins({
    plannedMinutes: body.plannedMinutes,
    actualSeconds: body.actualSeconds,
    heartbeatsCount: body.heartbeatsCount,
    completedWithoutExit: body.completedWithoutExit,
  })

  let newBalance = getCoinBalance(userId)
  let credited = 0
  let alreadyCredited = false

  if (check.valid && check.coinsAwarded > 0) {
    const once = recordCoinTransactionOnce({
      userId,
      amount: check.coinsAwarded,
      reason: 'verified_focus_block',
      referenceId: `focus_${body.sessionId}`,
    })
    newBalance = once.balance
    alreadyCredited = once.alreadyApplied
    credited = once.applied ? check.coinsAwarded : 0
  }

  return Response.json({
    ok: true,
    valid: check.valid,
    coinsAwarded: credited,
    alreadyCredited,
    balance: newBalance,
    reason: check.reason,
  })
})
