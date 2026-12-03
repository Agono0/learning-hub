/**
 * /api/billing/invoices/[id] — one invoice and the two acts that change it (unit C5).
 *
 * POST { workspaceId, action: 'void', reason, reauthenticated, survivingInvoiceNumber? }
 *      void an unpaid invoice with no settlement (VOD-001). The number stays spent and the document
 *      keeps its row, marked VOID; the billing contact hears once.
 *
 * POST { workspaceId, action: 'dispute-open', providerEventId, chargeReference, amountMinor,
 *        reasonCategory, openedOn, evidenceDeadlineOn, refundOrCreditInFlight }
 *      record a dispute the provider opened. The core gate refuses a dispute opened by hand, so this
 *      route can only carry an event the provider sent.
 *
 * POST { workspaceId, action: 'dispute-close', outcome, creditNoteAlreadyIssued }
 *      close it with the outcome the money settled on (DSP-001).
 */
import { z } from 'zod'
import { closeInvoiceDispute, recordProviderDispute, voidInvoice } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

const body = z.discriminatedUnion('action', [
  z.object({
    workspaceId: idPart,
    action: z.literal('void'),
    reason: z.string().trim().min(1).max(1000),
    reauthenticated: z.boolean(),
    survivingInvoiceNumber: z.string().trim().min(1).max(40).optional(),
  }),
  z.object({
    workspaceId: idPart,
    action: z.literal('dispute-open'),
    providerEventId: z.string().trim().min(1).max(200),
    chargeReference: z.string().trim().min(1).max(200),
    amountMinor: z.number().int().positive().max(100_000_000),
    reasonCategory: z.string().trim().min(1).max(120),
    openedOn: z.string().trim().min(1).max(40),
    evidenceDeadlineOn: z.string().trim().min(1).max(40),
    refundOrCreditInFlight: z.boolean(),
  }),
  z.object({
    workspaceId: idPart,
    action: z.literal('dispute-close'),
    outcome: z.enum(['won', 'lost', 'withdrawn']),
    creditNoteAlreadyIssued: z.boolean(),
  }),
])

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const parsed = await readJson(req, body)
  const principal = requirePrincipal(req, {
    workspaceId: parsed.workspaceId,
    capability: 'billing.manage',
  })

  if (parsed.action === 'void') {
    const result = voidInvoice({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      invoiceId: id,
      actorIsOwner: principal.isOwner,
      reauthenticated: parsed.reauthenticated,
      reason: parsed.reason,
      survivingInvoiceNumber: parsed.survivingInvoiceNumber,
    })
    return Response.json({ ok: true, ...result }, { headers: noStore })
  }

  if (parsed.action === 'dispute-open') {
    const result = recordProviderDispute({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      invoiceId: id,
      providerEventId: parsed.providerEventId,
      chargeReference: parsed.chargeReference,
      amountMinor: parsed.amountMinor,
      reasonCategory: parsed.reasonCategory,
      openedOn: parsed.openedOn,
      evidenceDeadlineOn: parsed.evidenceDeadlineOn,
      refundOrCreditInFlight: parsed.refundOrCreditInFlight,
    })
    return Response.json({ ok: true, ...result }, { headers: noStore })
  }

  const result = closeInvoiceDispute({
    workspaceId: parsed.workspaceId,
    actorId: principal.actorId,
    invoiceId: id,
    outcome: parsed.outcome,
    creditNoteAlreadyIssued: parsed.creditNoteAlreadyIssued,
  })
  return Response.json({ ok: true, ...result }, { headers: noStore })
})
