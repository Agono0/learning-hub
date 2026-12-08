/**
 * /api/curriculum/banks — the question banks one author owns (spec 20.21, LMS-210).
 *
 * GET  → { ok, banks }  the caller's own banks, each with its version, item count and the courses
 *        that read it. A bank is owned (rule 7): someone else's bank is never in this list.
 * POST { title, description? } → { ok, bank }  a new bank at version 1.
 *
 * The author is the verified caller (`requirePrincipal`), never a field of the request: an
 * `ownerId` in the body is a claim and is refused. Authoring a bank needs course staff.
 */
import { z } from 'zod'
import { createBank, listBanks } from '@learning-hub/db/repos/question-banks'
import { ApiError, withRoute } from '@/lib/api'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { writeScope } from '@/server/write-scope'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'courses.staff' } as const

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'courses.staff')
  return Response.json({ ok: true, banks: listBanks(writeScope(actor.principal), actor.actorId) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, createSchema, 'courses.staff')
  const actor = await courseActor(req, 'courses.staff')
  // A capability question, and it stays one (#7580). A question bank belongs to a workspace, not to
  // a course: there is no course in this request to name, so `isCourseStaff` has nothing to answer
  // about. The capability is the right gate here; where a course IS named, the course is.
  if (actor.role === 'learner') {
    throw new ApiError(403, 'Course staff only', undefined, 'staff_only')
  }
  const bank = createBank(writeScope(actor.principal), {
    ownerId: actor.actorId,
    title: body.title,
    description: body.description ?? null,
  })
  return Response.json({ ok: true, bank }, { status: 201 })
})
