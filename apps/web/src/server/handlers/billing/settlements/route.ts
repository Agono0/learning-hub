/**
 * /api/billing/settlements — an invoice settled outside the provider (MKP-001 to MKP-003, spec 15.64).
 *
 * GET  ?workspaceId=&invoiceId=   the invoice's payment state, its reconciliation note and the rows
 *                                 that produced them.
 * POST { action: 'mark' }         the owner asserts the money arrived, with the method, the date and
 *                                 the actor on the record. Only the owner, and only after signing in
 *                                 again.
 * POST { action: 'reverse' }      remove the mark. The first row is never deleted: a reversal is
 *                                 appended and both events stay (rule 3).
 *
 * The mark ends overdue counting at the settlement date and touches nothing else: no provider call, no
 * document change, no plan change, and no retraction of an overdue notice already sent.
 */
import { z } from 'zod'
import {
  listBillingSettlements,
  markBillingInvoiceSettled,
  reverseBillingSettlement,
  billingSettlementState,
} from '@learning-hub/db'
import { SETTLEMENT_METHODS } from '@learning-hub/core/billing/settle-by-hand'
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
  const { workspaceId, invoiceId } = readQuery(
    req,
    z.object({ workspaceId: idPart, invoiceId: idPart }),
  )
  requirePrincipal(req, { workspaceId, capability: 'billing.view' })
  const state = billingSettlementState(workspaceId, invoiceId)
  return Response.json(
    {
      ok: true,
      invoiceId,
      ...state,
      settlements: listBillingSettlements(workspaceId, invoiceId),
      methods: SETTLEMENT_METHODS,
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(
    req,
    z.discriminatedUnion('action', [
      z.object({
        action: z.literal('mark'),
        workspaceId: idPart,
        invoiceId: idPart,
        method: z.enum(SETTLEMENT_METHODS),
        settledOn: dayKey,
        referenceNote: z.string().trim().max(500).optional(),
        /** The screen asks for the password again before a billing change; false is refused. */
        reauthenticated: z.boolean(),
      }),
      z.object({
        action: z.literal('reverse'),
        workspaceId: idPart,
        invoiceId: idPart,
        reason: z.string().trim().max(500),
        reauthenticated: z.boolean(),
      }),
    ]),
  )
  requirePrincipal(req, { workspaceId: body.workspaceId, capability: 'billing.manage' })

  if (body.action === 'mark') {
    const settlement = markBillingInvoiceSettled({
      workspaceId: body.workspaceId,
      invoiceId: body.invoiceId,
      actorId: principal.actorId,
      actorIsOwner: principal.isOwner,
      reauthenticated: body.reauthenticated,
      method: body.method,
      settledOn: body.settledOn,
      ...(body.referenceNote === undefined ? {} : { referenceNote: body.referenceNote }),
    })
    return Response.json(
      {
        ok: true,
        action: 'mark',
        settlement,
        state: billingSettlementState(body.workspaceId, body.invoiceId),
      },
      { status: 201, headers: noStore },
    )
  }

  const settlement = reverseBillingSettlement({
    workspaceId: body.workspaceId,
    invoiceId: body.invoiceId,
    actorId: principal.actorId,
    actorIsOwner: principal.isOwner,
    reauthenticated: body.reauthenticated,
    reason: body.reason,
  })
  return Response.json(
    {
      ok: true,
      action: 'reverse',
      settlement,
      state: billingSettlementState(body.workspaceId, body.invoiceId),
    },
    { headers: noStore },
  )
})
