/**
 * /api/share/plan — the owner's plan shares (spec 19.14, PLN-230 to PLN-237).
 *
 * GET lists every share the owner holds with the one-line scope statement the screen shows before
 * anything exists: what goes out, what stays. POST creates one share and answers with the token
 * exactly once. The token is never readable again, because only its sha256 is stored, so the screen
 * says so instead of pretending a link can be recovered later.
 *
 * A refusal from the core rules is the refusal this route answers with, in its own code, so the
 * screen can say why instead of a generic failure.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requireOwnerHandle, requirePrincipal } from '@/lib/auth'
import { createPlanShare, ownerShareFacts } from '@learning-hub/db/repos/plan-shares'
import { getSavedStudyPlan } from '@learning-hub/db/repos/study-plan'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'sharing.publish'],
} as const

const createSchema = z.object({
  planId: z.number().int().positive(),
  visibility: z.enum(['link', 'invite']).default('link'),
  mode: z.enum(['countdown', 'plan']).default('plan'),
  /** Off unless the owner turns it on (PLN-232 rule 3). */
  includeExamDate: z.boolean().default(false),
  /** Off unless the owner turns it on (PLN-232 rule 3). */
  includeTargets: z.boolean().default(false),
  /** Off unless the owner turns it on (PLN-232 rule 4). */
  allowCopy: z.boolean().default(false),
  /**
   * PLN-233: share into a group instead of by link or invite. Membership is checked in the repo
   * against the group's roster, not taken from the request.
   */
  groupId: z.number().int().positive().nullable().default(null),
})

export type PlanShareListResponse = {
  shares: ReturnType<typeof ownerShareFacts>
  /** The saved weekly plan a new share would point at, or null when nothing is saved yet. */
  planId: number | null
  /** The handle this install answers to, shown so an invite can name the person it is for. */
  handle: string
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const saved = getSavedStudyPlan()
  const body: PlanShareListResponse = {
    shares: ownerShareFacts({ ownerId: principal.actorId }),
    planId: saved?.id ?? null,
    handle: requireOwnerHandle(principal),
  }
  return Response.json(body)
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'sharing.publish')
  const body = await readJson(req, createSchema)
  const result = createPlanShare({
    planId: body.planId,
    actorId: principal.actorId,
    visibility: body.visibility,
    scope: {
      mode: body.mode,
      includeExamDate: body.includeExamDate,
      includeTargets: body.includeTargets,
      allowCopy: body.allowCopy,
    },
    groupId: body.groupId,
  })
  if (!result.ok) {
    if (result.refusal === 'plan-not-found')
      return jsonError(404, 'There is no saved plan to share yet', undefined, 'plan_not_found')
    if (result.refusal === 'not-owner')
      return jsonError(403, 'Only the owner of the plan can share it', undefined, 'not_owner')
    if (result.refusal === 'not-group-member')
      return jsonError(
        403,
        'You can only share a plan to a group you are in',
        undefined,
        'not_group_member',
      )
    return jsonError(409, 'That share could not be created', undefined, result.refusal)
  }
  return Response.json(
    {
      id: result.share.id,
      token: result.token,
      mode: result.share.scope.mode,
      visibility: result.share.visibility,
      createdAt: result.share.createdAt,
    },
    { status: 201 },
  )
})
