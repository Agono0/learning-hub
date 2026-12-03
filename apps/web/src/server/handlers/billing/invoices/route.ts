/**
 * /api/billing/invoices — the invoice list and the issue of a one-off charge (unit C5, spec 15.82).
 *
 * GET  ?workspaceId=   every invoice this workspace issued, newest first.
 * POST { workspaceId, description, amountMinor, reason, placement, periodStart?, periodEnd?, providerTax? }
 *                      issue one invoice for a one-off charge. The one-off gate (OTC-002) runs first,
 *                      the number is taken inside the issuing transaction (NUM-001), and the tax line is
 *                      stored exactly as the provider stated it (TAX-001), or as "not assessed" when the
 *                      provider returned nothing for the address.
 *
 * Issuing money is a billing act: the caller needs `billing.manage`, and the audit entry names them.
 */
import { z } from 'zod'
import { issueInvoice, listInvoices } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, z.object({ workspaceId: idPart }))
  requirePrincipal(req, { workspaceId, capability: 'billing.view' })
  return Response.json({ ok: true, invoices: listInvoices(workspaceId) }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(
    req,
    z.object({
      workspaceId: idPart,
      description: z.string().trim().min(1).max(300),
      amountMinor: z.number().int().positive().max(100_000_000),
      reason: z.string().trim().min(1).max(1000),
      placement: z.enum(['own-invoice', 'next-recurring-invoice']).nullable(),
      periodStart: z.string().trim().min(1).max(40).optional(),
      periodEnd: z.string().trim().min(1).max(40).optional(),
      providerTax: z
        .object({
          ratePercent: z.number().min(0).max(100),
          baseMinor: z.number().int().min(0),
          amountMinor: z.number().int().min(0),
        })
        .nullable()
        .optional(),
    }),
  )
  const principal = requirePrincipal(req, {
    workspaceId: body.workspaceId,
    capability: 'billing.manage',
  })
  const period =
    body.periodStart && body.periodEnd ? { start: body.periodStart, end: body.periodEnd } : null
  const { invoice, ledger } = issueInvoice({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    description: body.description,
    amountMinor: body.amountMinor,
    placement: body.placement,
    reason: body.reason,
    actorIsTeam: true,
    providerTax: body.providerTax ?? null,
    period,
  })
  return Response.json({ ok: true, invoice, ledger }, { status: 201, headers: noStore })
})
