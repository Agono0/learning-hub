/**
 * GET /api/quotes/milestone?kind=level-up|streak|achievement|comeback (QTS-503).
 *
 * The quote for a moment worth marking. The core `milestoneQuote` prefers quotes tagged for the
 * moment and falls back to the whole visible library; the pick is deterministic per kind, so a
 * re-render shows the same quote. Hidden quotes never join the pool. An empty library answers
 * `{ quote: null }` instead of an error, so a celebration screen can simply show no quote.
 * Owner session required.
 */
import { z } from 'zod'
import { milestoneQuote } from '@learning-hub/core/quotes'
import { listQuotes } from '@learning-hub/db/repos/quotes'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const MILESTONE_KINDS = ['level-up', 'streak', 'achievement', 'comeback'] as const

const querySchema = z.object({ kind: z.enum(MILESTONE_KINDS) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { kind } = readQuery(req, querySchema)
  const { quotes } = listQuotes({ includeHidden: false })
  if (quotes.length === 0) return Response.json({ quote: null, kind })
  const quote = milestoneQuote(quotes, kind)
  return Response.json({ quote, kind })
})
