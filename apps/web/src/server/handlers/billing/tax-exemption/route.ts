/**
 * The owner's tax-exemption claim (TXE-001, spec 15.45).
 *
 * GET  /api/billing/tax-exemption?workspaceId=   every claim of the workspace, newest first, with
 *                                                the state the invoices are charged under
 * POST /api/billing/tax-exemption                file a claim: the kind, the issuing authority's
 *                                                identifier and the evidence reference
 *
 * A filed claim is pending and changes nothing about what invoices charge: only a verified claim
 * does, and from the next invoice (rules 3 and 4). There is no verify action here on purpose. A
 * self-declared exemption is a wish, not a status (rule 1); the outcome comes from the billing
 * provider or the manual review path, and the app only stores it (`recordTaxExemptionOutcome`).
 *
 * The spec names `POST /api/workspaces/:id/tax-exemption`; this route sits with the other billing
 * routes, which take the workspace from the caller's own seat.
 */
import { z } from 'zod'
import { exemptionTaxLine } from '@learning-hub/core/billing/tax-exemption'
import {
  fileTaxExemptionClaim,
  listTaxExemptionClaims,
} from '@learning-hub/db/repos/tax-exemption-claims'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

const noStore = { 'cache-control': 'no-store' }
const idPart = z.string().trim().min(1).max(200)

const querySchema = z.object({ workspaceId: idPart.optional() }).strict()
const bodySchema = z
  .object({
    workspaceId: idPart.optional(),
    kind: z.string().trim().max(120),
    authorityId: z.string().trim().max(200),
    evidenceRef: z.string().trim().max(500),
  })
  .strict()

function view(workspaceId: string) {
  const claims = listTaxExemptionClaims(workspaceId)
  const verified = claims.find((c) => c.state === 'verified')
  return {
    workspaceId,
    claims,
    pending: claims.some((c) => c.state === 'pending'),
    chargedAs: verified
      ? exemptionTaxLine({ state: 'verified', kind: verified.kind })
      : exemptionTaxLine({ state: 'none' }),
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.tax_exemption.owner_only')
  return Response.json(view(workspaceId), { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Filing a claim changes what the workspace is billed, so it asks for the capability that
  // authorises a billing write. Without the argument the default is `billing.view`, and the role
  // check below answers for the caller's own seat, which a key inherits from its owner.
  const { workspaceId, memberId, role } = resolveBillingWorkspace(
    principal,
    body.workspaceId ?? null,
    'billing.manage',
  )
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.tax_exemption.owner_only')
  const claim = fileTaxExemptionClaim({
    workspaceId,
    actorId: memberId,
    actorIsOwner: true,
    claim: { kind: body.kind, authorityId: body.authorityId, evidenceRef: body.evidenceRef },
  })
  return Response.json({ claim, ...view(workspaceId) }, { status: 201, headers: noStore })
})
