/**
 * /api/world/market/refund — undo a marketplace purchase (spec 30/ECO-509).
 * The ledger is append-only: the refund posts an opposite entry keyed by the
 * caller's idempotency key, and repeating that key reports "already applied"
 * without minting a second time.
 */
import { z } from 'zod'
import {
  getCoinBalance,
  InsufficientCoinsError,
  ItemAlreadyRefundedError,
  ItemNotPurchasedError,
  refundMarketPurchase,
} from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const refundSchema = z.object({
  itemId: z.string().min(1),
  idempotencyKey: z.string().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, refundSchema)
  try {
    const result = refundMarketPurchase(body.itemId, {
      idempotencyKey: body.idempotencyKey,
      userId,
    })
    return Response.json({
      ok: true,
      applied: result.applied,
      alreadyApplied: result.alreadyApplied,
      amount: result.amount,
      balance: getCoinBalance(userId),
      avatar: result.avatar,
      transaction: result.transaction,
    })
  } catch (err) {
    if (err instanceof ItemNotPurchasedError) {
      return Response.json(
        {
          ok: false,
          error: 'That item has no purchase to refund.',
          balance: getCoinBalance(userId),
        },
        { status: 404 },
      )
    }
    if (err instanceof ItemAlreadyRefundedError) {
      return Response.json(
        { ok: false, error: 'That item was already refunded.', balance: getCoinBalance(userId) },
        { status: 409 },
      )
    }
    if (err instanceof InsufficientCoinsError) throw err
    throw err
  }
})
