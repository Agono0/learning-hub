/**
 * /api/billing/quotes — a written quote before anyone subscribes (QTE-001 to QTE-003, spec 15.65).
 *
 * GET  ?workspaceId=          the quotes this workspace issued, newest first, with the state each one
 *                             is in today (the expiry day itself is still open).
 * POST { action: 'issue' }    issue a quote from the prices the billing system returns, with the day
 *                             those prices were read on the document's face (rule 2).
 * POST { action: 'accept' }   accept one. Acceptance is what starts the clock; the quote charged
 *                             nothing and started nothing (rule 4).
 *
 * A quote is not an invoice and this route never writes one: no invoice row, no number from the
 * invoice sequence, no payment method, no trial clock.
 */
import { z } from 'zod'
import { acceptBillingQuote, issueBillingQuote, listBillingQuotes } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
const noStore = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, z.object({ workspaceId: idPart }))
  requirePrincipal(req, { workspaceId, capability: 'billing.view' })
  return Response.json(
    { ok: true, quotes: listBillingQuotes(workspaceId), expiryDays: 30 },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(
    req,
    z.discriminatedUnion('action', [
      z.object({
        action: z.literal('issue'),
        workspaceId: idPart,
        plan: z.string().trim().min(1).max(50).nullable(),
        seats: z.number().int().min(1).max(100_000).nullable(),
        period: z.enum(['monthly', 'annual']).nullable(),
        pricedAt: z.object({
          currency: z.string().trim().length(3),
          pricedOn: dayKey,
          lines: z
            .array(
              z.object({
                label: z.string().trim().min(1).max(200),
                amountMinor: z.number().int().min(0).max(1_000_000_000),
              }),
            )
            .max(50),
        }),
      }),
      z.object({
        action: z.literal('accept'),
        workspaceId: idPart,
        quoteId: idPart,
      }),
    ]),
  )
  requirePrincipal(req, { workspaceId: body.workspaceId, capability: 'billing.manage' })

  if (body.action === 'issue') {
    const quote = issueBillingQuote({
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
      plan: body.plan,
      seats: body.seats,
      period: body.period,
      pricedAt: body.pricedAt,
    })
    return Response.json({ ok: true, action: 'issue', quote }, { status: 201, headers: noStore })
  }

  const { quote, startsSubscription } = acceptBillingQuote({
    workspaceId: body.workspaceId,
    quoteId: body.quoteId,
    actorId: principal.actorId,
  })
  return Response.json(
    { ok: true, action: 'accept', quote, startsSubscription },
    { headers: noStore },
  )
})
