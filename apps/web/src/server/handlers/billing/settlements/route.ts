/**
 * An invoice settled outside the provider (MKP-001 to MKP-003, spec 15.64).
 *
 * GET  /api/billing/settlements?workspaceId=&invoiceId=   the invoice's payment state, the
 *                                                          reconciliation note, every event, and
 *                                                          whether the caller may mark or reverse it
 * POST { action: 'mark' }                                  the owner says the money arrived: the
 *                                                          method, the day and the actor go on record
 * POST { action: 'reverse' }                               remove the mark; a reversing row is
 *                                                          appended and the first row stays
 *
 * Only the owner of the workspace may write (MKP-001 rule 1). A mark ends overdue counting at the
 * day given and touches nothing else: no provider call, no document change, no plan change, and no
 * retraction of an overdue notice already sent.
 *
 * What protects a write here in 0.1: the caller's seat in the workspace and the owner role
 * (`resolveBillingWorkspace`), `requireKeyHolds(principal, 'billing.manage')` so a narrower key
 * cannot mark an invoice paid, `confirmed: true` in the body, and the audit row the write appends
 * in its own transaction, and a fresh proof of identity in front of both writes (`requireStepUp`,
 * actions `billing.settle` and `billing.reverse`). Nothing in this tree can verify a credential yet
 * (#3127), so both writes are refused with `stepup.required` and the screen can say why: that is the
 * refusal this route owes while the proof cannot be produced, and it replaces a write that trusted a
 * session cookie.
 */
import { z } from 'zod'
import { SETTLEMENT_METHODS } from '@learning-hub/core/billing/settle-by-hand'
import {
  invoiceSettlementState,
  listInvoiceSettlements,
  markInvoiceSettled,
  reverseInvoiceSettlement,
} from '@learning-hub/db/repos/invoice-settlements'
import type { LearningHubDB } from '@learning-hub/db/client'
import { withTransaction } from '@learning-hub/db/transaction'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireStepUp } from '@/server/step-up-gate'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const idPart = z.string().trim().min(1).max(200)
const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({ workspaceId: idPart.optional(), invoiceId: idPart }).strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('mark'),
      workspaceId: idPart.optional(),
      invoiceId: idPart,
      method: z.enum(SETTLEMENT_METHODS),
      settledOn: dayKey,
      referenceNote: z.string().trim().max(500).optional(),
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('reverse'),
      workspaceId: idPart.optional(),
      invoiceId: idPart,
      reason: z.string().trim().max(500),
      confirmed: z.boolean(),
    })
    .strict(),
])

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.settlements.owner_only')
  const state = invoiceSettlementState(workspaceId, query.invoiceId)
  return Response.json(
    {
      workspaceId,
      invoiceId: query.invoiceId,
      ...state,
      settlements: listInvoiceSettlements(workspaceId, query.invoiceId),
      methods: SETTLEMENT_METHODS,
    },
    { headers: noStore },
  )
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
    throw new ApiError(403, 'Not allowed', undefined, 'billing.settlements.owner_only')
  // A settlement and a reversal are two money writes with two proof keys, so a proof for one cannot
  // authorize the other (PRM-351 rule 4, B3). Asked after the seat and owner checks, so a caller who
  // may not write here at all is refused for that reason rather than this one.
  requireStepUp(principal, body.action === 'mark' ? 'billing.settle' : 'billing.reverse')

  if (body.action === 'mark') {
    // The mark and the audit row it appends are one transaction, so a failure while writing the
    // trail cannot leave a settlement with nothing saying who made it.
    const settlement = withTransaction((tx) => {
      const t = tx as unknown as LearningHubDB
      const marked = markInvoiceSettled(
        {
          workspaceId,
          invoiceId: body.invoiceId,
          actorId: memberId,
          actorIsOwner: true,
          confirmed: body.confirmed,
          method: body.method,
          settledOn: body.settledOn,
          ...(body.referenceNote === undefined ? {} : { referenceNote: body.referenceNote }),
        },
        { db: t },
      )
      return marked
    })
    return Response.json(
      { action: 'mark', settlement, state: invoiceSettlementState(workspaceId, body.invoiceId) },
      { status: 201, headers: noStore },
    )
  }
  const settlement = withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const reversed = reverseInvoiceSettlement(
      {
        workspaceId,
        invoiceId: body.invoiceId,
        actorId: memberId,
        actorIsOwner: true,
        confirmed: body.confirmed,
        reason: body.reason,
      },
      { db: t },
    )
    return reversed
  })
  return Response.json(
    { action: 'reverse', settlement, state: invoiceSettlementState(workspaceId, body.invoiceId) },
    { headers: noStore },
  )
})
