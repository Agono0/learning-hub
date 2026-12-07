/**
 * /api/world/ledger — the learner's signed coin history.
 *
 * Two read modes:
 * - no query params: the full export — every row, oldest first (the order the
 *   chain signs in), with a chain-verification result (ECO-309).
 * - `limit` / `offset`: one page of the transaction list, newest first, with
 *   `hasMore` for a load-more pager (ECO-309 paging; the coins page).
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getCoinTransactions } from '@learning-hub/db/repos/world'
import {
  FOCUS_LEDGER_SECRET_ENV,
  focusLedgerSecretSet,
  focusMintLinkValid,
} from '@learning-hub/core/world'
import { verifyLedgerChain, type LedgerEntryPayload } from '@learning-hub/core/world/ledger'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { db } from '@/lib/db'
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
  // A row minted from a focus session carries an HMAC link rather than the older bare hash, so the
  // chain check re-derives it from the session record the server still holds. Without the key, or
  // without the session, the row cannot be judged and the export says so instead of calling it valid.
  // Rows written before links existed carry no `v2:` prefix and verify exactly as they always did.
  const secret = process.env[FOCUS_LEDGER_SECRET_ENV]
  const chain = verifyLedgerChain(transactions, {
    verifyLink: (entry: LedgerEntryPayload & { signature: string }, previousLink: string) => {
      if (!focusLedgerSecretSet(secret)) return null
      const reference = entry.referenceId ?? ''
      if (!reference.startsWith('focus_')) return null
      const sessionId = reference.slice('focus_'.length)
      const id = Number(sessionId)
      if (!Number.isInteger(id)) return null
      const session = db.select().from(focusSessions).where(eq(focusSessions.id, id)).get()
      if (!session || session.actorId === null) return null
      return focusMintLinkValid(
        secret!,
        {
          workspaceId: session.workspaceId ?? '',
          sessionId,
          actorId: session.actorId,
          quantity: entry.amount,
          previousLink,
        },
        entry.signature,
      )
    },
  })
  return Response.json({
    ok: true,
    count: transactions.length,
    chainValid: chain.valid,
    ...(chain.valid ? {} : { chainBrokenAt: chain.brokenAtId, chainError: chain.reason }),
    transactions,
  })
})
