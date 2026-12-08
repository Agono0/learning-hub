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
  MINT_LINK_SECRET_ENV,
  focusSourceDigest,
  mintLinkSecretSet,
  mintLinkValid,
  reviewSourceDigest,
} from '@learning-hub/core/world'
import { verifyLedgerChain, type LedgerEntryPayload } from '@learning-hub/core/world/ledger'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { revlog } from '@learning-hub/db/schema/01-content'
import { db } from '@/lib/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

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
  const secret = process.env[MINT_LINK_SECRET_ENV]
  const chain = verifyLedgerChain(transactions, {
    verifyLink: (entry: LedgerEntryPayload & { signature: string }, previousLink: string) => {
      if (!mintLinkSecretSet(secret)) return null
      const reference = entry.referenceId ?? ''
      const fields = (workspaceId: string, source: string) => ({
        workspaceId,
        referenceId: reference,
        // The actor is the one the ledger row itself names, so editing the row's user breaks its link.
        actorId: entry.userId,
        quantity: entry.amount,
        previousLink,
        source,
      })
      if (reference.startsWith('focus_')) {
        const id = Number(reference.slice('focus_'.length))
        if (!Number.isInteger(id)) return null
        const session = db.select().from(focusSessions).where(eq(focusSessions.id, id)).get()
        if (!session) return null
        return mintLinkValid(
          secret!,
          fields(session.workspaceId ?? '', focusSourceDigest(session)),
          entry.signature,
        )
      }
      if (reference.startsWith('review_')) {
        const id = Number(reference.slice('review_'.length))
        if (!Number.isInteger(id)) return null
        const row = db.select().from(revlog).where(eq(revlog.id, id)).get()
        if (!row) return null
        return mintLinkValid(
          secret!,
          fields(row.workspaceId ?? '', reviewSourceDigest(row)),
          entry.signature,
        )
      }
      // A reference this build cannot resolve is not judged rather than assumed good.
      return null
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
