/**
 * The read and the compare-and-set write behind /api/chunks and /api/resurface.
 *
 * Both routes are the same shape: a learner has one record per surface, a read returns it with its
 * revision, and a write names the revision it was made from. Each route calls `requirePrincipal`
 * itself and hands this file the learner's `principal.actorId`; nothing in here reads who is asking.
 *
 * A write from a stale revision is not an error to hide: it answers 409 `revision_conflict` with the
 * stored record, which is what the device reconciles against.
 */
import { z } from 'zod'
import {
  getStudyState,
  putStudyState,
  type StudySurface,
} from '@learning-hub/db/repos/learner-study-state'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { ApiError, readJson } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

/** Largest stored record. A plan is text; a megabyte is far past any real one. */
export const STUDY_STATE_MAX_BYTES = 1_000_000

const putEnvelope = z.object({
  /** The revision this device last saw. 0 means "I have never saved this to the server". */
  baseRevision: z.number().int().min(0),
  state: z.unknown(),
})

export interface StudyStateBody<T> {
  /** Whose record this is (the caller's own id), so a device can tell its cache belongs to someone else. */
  learnerId: string
  state: T | null
  revision: number
  updatedAt: string | null
}

/**
 * The caller, for a route whose record is the caller's own. Any signed-in learner (owner or member)
 * may read and write the record keyed by their own `actorId`; an anonymous caller is refused 401.
 * A member holds no capabilities, so none is asked of a session. A key must hold `study.state`, and
 * no scope in `SCOPE_CAPABILITIES` (`packages/core/src/publicapi/scopes.ts:86-106`) translates to one,
 * so as that table stands every key is refused here whatever its scopes. Widening that table is a
 * product decision, not a cleanup: a scope widens every key minted with it.
 */
export function requireLearner(req: Request) {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)
  return principal
}

export function readStudyState<T>(
  actorId: string,
  surface: StudySurface,
  parse: (raw: unknown) => T | null,
): Response {
  const row = getStudyState(actorId, surface)
  const body: StudyStateBody<T> = {
    learnerId: actorId,
    state: row.state === null ? null : parse(row.state),
    revision: row.revision,
    updatedAt: row.updatedAt,
  }
  return Response.json(body)
}

export async function writeStudyState<T>(
  req: Request,
  actorId: string,
  surface: StudySurface,
  parse: (raw: unknown) => T | null,
): Promise<Response> {
  const body = await readJson(req, putEnvelope, { maxBytes: STUDY_STATE_MAX_BYTES + 1024 })
  const state = parse(body.state)
  if (state === null) {
    throw new ApiError(400, 'That is not a valid saved state', undefined, 'invalid_state')
  }
  const json = JSON.stringify(state)
  if (new TextEncoder().encode(json).length > STUDY_STATE_MAX_BYTES) {
    throw new ApiError(413, 'That saved state is too large', undefined, 'state_too_large')
  }
  const result = putStudyState(actorId, surface, json, body.baseRevision)
  if (!result.ok) {
    const current = result.current
    throw new ApiError(
      409,
      'Another device saved a newer version',
      {
        learnerId: actorId,
        state: current.state === null ? null : parse(current.state),
        revision: current.revision,
        updatedAt: current.updatedAt,
      },
      'revision_conflict',
    )
  }
  const out: StudyStateBody<T> = {
    learnerId: actorId,
    state,
    revision: result.row.revision,
    updatedAt: result.row.updatedAt,
  }
  return Response.json(out)
}
