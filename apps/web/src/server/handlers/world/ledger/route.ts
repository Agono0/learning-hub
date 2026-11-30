/**
 * /api/world/ledger — the learner's full signed coin history, oldest first,
 * with a chain-verification result, so the history can be checked and kept
 * outside the app. ECO-309: the ledger previously had no export path.
 */
import { getCoinTransactions } from '@learning-hub/db'
import { verifyLedgerChain } from '@learning-hub/core'
import { withRoute } from '@/lib/api'

// getCoinTransactions caps its limit at the repository's MAX_ROW_LIMIT (10 000).
const EXPORT_LIMIT = 10_000

export const GET = withRoute(async () => {
  // The repository returns newest first; the export and the chain check want
  // chronological order, since each row signs the previous row.
  const transactions = getCoinTransactions('default', EXPORT_LIMIT).reverse()
  const chain = verifyLedgerChain(transactions)
  return Response.json({
    ok: true,
    count: transactions.length,
    chainValid: chain.valid,
    ...(chain.valid ? {} : { chainBrokenAt: chain.brokenAtId, chainError: chain.reason }),
    transactions,
  })
})
