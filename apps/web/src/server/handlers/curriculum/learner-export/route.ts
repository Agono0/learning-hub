/**
 * /api/curriculum/learner-export (LMS-203, LMS-204). GET states the format and what the file
 * leaves out, so the screen can say so before anything runs. POST builds the signed-in learner's
 * own export and returns it as Markdown text with a file name. The learner is always the verified
 * caller: the body takes nothing, a body field or a `userId` or `learnerId` query is refused, and
 * the export is a copy that changes no record.
 */
import { z } from 'zod'
import { EXPORT_COPY_NOTE, EXPORT_EXCLUSIONS, EXPORT_FORMAT_NOTE } from '@learning-hub/core/courses'
import { exportLearnerRecord } from '@learning-hub/db/repos/learner-export'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'

const bodySchema = z.object({}).strict()

function refuseClaimedLearner(req: Request) {
  const q = new URL(req.url).searchParams
  if (q.has('userId') || q.has('learnerId') || q.has('actorId')) {
    throw new ApiError(403, 'The export is always your own', undefined, 'actor_mismatch')
  }
}

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  refuseClaimedLearner(req)
  return Response.json({
    ok: true,
    format: EXPORT_FORMAT_NOTE,
    copyNote: EXPORT_COPY_NOTE,
    excludes: EXPORT_EXCLUSIONS,
  })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.delete')
  refuseClaimedLearner(req)
  await readJson(req, bodySchema)
  const result = exportLearnerRecord(actor.actorId)
  return Response.json({ ok: true, ...result })
})
