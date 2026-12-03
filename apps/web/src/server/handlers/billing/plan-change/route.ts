/**
 * /api/billing/plan-change — the two-key plan change with the price in front of the person who decides
 * (unit C5, spec 15.36, PLC-001 to PLC-003).
 *
 * The rules are `billing/plan-change-request`'s, which delegates every one of them to
 * `billing/plan-requests`: who may ask, who may decide, one open ask per limit, the expiry, and the
 * note a decline needs. What this route adds is the part the ask rules cannot know on their own: the
 * price difference read from this workspace's own billing profile, and the delivery facts that say
 * where an ask goes.
 *
 * GET  ?workspaceId=          the asks this viewer may see, each with the money facts and the sentence
 *                             that says the price is the current one (rule 5).
 * POST { action: 'ask' }      a member asks for the plan that lifts the limit that blocked them: the
 *                             limit, one line of reason, the target plan, the price difference (rule 2)
 *                             and where it is delivered: the owners, the billing contact when there is
 *                             one, and a task in the owner's list (rule 3).
 * POST { action: 'decide' }   the owner approves or declines. A decline carries a one-line note. The
 *                             change itself is the ordinary upgrade flow, unchanged.
 *
 * The role handed to the core comes from the same capability the repo checks (`canDecide`), so a route
 * cannot claim someone is an owner the store would refuse.
 */
import { z } from 'zod'
import {
  PLAN_CHANGE_DECIDE_CAPABILITY,
  PLAN_CHANGE_ROLES,
  askCopy,
  askForPlanChange,
  decideAsk,
} from '@learning-hub/core/billing/plan-change-request'
import { ownerPriceNotice, type PriceFacts } from '@learning-hub/core/billing/plan-requests'
import { getBillingProfile, planRequestsRepo, resolveWorkspaceEntitlements } from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

/**
 * The price difference for one target plan, from this workspace's billing profile: what the paid plan
 * costs this workspace today minus what it pays now. Both numbers are the profile's, not a price book
 * invented here, and a zero difference is a real answer rather than a missing one.
 */
function priceFacts(workspaceId: string, planTo: string): PriceFacts {
  const profile = getBillingProfile(workspaceId)
  const current = resolveWorkspaceEntitlements(new Date().toISOString()).set.plan
  const paidAmount = profile.planAmountMinor
  const targetAmount = planTo === 'paid' ? paidAmount : 0
  const currentAmount = current === 'paid' ? paidAmount : 0
  return {
    currency: profile.currency,
    currencyExponent: profile.currencyExponent,
    priceDifferenceMinor: targetAmount - currentAmount,
    prorationMinor: null,
    nextInvoiceDate: null,
  }
}

/** The core role for this member: the decider capability is the owner, everyone else is an asker. */
function coreRole(workspaceId: string, actorId: string): 'owner' | 'member' {
  return planRequestsRepo.canDecide(workspaceId, actorId) ? 'owner' : 'member'
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, z.object({ workspaceId: idPart }))
  requirePrincipal(req, { workspaceId })
  // A member who cannot change the plan still has to read the answer, so the read is a membership
  // rule, not a capability. Stating it is what keeps a session from naming a workspace it has no seat
  // in: a member who asked still belongs here, so the ask and its answer stay visible to them.
  requireWorkspaceMember(principal, workspaceId)

  const requests = planRequestsRepo.listPlanRequests({ workspaceId, viewerId: principal.actorId })
  const asks = requests.map((request) => {
    const facts = priceFacts(workspaceId, request.planTo)
    return { request, facts, priceNotice: ownerPriceNotice(facts) }
  })
  return Response.json(
    {
      ok: true,
      workspaceId,
      roles: PLAN_CHANGE_ROLES,
      canDecide: planRequestsRepo.canDecide(workspaceId, principal.actorId),
      copy: askCopy(),
      asks,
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
        action: z.literal('ask'),
        workspaceId: idPart,
        limitKey: z.string().trim().min(1).max(100),
        reason: z.string().max(2000),
        planTo: z.string().trim().min(1).max(50),
      }),
      z.object({
        action: z.literal('decide'),
        workspaceId: idPart,
        requestId: idPart,
        approve: z.boolean(),
        note: z.string().max(2000).optional(),
      }),
    ]),
  )

  if (body.action === 'ask') {
    // PLC-001 rule 1: any active member may ask; the repo is the one that checks they are active.
    requirePrincipal(req, { workspaceId: body.workspaceId, allowMember: true })
    // allowMember only lets a member session through; the seat is the route's own check to make.
    requireWorkspaceMember(principal, body.workspaceId)
    const facts = priceFacts(body.workspaceId, body.planTo)
    const open = planRequestsRepo
      .listPlanRequests({ workspaceId: body.workspaceId, viewerId: principal.actorId })
      .some(
        (r) =>
          r.state === 'open' && r.limitKey === body.limitKey && r.memberId === principal.actorId,
      )
    const verdict = askForPlanChange({
      actorRole: coreRole(body.workspaceId, principal.actorId),
      actorId: principal.actorId,
      limitId: body.limitKey,
      reason: body.reason,
      targetPlan: body.planTo,
      priceDifferenceMinor: facts.priceDifferenceMinor ?? Number.NaN,
      currency: facts.currency ?? '',
      hasBillingContact: false,
      openAskForSameLimit: open,
    })
    if (!verdict.ok) throw new ApiError(422, verdict.reason, undefined, 'plan_change_refused')
    const { request, created } = planRequestsRepo.askForPlanChange({
      workspaceId: body.workspaceId,
      memberId: principal.actorId,
      limitKey: body.limitKey,
      reason: body.reason,
      planTo: body.planTo,
      facts,
    })
    return Response.json(
      {
        ok: true,
        action: 'ask',
        request,
        created,
        facts,
        priceNotice: ownerPriceNotice(facts),
        deliveredTo: verdict.deliveredTo,
        updatesExistingAsk: verdict.updatesExistingAsk,
        copy: askCopy(),
      },
      { status: created ? 201 : 200, headers: noStore },
    )
  }

  // PLC-002: the decision needs the capability, and the decider is the session's own member.
  requirePrincipal(req, {
    workspaceId: body.workspaceId,
    capability: PLAN_CHANGE_DECIDE_CAPABILITY,
  })
  const facts = priceFacts(body.workspaceId, 'paid')
  const verdict = decideAsk({
    actorRole: coreRole(body.workspaceId, principal.actorId),
    actorId: principal.actorId,
    approve: body.approve,
    priceDifferenceMinor: facts.priceDifferenceMinor ?? Number.NaN,
    currency: facts.currency ?? '',
    ...(body.note === undefined ? {} : { note: body.note }),
  })
  if (!verdict.ok) throw new ApiError(422, verdict.reason, undefined, 'plan_change_refused')
  const request = planRequestsRepo.decidePlanRequest({
    workspaceId: body.workspaceId,
    requestId: body.requestId,
    deciderId: principal.actorId,
    outcome: body.approve ? 'approve' : 'decline',
    note: body.note ?? null,
    facts,
  })
  return Response.json(
    { ok: true, action: 'decide', state: verdict.state, request, copy: askCopy() },
    { headers: noStore },
  )
})
