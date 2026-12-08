/**
 * /api/api-keys?workspaceId= : GET lists keys (prefix, label, scopes, last use; never the
 * value or hash), POST creates one and returns the value ONCE (PAPI-002).
 *
 * This route is the "interactive session" surface: it has no key authentication path at
 * all, so a key cannot mint another key (rule 8). `requireSessionPrincipal` is what makes that
 * true; `requirePrincipal` alone accepted a bearer key.
 */
import { z } from 'zod'
import * as apiKeysRepo from '@learning-hub/db/repos/api-keys'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim } from '@/lib/auth'
import { l7Guard } from '../l7-errors'
import { requireSessionPrincipal } from './_session'

export const access = { public: false, scope: 'actor' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const postSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  // A claim, not a field: the owner is the verified principal. Sent only by callers that
  // still assert it; absent means the route uses the session's actor.
  actorId: z.string().trim().min(1).max(200).optional(),
  label: z.string().max(200),
  scopes: z.array(z.string().max(50)).max(50),
  expiresAt: z.number().int().positive().nullable().optional(),
})

export const GET = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requireSessionPrincipal(req)
  // Read the workspace first and hold the caller to it: a member session is pinned to the
  // workspace it was issued for, and a route that takes the id from the query without comparing
  // it would list another workspace's keys to that session (#3458).
  const { workspaceId } = readQuery(req, querySchema)
  requireSessionPrincipal(req, { workspaceId })
  return Response.json({ keys: apiKeysRepo.listApiKeys(workspaceId) })
})

export const POST = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requireSessionPrincipal(req)
  const b = await readJson(req, postSchema)
  const principal = requireSessionPrincipal(req, { workspaceId: b.workspaceId })
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, b.actorId)
  const actorId = principal.actorId
  const out = l7Guard(() =>
    apiKeysRepo.createApiKey({
      workspaceId: b.workspaceId,
      principalId: actorId,
      label: b.label,
      scopes: b.scopes,
      expiresAt: b.expiresAt ?? null,
    }),
  )
  return Response.json(out, { status: 201 })
})
