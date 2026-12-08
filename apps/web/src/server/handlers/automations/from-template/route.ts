/**
 * POST /api/automations/from-template : create a rule from a starter template (AUA-003).
 *
 * The fills are checked against the template's placeholders, then the draft goes through the
 * SAME createRule validation an authored rule gets (rule 3). The created rule starts
 * disabled like any new rule and records the template's id and version for explanation only
 * (rule 8) - it never links back, so a newer template cannot rewrite it.
 *
 * Access (PRM-080, deny by default): a workspace member of body.workspaceId, as the actor.
 * Creating a rule writes, so this is not a public surface.
 */
import { z } from 'zod'
import { instantiateTemplate } from '@learning-hub/core/automations'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'automation.write',
} as const

const postSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  // A claim, not a field: the owner is the verified principal. Sent only by callers that
  // still assert it; absent means the route uses the session's actor.
  actorId: z.string().trim().min(1).max(200).optional(),
  templateId: z.string().trim().min(1).max(100),
  fills: z.record(z.string(), z.string().max(200)).default({}),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.write')
  const body = await readJson(req, postSchema)
  requireSeat(principal, body.workspaceId)
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, body.actorId)
  const actorId = principal.actorId
  const { template, draft } = l7Guard(() => instantiateTemplate(body.templateId, body.fills))
  const rule = l7Guard(() =>
    automationsRepo.createRule({
      workspaceId: body.workspaceId,
      ownerId: actorId,
      draft,
      template: { id: template.id, version: template.version },
      // A template is not the person: a template that reads mail is refused (EML-005 rule 2).
      source: 'template',
    }),
  )
  return Response.json({ rule }, { status: 201 })
})
