/**
 * /api/study-plan/shares — the sharing screen's list and its create (19.14, PLN-230 to PLN-237).
 *
 * GET   → every share on the saved plan, active first, each with what the owner may learn about it
 *         (`ownerFacts`: the handles that accepted and a copy total; there is no view count to
 *         report, and the shape has nowhere to put one). It also carries the scope preview for the
 *         default settings, so the screen can say what a link would show before one exists
 *         (PLN-230 rule 1).
 * POST  → create a share. The token is generated here, from 24 random bytes, and only its hash is
 *         stored: the token comes back once, in this response, and cannot be read again.
 *
 * The saved plan store is one row per install, so the plan id comes from it rather than from the
 * path. Nothing here reads a viewer: a share is private until it is created (PLN-230 rule 8).
 */
import { randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  DEFAULT_SCOPE,
  createShare,
  describeScope,
  listSharesForPlan,
  newShareToken,
  ownerFacts,
} from '@learning-hub/core/share/plan-share'
import { getSavedStudyPlan, insertPlanShare, listPlanInvites, listPlanShares } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { refusalResponse, shareView } from '@/server/handlers/study-plan/shares/_shared'

const createSchema = z
  .object({
    visibility: z.enum(['link', 'invite']).default('link'),
    mode: z.enum(['countdown', 'plan']).default('plan'),
    includeExamDate: z.boolean().default(false),
    includeTargets: z.boolean().default(false),
    allowCopy: z.boolean().default(false),
  })
  .strict()

/** GET /api/study-plan/shares — the owner's view of every share on the saved plan. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const saved = getSavedStudyPlan()
  if (!saved) return errorJson({ error: 'no-study-plan', code: 'no-study-plan' }, 404)
  const shares = listSharesForPlan(listPlanShares({ planId: saved.id }), String(saved.id))
  const invites = listPlanInvites(shares.map((s) => s.id))
  return Response.json({
    planId: String(saved.id),
    shares: shares.map((s) => ({ ...shareView(s), facts: ownerFacts(s, invites, []) })),
    invites: invites.map((i) => ({
      id: i.id,
      shareId: i.shareId,
      recipientHandle: i.recipientHandle,
      state: i.state,
      expiresAt: i.expiresAt,
      acceptedAt: i.acceptedAt,
    })),
    scopePreview: describeScope(DEFAULT_SCOPE),
  })
})

/** POST /api/study-plan/shares — 201 with the share and the one-time token. */
export const POST = withRoute(async (req: Request) => {
  const { actorId } = requirePrincipal(req)
  const body = await readJson(req, createSchema)
  const saved = getSavedStudyPlan()
  if (!saved) return errorJson({ error: 'no-study-plan', code: 'no-study-plan' }, 404)

  const token = newShareToken(new Uint8Array(randomBytes(24)))
  const result = createShare(listPlanShares({ planId: saved.id }), {
    id: randomUUID(),
    planId: String(saved.id),
    // The saved plan row carries no owner column: on this install the person who saved it is its
    // owner, and the session's actor is that person.
    planOwnerId: actorId,
    actorId,
    visibility: body.visibility,
    groupId: null,
    scope: {
      mode: body.mode,
      includeExamDate: body.includeExamDate,
      includeTargets: body.includeTargets,
      allowCopy: body.allowCopy,
    },
    token,
    now: Date.now(),
  })
  if (!result.ok) return refusalResponse(result.refusal)
  insertPlanShare(result.share)
  return Response.json(
    { share: shareView(result.share), token, scope: describeScope(result.share.scope) },
    { status: 201 },
  )
})
