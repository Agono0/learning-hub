/**
 * GET /api/auth/sessions?actorId=&currentSessionId= — the signed-in sessions of one person
 * (PRM-353). Newest use first, stale sessions last, the current one marked by id, capped at 50
 * with a note when there are more.
 *
 * There is no sign-in yet, so `actorId` is whatever the client sends: this route reads and writes
 * the rows for that id and enforces nothing. It is not proof of who is asking, and it is not a
 * hosted-isolation boundary. When a sign-in lands, the actor comes from the session, not the query.
 *
 * POST /api/auth/sessions — start a session row (PRM-350). The app has no sign-in yet, so this is the
 * write a sign-in will make; the absolute expiry is fixed here and never moves.
 */
import { z } from 'zod'
import { listSessions } from '@learning-hub/core/auth/index'
import { listUserSessions, startSession } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  currentSessionId: z.string().trim().max(200).optional(),
})

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  kind: z.enum(['browser', 'mobile']),
  deviceLabel: z.string().trim().max(120).default(''),
  region: z.string().trim().max(120).optional(),
  persistent: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  const { actorId, currentSessionId } = readQuery(req, querySchema)
  assertClaim(principal, actorId)
  const rows = listUserSessions(actorId)
  const list = listSessions(rows, currentSessionId ?? null, Date.now())
  return Response.json(list)
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId)
  return Response.json(startSession(body), { status: 201 })
})
