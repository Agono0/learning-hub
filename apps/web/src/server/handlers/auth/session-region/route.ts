/**
 * GET /api/auth/session-region?sessionId= — the region this session last ran in, the check waiting
 * for an answer, and the checks it has raised (PRM-352).
 *
 * POST /api/auth/session-region — report where a request came from. The reply says whether the
 * person is asked to confirm, and with which reason.
 */
import { z } from 'zod'
import {
  getSessionRegion,
  listRegionChallenges,
  noteSessionRegion,
  openRegionChallenge,
} from '@learning-hub/db/repos/session-regions'
import { CHALLENGE_MINUTES, REGION_KEEP_DAYS } from '@learning-hub/core/auth/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOwner } from '@/server/session-claim'

export const access = { public: false, scope: 'actor' } as const

const querySchema = z.object({ sessionId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  city: z.string().trim().max(120).optional(),
  region: z.string().trim().max(120).optional(),
  country: z.string().trim().min(1).max(120),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const { sessionId } = readQuery(req, querySchema)
  requireSessionOwner(principal, sessionId)
  return Response.json({
    region: getSessionRegion(sessionId),
    open: openRegionChallenge(sessionId),
    challenges: listRegionChallenges(sessionId),
    keepDays: REGION_KEEP_DAYS,
    waitMinutes: CHALLENGE_MINUTES,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const body = await readJson(req, bodySchema)
  // The region history is what the unfamiliar-location challenge is decided on, so a caller writes
  // it only for a session it holds.
  requireSessionOwner(principal, body.sessionId)
  return Response.json(noteSessionRegion(body))
})
