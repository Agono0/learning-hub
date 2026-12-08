/**
 * /api/api-keys/:id : PATCH changes scopes (this route is session-only, so widening is
 * allowed here and never through a key), POST-style rotation lives at `?rotate=1`, and
 * DELETE revokes. Revocation applies on the next request: nothing caches a key.
 */
import { z } from 'zod'
import * as apiKeysRepo from '@learning-hub/db/repos/api-keys'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'
import { requireSessionPrincipal } from '../_session'

export const access = { public: false, scope: 'actor' } as const

type Ctx = { params: Promise<{ id: string }> }
const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  scopes: z.array(z.string().max(50)).max(50),
})
const rotateSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  // A claim, not a field: the owner is the verified principal. Sent only by callers that
  // still assert it; absent means the route uses the session's actor.
  actorId: z.string().trim().min(1).max(200).optional(),
})

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requireSessionPrincipal(req)
  const { id } = await ctx.params
  const b = await readJson(req, patchSchema)
  // The workspace in the body is the one the row belongs to, so it is also the pin the caller is
  // held to: a member session issued for A may not narrow a key in B (#3458).
  requireSessionPrincipal(req, { workspaceId: b.workspaceId })
  const key = l7Guard(() =>
    apiKeysRepo.setApiKeyScopes(id, b.workspaceId, b.scopes, { interactive: true }),
  )
  if (!key) throw new ApiError(404, 'Key not found')
  return Response.json({ key })
})

/** Rotation: one action that makes the replacement and revokes the old key (rule 9). */
export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requireSessionPrincipal(req)
  const { id } = await ctx.params
  const b = await readJson(req, rotateSchema)
  const principal = requireSessionPrincipal(req, { workspaceId: b.workspaceId })
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, b.actorId)
  const actorId = principal.actorId
  const out = l7Guard(() => apiKeysRepo.rotateApiKey(id, b.workspaceId, actorId))
  if (!out) throw new ApiError(404, 'Key not found')
  return Response.json(out, { status: 201 })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requireSessionPrincipal(req)
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  requireSessionPrincipal(req, { workspaceId })
  if (!apiKeysRepo.revokeApiKey(id, workspaceId)) throw new ApiError(404, 'Key not found')
  return Response.json({ revoked: true })
})
