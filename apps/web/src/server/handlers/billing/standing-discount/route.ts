/**
 * The workspace's own view of its standing discount (DSC-001 rule 3, spec 15.69).
 *
 * GET /api/billing/standing-discount?workspaceId=
 *
 * Rule 3: the owner sees the discount on their billing screen, with its reason and its end date. That
 * is the whole of what this route does - it is a read, deliberately, because the discount is attached
 * and ended by our team on the operator surface (rule 2), and a workspace that could attach its own
 * would be granting itself a price.
 *
 * The line is the module's (`ownerDiscountLine`), so the screen and the notice cannot word the same
 * discount differently.
 */
import { z } from 'zod'
import {
  activeStandingDiscount,
  listStandingDiscounts,
} from '@learning-hub/db/repos/standing-discounts'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = { public: false, scope: 'actor', capability: 'billing.view' } as const

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({ workspaceId: idPart.optional() }).strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.discount.owner_only')

  const active = activeStandingDiscount(workspaceId)
  return Response.json(
    {
      workspaceId,
      active,
      // The history is the ended rows too, so a discount that ran out says so rather than vanishing.
      discounts: listStandingDiscounts(workspaceId),
    },
    { headers: noStore },
  )
})
