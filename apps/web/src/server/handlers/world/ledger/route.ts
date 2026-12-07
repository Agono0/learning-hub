/**
 * /api/world/ledger — the learner's signed coin history.
 *
 * Two read modes:
 * - no query params: the full export — every row, oldest first (the order the
 *   chain signs in), with a chain-verification result (ECO-309).
 * - `limit` / `offset`: one page of the transaction list, newest first, with
 *   `hasMore` for a load-more pager (ECO-309 paging; the coins page).
 */
import { z } from 'zod'
import { getCoinTransactions } from '@learning-hub/db/repos/world'
import { verifyLedgerChain } from '@learning-hub/core/world/ledger'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

// getCoinTransactions caps its limit at the repository's MAX_ROW_LIMIT (10 000).
const EXPORT_LIMIT = 10_000
const MAX_PAGE_SIZE = 100

const ledgerQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  offset: z.coerce.number().int().min(0).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const userId = worldUserId(principal)
  const { limit, offset } = readQuery(req, ledgerQuerySchema)

  if (limit !== undefined || offset !== undefined) {
    const pageSize = limit ?? 20
    const pageOffset = offset ?? 0
    // One extra row decides whether a further page exists (no COUNT needed).
    const rows = getCoinTransactions(userId, pageSize + 1, pageOffset)
    const hasMore = rows.length > pageSize
    return Response.json({
      ok: true,
      count: Math.min(rows.length, pageSize),
      offset: pageOffset,
      hasMore,
      transactions: rows.slice(0, pageSize),
    })
  }

  // The repository returns newest first; the export and the chain check want
  // chronological order, since each row signs the previous row.
  const transactions = getCoinTransactions(userId, EXPORT_LIMIT).reverse()
  const chain = verifyLedgerChain(transactions)
  return Response.json({
    ok: true,
    count: transactions.length,
    chainValid: chain.valid,
    ...(chain.valid ? {} : { chainBrokenAt: chain.brokenAtId, chainError: chain.reason }),
    transactions,
  })
})
