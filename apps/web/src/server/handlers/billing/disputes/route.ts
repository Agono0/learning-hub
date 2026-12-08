/**
 * Disputed charges (CBK-001 to CBK-003, spec 15.97).
 *
 * GET  /api/billing/disputes?workspaceId=   every dispute with its state, its evidence deadline and,
 *                                           while one is open, what evidence still has to go out
 * POST { action: 'close' }                  record how a dispute ended: won, lost or withdrawn
 *
 * There is no `open` action, and that is rule 1 rather than an omission: a dispute is opened by the
 * provider's event, never by support's say-so, so a hand-open route would be the one thing the rule
 * forbids. The transport that carries that event is not part of this module; it calls
 * `openDisputeFromProviderEvent`, which is idempotent on the event id, so a re-delivered webhook
 * cannot open a second dispute for one claim.
 *
 * Owner-only, `confirmed` on the write. The decisions are the core's: this route resolves who is
 * asking, checks the shape of the body, and hands the rest to `repos/charge-disputes`, which gives
 * each decision a row and an audit entry in one transaction.
 */
import { z } from 'zod'
import {
  closeChargeDispute,
  disputedInvoiceIds,
  listChargeDisputes,
} from '@learning-hub/db/repos/charge-disputes'
import { DISPUTE_OUTCOMES } from '@learning-hub/core/billing/dispute'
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

const bodySchema = z
  .object({
    action: z.literal('close'),
    workspaceId: idPart.optional(),
    disputeId: idPart,
    outcome: z.enum(DISPUTE_OUTCOMES),
    confirmed: z.boolean(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.dispute.owner_only')

  const disputes = listChargeDisputes(workspaceId)
  return Response.json(
    {
      workspaceId,
      disputes,
      openCount: disputes.filter((dispute) => dispute.state === 'open').length,
      // The same set the records list and the year roll-up mark from, so the screen and those two
      // surfaces cannot disagree about which invoices are disputed.
      markedInvoiceIds: [...disputedInvoiceIds(workspaceId)],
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
    throw new ApiError(403, 'Not allowed', undefined, 'billing.dispute.owner_only')
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.dispute.unconfirmed')

  const closed = closeChargeDispute({
    workspaceId,
    actorId: memberId,
    disputeId: body.disputeId,
    outcome: body.outcome,
  })
  return Response.json({ action: 'close', ...closed }, { headers: noStore })
})
