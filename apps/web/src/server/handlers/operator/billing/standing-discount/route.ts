/**
 * Standing discounts, the team's side (DSC-001 to DSC-003, spec 15.69).
 *
 * GET  /api/operator/billing/standing-discount?workspaceId=&netMinor=   the workspace's discounts,
 *      its active one, and what that one would take off the stated net
 * POST { action: 'attach' }   attach a discount with its written reason and optional end date
 * POST { action: 'end' }      end the active discount with a reason; issued invoices keep theirs
 *
 * This lives on the operator surface rather than the workspace's own billing screen because rule 2 is
 * that a standing discount is attached by our team, never by the workspace it is given to. The gate is
 * the one the other platform-level operator routes use: a principal, the capability a key must hold,
 * and a seat in the workspace being acted on.
 *
 * The route stores terms, never a price. What a discount takes off is `standingDiscountPreview`, asked
 * against a net the caller states, and nothing here answers what the workspace pays.
 */
import { z } from 'zod'
import { DISCOUNT_KINDS } from '@learning-hub/core/billing/standing-discount'
import {
  activeStandingDiscount,
  attachStandingDiscount,
  endStandingDiscount,
  listStandingDiscounts,
  standingDiscountPreview,
} from '@learning-hub/db/repos/standing-discounts'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['billing.manage', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  netMinor: z.coerce.number().int().nonnegative().max(1_000_000_000).optional(),
})

const attachSchema = z
  .object({
    action: z.literal('attach'),
    workspaceId: z.string().trim().min(1).max(200),
    kind: z.enum(DISCOUNT_KINDS),
    value: z.number().int().positive().max(100_000_000),
    currency: z.string().trim().min(3).max(3),
    reason: z.string().trim().min(1).max(1000),
    endsAt: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    confirmed: z.boolean(),
  })
  .strict()

const endSchema = z
  .object({
    action: z.literal('end'),
    workspaceId: z.string().trim().min(1).max(200),
    reason: z.string().trim().min(1).max(1000),
    confirmed: z.boolean(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [attachSchema, endSchema])

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { workspaceId, netMinor } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  const today = new Date().toISOString().slice(0, 10)
  return Response.json(
    {
      workspaceId,
      active: activeStandingDiscount(workspaceId),
      discounts: listStandingDiscounts(workspaceId),
      preview:
        netMinor === undefined
          ? null
          : standingDiscountPreview({ workspaceId, netMinor, today }),
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'billing.manage')
  const body = await readJson(req, bodySchema)
  requireSeat(principal, body.workspaceId)
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.discount.unconfirmed')
  const today = new Date().toISOString().slice(0, 10)
  const actorId = principal.actorId

  if (body.action === 'attach') {
    const attached = attachStandingDiscount({
      workspaceId: body.workspaceId,
      actorId,
      // This route is the team's surface, which is what makes rule 2 satisfiable at all.
      actorIsTeam: true,
      kind: body.kind,
      value: body.value,
      currency: body.currency,
      reason: body.reason,
      endsAt: body.endsAt,
      today,
    })
    return Response.json({ action: 'attach', ...attached }, { status: 201, headers: noStore })
  }
  const ended = endStandingDiscount({
    workspaceId: body.workspaceId,
    actorId,
    actorIsTeam: true,
    reason: body.reason,
    today,
  })
  return Response.json({ action: 'end', ...ended }, { headers: noStore })
})
