/**
 * Price change announcements (PCN-001 and PCN-002, spec 15.99).
 *
 * GET  /api/billing/price-changes?workspaceId=   every announcement with the instant it takes effect,
 *                                                the first renewal that pays it, whether the
 *                                                upcoming-price line shows, and what a renewal on the
 *                                                next renewal date would pay
 * POST { action: 'announce' }                    record a change: plan, the two amounts, currency,
 *                                                announcement instant, notice days and the cancel URL
 *
 * This route records what a subscriber was told; it does not hold a price. Nothing here answers "what
 * does this plan cost" (PLN-005): the announcement states its own before and after and the module
 * compares those two numbers. The effective instant and the first affected renewal are computed by
 * `repos/price-changes` from the row and the subscription, never stored.
 *
 * Owner-only, `confirmed` on the write.
 */
import { z } from 'zod'
import { listPriceChanges, recordPriceChange } from '@learning-hub/db/repos/price-changes'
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
    action: z.literal('announce'),
    workspaceId: idPart.optional(),
    plan: z.string().trim().min(1).max(200),
    oldMinor: z.number().int().nonnegative().max(100_000_000),
    newMinor: z.number().int().nonnegative().max(100_000_000),
    currency: z.string().trim().min(3).max(3),
    announcedAt: z.string().trim().min(10).max(40),
    noticeDays: z.number().int().min(1).max(365),
    cancelUrl: z.string().trim().url().max(2000),
    confirmed: z.boolean(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.priceChange.owner_only')

  return Response.json(
    { workspaceId, changes: listPriceChanges(workspaceId) },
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
    throw new ApiError(403, 'Not allowed', undefined, 'billing.priceChange.owner_only')
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.priceChange.unconfirmed')

  const recorded = recordPriceChange({
    workspaceId,
    actorId: memberId,
    plan: body.plan,
    oldMinor: body.oldMinor,
    newMinor: body.newMinor,
    currency: body.currency,
    announcedAt: body.announcedAt,
    noticeDays: body.noticeDays,
    cancelUrl: body.cancelUrl,
  })
  return Response.json({ action: 'announce', ...recorded }, { status: 201, headers: noStore })
})
