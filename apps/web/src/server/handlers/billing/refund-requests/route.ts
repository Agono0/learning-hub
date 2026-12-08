/**
 * Refund requests (RFD-001 to RFD-003, spec 15.66).
 *
 * GET  /api/billing/refund-requests?workspaceId=   every request, and for each invoice the charge,
 *                                                  what has been refunded and what is left
 * POST { action: 'file' }                          a request with a reason and an optional amount
 * POST { action: 'approve' }                       approve as asked, or for a stated amount
 * POST { action: 'refuse' }                        refuse with a reason written for the owner
 *
 * Owner-only, `confirmed: true` on every write. The decisions are the core's: this route resolves who
 * is asking, checks the shape of the body, and hands the rest to `repos/refund-requests`, which gives
 * each decision a row and an audit entry in one transaction.
 *
 * The invoice's refunded state is derived in the GET rather than stored, because `invoices.status`
 * feeds the pay state: a `refunded` word there would change what the records list and the
 * settlements view answer about the same invoice.
 */
import { z } from 'zod'
import {
  decideRefundRequest,
  fileRefundRequest,
  invoiceRefundFacts,
  listRefundRequests,
} from '@learning-hub/db/repos/refund-requests'
import { listInvoicesForWorkspace } from '@learning-hub/db/repos/invoices'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({ workspaceId: idPart.optional() }).strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('file'),
      workspaceId: idPart.optional(),
      invoiceId: idPart,
      reason: z.string().trim().min(1).max(1000),
      requestedMinor: z.number().int().positive().nullable(),
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('approve'),
      workspaceId: idPart.optional(),
      requestId: idPart,
      approvedMinor: z.number().int().positive().nullable(),
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('refuse'),
      workspaceId: idPart.optional(),
      requestId: idPart,
      reason: z.string().trim().min(1).max(1000),
      confirmed: z.boolean(),
    })
    .strict(),
])

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.refunds.owner_only')

  const requests = listRefundRequests(workspaceId)
  // Which invoices may carry a request at all: only a paid or hand-settled one, which the core
  // decides from the invoice's own facts. Listing the rest would offer a form that always refuses.
  const invoices = listInvoicesForWorkspace(workspaceId)
    .map((invoice) => {
      const facts = invoiceRefundFacts(workspaceId, invoice.id)
      return {
        id: invoice.id,
        number: invoice.number,
        currency: invoice.currency,
        payState: facts.payState,
        chargedMinor: facts.chargedMinor,
        refundedMinor: facts.alreadyRefundedMinor,
        remainingMinor: facts.chargedMinor - facts.alreadyRefundedMinor,
        requestable: facts.payState === 'paid' || facts.payState === 'hand-settled',
      }
    })
    .filter((invoice) => invoice.requestable)
  return Response.json({ workspaceId, requests, invoices }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const { workspaceId, memberId, role } = resolveBillingWorkspace(
    principal,
    body.workspaceId ?? null,
    'billing.manage',
  )
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.refunds.owner_only')
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.refunds.unconfirmed')

  if (body.action === 'file') {
    const filed = fileRefundRequest({
      workspaceId,
      actorId: memberId,
      invoiceId: body.invoiceId,
      reason: body.reason,
      requestedMinor: body.requestedMinor,
    })
    return Response.json({ action: 'file', request: filed }, { status: 201, headers: noStore })
  }
  const decided = decideRefundRequest({
    workspaceId,
    actorId: memberId,
    requestId: body.requestId,
    decision:
      body.action === 'approve'
        ? { kind: 'approve', approvedMinor: body.approvedMinor }
        : { kind: 'refuse', reason: body.reason },
  })
  return Response.json({ action: body.action, ...decided }, { headers: noStore })
})
