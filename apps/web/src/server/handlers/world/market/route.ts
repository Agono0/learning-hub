/**
 * /api/world/market — Browse marketplace items and purchase using verified study coins.
 *
 * A refused purchase is a client outcome, not a server fault: an unknown item is
 * a 404 and an item that cannot be bought or is already owned is a 409. The
 * repository raises typed failures (`MarketItemNotFoundError`,
 * `ItemNotPurchasableError`, `ItemAlreadyUnlockedError`) so this handler never
 * has to read a message, the same way the refund route reports its two refusals.
 */
import { z } from 'zod'
import {
  getCoinBalance,
  getMarketCatalog,
  InsufficientCoinsError,
  ItemAlreadyUnlockedError,
  ItemNotPurchasableError,
  MarketItemNotFoundError,
  purchaseMarketItem,
} from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const purchaseSchema = z.object({
  itemId: z.string().min(1),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const catalog = getMarketCatalog()
  const balance = getCoinBalance(worldUserId(principal))
  return Response.json({
    ok: true,
    catalog,
    balance,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, purchaseSchema)
  let result: ReturnType<typeof purchaseMarketItem>
  try {
    result = purchaseMarketItem(body.itemId, userId)
  } catch (err) {
    if (err instanceof MarketItemNotFoundError) {
      return Response.json(
        { ok: false, error: 'No market item with that id.', code: 'not_found', itemId: err.itemId },
        { status: 404 },
      )
    }
    if (err instanceof ItemNotPurchasableError) {
      return Response.json(
        {
          ok: false,
          error: 'That item cannot be purchased.',
          code: 'not_purchasable',
          itemId: err.itemId,
          reason: err.reason,
        },
        { status: 409 },
      )
    }
    if (err instanceof ItemAlreadyUnlockedError) {
      return Response.json(
        {
          ok: false,
          error: 'You already own that item.',
          code: 'already_owned',
          itemId: err.itemId,
          balance: getCoinBalance(userId),
        },
        { status: 409 },
      )
    }
    // The shortfall comes from the data, so the screen never parses a message (spec 07/MKT-38702).
    if (err instanceof InsufficientCoinsError) {
      return Response.json(
        {
          ok: false,
          error: `You need ${err.shortfall} more Study Coins (you have ${err.balance}).`,
          balance: err.balance,
          required: err.required,
          shortfall: err.shortfall,
        },
        { status: 400 },
      )
    }
    throw err
  }
  const newBalance = getCoinBalance(userId)

  return Response.json({
    ok: true,
    avatar: result.avatar,
    transaction: result.transaction,
    balance: newBalance,
  })
})
