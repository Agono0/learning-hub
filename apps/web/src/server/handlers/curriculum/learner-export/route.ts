/**
 * /api/curriculum/learner-export (LMS-203, LMS-204). GET states the format and what the file
 * leaves out, so the screen can say so before anything runs. POST builds the signed-in learner's
 * own export and returns it as Markdown text with a file name. The learner is always the verified
 * caller: the body takes nothing, a body field or a `userId` or `learnerId` query is refused, and
 * the export is a copy that changes no record.
 *
 * A session, and no capability (the bound the learner record took, 2026-12-08). What the route
 * hands back is the caller's own record as a file: `exportLearnerRecord` takes only their actor id,
 * and no capability can say whose export this is. `content.read` on GET named nothing about that,
 * and `content.delete` on POST was worse - it is a capability no scope can give a key, so keys were
 * refused there by accident rather than by a rule. A key is refused on both methods now, and the
 * refusal says why. A member session still exports their own, because the session is what names
 * the person; that is the one widening here, and it is the same bound stated the other way round.
 */
import { z } from 'zod'
import { EXPORT_COPY_NOTE, EXPORT_EXCLUSIONS, EXPORT_FORMAT_NOTE } from '@learning-hub/core/courses'
import { exportLearnerRecord } from '@learning-hub/db/repos/learner-export'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor' } as const

/** What a key is told here, in one sentence, so it does not go looking for a scope. */
const KEY_REFUSAL =
  "A learner's export is their own record. Use a signed-in session; no key scope reaches one."

const bodySchema = z.object({}).strict()

function refuseClaimedLearner(req: Request) {
  const q = new URL(req.url).searchParams
  if (q.has('userId') || q.has('learnerId') || q.has('actorId')) {
    throw new ApiError(403, 'The export is always your own', undefined, 'actor_mismatch')
  }
}

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, { allowMember: true, message: KEY_REFUSAL })
  refuseClaimedLearner(req)
  return Response.json({
    ok: true,
    format: EXPORT_FORMAT_NOTE,
    copyNote: EXPORT_COPY_NOTE,
    excludes: EXPORT_EXCLUSIONS,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { allowMember: true, message: KEY_REFUSAL })
  refuseClaimedLearner(req)
  await readJson(req, bodySchema)
  const result = exportLearnerRecord(principal.actorId)
  return Response.json({ ok: true, ...result })
})
