/**
 * /api/resurface — Resurface: the learner's excerpts and the day's queue, on the server.
 *
 * GET returns the stored record and its revision (`state: null, revision: 0` before the first save).
 * PUT `{ state, baseRevision }` stores it when `baseRevision` is still the stored revision and
 * answers 409 `revision_conflict` with the stored record when it is not. The record belongs to
 * `principal.actorId`; the body never says whose it is.
 */
import { parseResurface } from '@learning-hub/core/study-sync/resurface-state'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { readStudyState, writeStudyState } from '@/server/study-state'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)
  return readStudyState(principal.actorId, 'resurface', parseResurface)
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)
  return writeStudyState(req, principal.actorId, 'resurface', parseResurface)
})
