/**
 * /api/billing/exemptions — tax-exemption status (TXE-001 to TXE-003, spec 15.45).
 *
 * GET  ?workspaceId=        the state today, the tax line the invoice would print, and every claim.
 * POST { action: 'claim' }  file a claim: the kind, the issuing authority's identifier and the
 *                           evidence reference. It starts pending, and the screen says a claim applies
 *                           only after verification (rule 1). While it is pending, invoices charge tax
 *                           as usual and say so (rule 3).
 * POST { action: 'verify' } record the outcome the provider or a manual review reached. The row keeps
 *                           the outcome, never the reasoning (rule 2), and a verified claim applies
 *                           from the next invoice and never retroactively (rule 4).
 */
import { z } from 'zod'
import {
  currentBillingExemption,
  fileBillingExemptionClaim,
  listBillingExemptionClaims,
  recordBillingExemptionOutcome,
} from '@learning-hub/db'
import { EXEMPTION_STATES } from '@learning-hub/core/billing/tax-exemption'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, z.object({ workspaceId: idPart }))
  requirePrincipal(req, { workspaceId, capability: 'billing.view' })
  return Response.json(
    {
      ok: true,
      states: EXEMPTION_STATES,
      current: currentBillingExemption(workspaceId),
      claims: listBillingExemptionClaims(workspaceId),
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
        action: z.literal('claim'),
        workspaceId: idPart,
        kind: z.string().trim().min(1).max(120),
        authorityId: z.string().trim().min(1).max(120),
        evidenceRef: z.string().trim().min(1).max(300),
      }),
      z.object({
        action: z.literal('verify'),
        workspaceId: idPart,
        claimId: idPart,
        verified: z.boolean(),
        via: z.enum(['provider', 'manual-review']),
      }),
    ]),
  )
  requirePrincipal(req, { workspaceId: body.workspaceId, capability: 'billing.manage' })

  if (body.action === 'claim') {
    const claim = fileBillingExemptionClaim({
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
      actorIsOwner: principal.isOwner,
      kind: body.kind,
      authorityId: body.authorityId,
      evidenceRef: body.evidenceRef,
    })
    return Response.json(
      {
        ok: true,
        action: 'claim',
        claim,
        appliesNow: false,
        invoicesContinueToChargeTax: true,
      },
      { status: 201, headers: noStore },
    )
  }

  const claim = recordBillingExemptionOutcome({
    workspaceId: body.workspaceId,
    claimId: body.claimId,
    actorId: principal.actorId,
    verified: body.verified,
    via: body.via,
  })
  return Response.json(
    {
      ok: true,
      action: 'verify',
      claim,
      appliesFrom: 'next-invoice',
      appliesRetroactively: false,
      current: currentBillingExemption(body.workspaceId),
    },
    { headers: noStore },
  )
})
