/**
 * /api/curriculum/recertification (LMS-137), staff only. GET returns the preview (what a run would
 * re-issue, fail and leave alone, counted without changing anything) and the latest run. POST
 * `run` starts a run, or with a runId handles its next batch of at most 500 certificates; POST
 * `stop` stops a running run between batches. The actor is the verified caller. Nobody else can
 * start, carry on or stop a run, and no body field names an actor.
 */
import { z } from 'zod'
import {
  latestRun,
  previewRecertification,
  runRecertificationBatch,
  startRecertification,
  stopRecertification,
} from '@learning-hub/db/repos/recertification'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = { public: false, scope: 'actor', capability: 'courses.staff' } as const

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('run'),
      runId: z.number().int().positive().optional(),
      courseId: z.number().int().positive().optional(),
    })
    .strict(),
  z.object({ action: z.literal('stop'), runId: z.number().int().positive() }).strict(),
])

const STATUS: Record<string, number> = {
  unknown_run: 404,
  already_running: 409,
  not_running: 409,
  nothing_to_do: 409,
}

/**
 * Install-level staff, and install-level on purpose (#7580). Nothing in this route's requests names
 * a course - the run covers every course - so there is no course to scope the gate to. Asking the
 * caller for a course here would let them pick the course that authorises an operation that then
 * runs install-wide, which is worse than an honest install-level gate. A course-scoped
 * recertification would be a different route, with a course in its body.
 */
async function staffActor(req: Request) {
  const actor = await courseActor(req, 'courses.staff')
  if (actor.role !== 'publisher') {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  return actor
}

export const GET = withRoute(async (req: Request) => {
  const actor = await staffActor(req)
  const q = new URL(req.url).searchParams
  if (q.has('userId') || q.has('actorId')) {
    throw new ApiError(403, 'The caller is always you', undefined, 'actor_mismatch')
  }
  const raw = q.get('courseId')
  const courseId = raw === null ? null : Number(raw)
  if (courseId !== null && (!Number.isInteger(courseId) || courseId <= 0)) {
    return Response.json({ ok: false, error: 'bad courseId' }, { status: 400 })
  }
  if (courseId !== null) requireCourseStanding(actor, courseId)
  return Response.json({
    ok: true,
    preview: previewRecertification(courseId),
    run: latestRun(),
  })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await staffActor(req)
  const body = await readJson(req, bodySchema)
  // A run started by id is the course's own run; a run started here names its course.
  if (body.courseId !== undefined) requireCourseStanding(actor, body.courseId)
  const who = { id: actor.actorId, role: actor.role }
  let res
  if (body.action === 'stop') {
    res = stopRecertification(body.runId, who)
  } else if (body.runId !== undefined) {
    res = runRecertificationBatch(body.runId, who)
  } else {
    const started = startRecertification(body.courseId ?? null, who)
    res = started.ok ? runRecertificationBatch(started.value.id, who) : started
  }
  if (res.ok) return Response.json({ ok: true, run: res.value })
  return Response.json(
    {
      ok: false,
      error: res.error.code,
      ...('runId' in res.error ? { runId: res.error.runId } : {}),
    },
    { status: STATUS[res.error.code] ?? 400 },
  )
})
