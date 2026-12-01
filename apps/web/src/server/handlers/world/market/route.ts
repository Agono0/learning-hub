/**
 * /api/world/market — Browse marketplace items and purchase using verified study coins.
 */
import { z } from 'zod'
import {
  getCoinBalance,
  getMarketCatalog,
  InsufficientCoinsError,
  purchaseMarketItem,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const purchaseSchema = z.object({
  itemId: z.string().min(1),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const catalog = getMarketCatalog()
  const balance = getCoinBalance('default')
  return Response.json({
    ok: true,
    catalog,
    balance,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, purchaseSchema)
  let result: ReturnType<typeof purchaseMarketItem>
  try {
    result = purchaseMarketItem(body.itemId, 'default')
  } catch (err) {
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
  const newBalance = getCoinBalance('default')

  return Response.json({
    ok: true,
    avatar: result.avatar,
    transaction: result.transaction,
    balance: newBalance,
  })
})
