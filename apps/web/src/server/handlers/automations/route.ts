/**
 * /api/automations?workspaceId= : GET lists a workspace's rules, POST creates one.
 *
 * A new rule is always created disabled, so its author can run a dry run first
 * (AUE-009 rule 1). The draft is checked by core (`validateRule`, the trigger catalog and
 * the closed action list) before anything is stored; a bad draft is a 422 with a code.
 */
import { z } from 'zod'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'
import { l7Guard } from '../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['automation.read', 'automation.write'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const postSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  // A claim, not a field: the owner is the verified principal. Sent only by callers that
  // still assert it; absent means the route uses the session's actor.
  actorId: z.string().trim().min(1).max(200).optional(),
  rule: z.unknown(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.read')
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  return Response.json({ rules: automationsRepo.listRules(workspaceId) })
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
  const rule = l7Guard(() =>
    automationsRepo.createRule({
      workspaceId: body.workspaceId,
      ownerId: actorId,
      draft: body.rule,
    }),
  )
  return Response.json({ rule }, { status: 201 })
})
