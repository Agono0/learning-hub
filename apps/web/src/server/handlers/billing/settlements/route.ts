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
 * Both writes change what an invoice says about money, so both go through the step-up gate
 * (PRM-351, `../step-up-gate`): `mark` needs a fresh proof for `billing.settle` and `reverse` one
 * for `billing.reverse`, and the proof store keys by action so one never authorizes the other. The
 * check runs on the server against the session that made the request; `confirmed` stays the owner's
 * explicit yes on the screen and is not a proof of identity.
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
import {
  MONEY_STEP_UP,
  MONEY_STEP_UP_CODES,
  auditMoneyProof,
  moneyProofState,
  requireMoneyProof,
} from '../step-up-gate'
import { resolveBillingWorkspace } from '../workspace'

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
      stepUp: {
        // The caller's own session id. It stays a claim: POST /api/auth/step-up refuses to record a
        // proof until a credential can be verified, so this id arms no money write today.
        sessionId: principal.sessionId ?? null,
        settle: moneyProofState(principal, MONEY_STEP_UP.settle),
        reverse: moneyProofState(principal, MONEY_STEP_UP.reverse),
      },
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

  if (body.action === 'mark') {
    const proof = requireMoneyProof(
      principal,
      MONEY_STEP_UP.settle,
      MONEY_STEP_UP_CODES.settlements,
    )
    // The mark and the proof that let it through are one transaction: the row that says the money
    // arrived cannot exist without the row that says who proved it, and neither exists alone.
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
      auditMoneyProof(t, principal, workspaceId, proof, body.invoiceId)
      return marked
    })
    return Response.json(
      { action: 'mark', settlement, state: invoiceSettlementState(workspaceId, body.invoiceId) },
      { status: 201, headers: noStore },
    )
  }
  const proof = requireMoneyProof(principal, MONEY_STEP_UP.reverse, MONEY_STEP_UP_CODES.settlements)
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
    auditMoneyProof(t, principal, workspaceId, proof, body.invoiceId)
    return reversed
  })
  return Response.json(
    { action: 'reverse', settlement, state: invoiceSettlementState(workspaceId, body.invoiceId) },
    { headers: noStore },
  )
})
