/**
 * /api/automation-notices (spec 14.108 AFN-001): the owner's open failing-rule notices.
 * GET lists them; POST dismisses one. A notice carries a rule, an error class and an action
 * type, never a response body or an action payload.
 */
import { z } from 'zod'
import * as automationHealthRepo from '@learning-hub/db/repos/automation-health'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const getSchema = z.object({ ownerId: z.string().trim().min(1).max(200).optional() })
const postSchema = z.object({
  id: z.string().trim().min(1).max(200),
  ownerId: z.string().trim().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { ownerId: claimed } = readQuery(req, getSchema)
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, claimed)
  const ownerId = principal.actorId
  return Response.json({ notices: automationHealthRepo.listNotices(ownerId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const { id, ownerId: claimed } = await readJson(req, postSchema)
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, claimed)
  const ownerId = principal.actorId
  return Response.json({ dismissed: automationHealthRepo.dismissNotice(id, ownerId) })
})
