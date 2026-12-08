/**
 * /api/curriculum/courses/:id/bank — the bank version one course reads (LMS-210 rule 4).
 *
 * GET    → { ok, pin }  the bank the course reads, at which version, whether that is the bank's
 *          current version, how many items that version holds, and every other course reading it.
 * POST { bankId, version? }  pin the course to a bank version (the current one when none is given).
 * DELETE  unpin: the exam falls back to the questions in the course document.
 *
 * Reading is open to any signed-in caller (a learner may see which bank their exam comes from); a
 * change needs course staff. The actor is the verified caller, never a body field.
 *
 * Open reading covers the bank the course reads, not who owns it: `ownerId` is another account and
 * `reach` is the other courses reading the same bank, so a caller who is neither course staff nor
 * enrolled in this course gets the bank id and its title and nothing else.
 */
import { z } from 'zod'
import {
  courseBankPin,
  examItemsForCourse,
  getBank,
  pinCourseBank,
  unpinCourseBank,
} from '@learning-hub/db/repos/question-banks'
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds } from '@/lib/auth'
import { enrolmentOf } from '@learning-hub/db/repos/enrollments'
import { isCourseStaff } from '@/server/classroom'
import { requireCourseStanding } from '@/server/course-scope'
import { COURSE_STAFF_CAPABILITY, courseActor, readCourseJson } from '@/server/curriculum-identity'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { writeScope } from '@/server/write-scope'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  public: false,
  scope: 'actor',
  // #7580: pinning a course's bank is course staff work, and course staff is a seat on the course,
  // not the install-wide capability. The route asks `isCourseStaff` below; the declaration says
  // what it needs to reach that question.
  capabilities: ['content.read'],
} as const

const pinSchema = z.object({
  bankId: z.number().int().positive(),
  version: z.number().int().positive().optional(),
})

function view(courseId: number, actor: Awaited<ReturnType<typeof courseActor>>) {
  const pin = courseBankPin(writeScope(actor.principal), courseId)
  if (!pin) return null
  const bank = getBank(writeScope(actor.principal), pin.bankId)
  const frozen = examItemsForCourse(writeScope(actor.principal), courseId)
  if (!bank) return null
  return {
    bankId: pin.bankId,
    title: bank.title,
    ownerId: bank.ownerId,
    pinnedVersion: pin.pinnedVersion,
    currentVersion: bank.version,
    behind: pin.pinnedVersion < bank.version,
    itemCount: frozen?.items.length ?? 0,
    reach: bank.reach,
    versions: bank.versions.map((v) => v.version),
  }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  const actor = await courseActor(req, 'content.read')
  if (!id) return notFound('course')
  const pin = view(id, actor)
  if (!pin) return Response.json({ ok: true, pin })
  // Staff see the whole view, and so does a learner enrolled in this course. Anyone else - a member
  // of the workspace who is not on this course - gets the bank and its title, which is what "a
  // learner may see which bank their exam comes from" means, and not `ownerId` or `reach`.
  const enrolled =
    isCourseStaff(actor, id) || enrolmentOf(id, actor.actorId)?.state === 'active'
  return Response.json({
    ok: true,
    pin: enrolled ? pin : { bankId: pin.bankId, title: pin.title },
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  const body = await readCourseJson(req, pinSchema, 'content.read')
  const actor = await courseActor(req, 'content.read')
  // A key is not a person on the roster: #7580 asks this route the course question, and a key
  // minted by a rostered teacher would inherit that role from its owner. `classroomStaff` has held a
  // key to this capability since it was written (server/classroom.ts); these routes ask it here too.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  if (!id) return notFound('course')
  // #7580: the gate names the course. `actor.role === 'learner'` answered for a capability the
  // caller happened to hold, so a rostered teacher of this course was refused and a capability
  // holder who does not teach it was not.
  requireCourseStanding(actor, id)
  if (!isCourseStaff(actor, id)) {
    throw new ApiError(403, 'Course staff only', undefined, 'staff_only')
  }
  const res = pinCourseBank(writeScope(actor.principal), {
    courseId: id,
    bankId: body.bankId,
    version: body.version,
    by: actor.actorId,
  })
  if (!res.ok) throw new ApiError(404, 'Not found', undefined, res.error.code)
  return Response.json({ ok: true, pin: view(id, actor) })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  const actor = await courseActor(req, 'content.read')
  // A key is not a person on the roster: #7580 asks this route the course question, and a key
  // minted by a rostered teacher would inherit that role from its owner. `classroomStaff` has held a
  // key to this capability since it was written (server/classroom.ts); these routes ask it here too.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  if (!id) return notFound('course')
  requireCourseStanding(actor, id)
  if (!isCourseStaff(actor, id)) {
    throw new ApiError(403, 'Course staff only', undefined, 'staff_only')
  }
  unpinCourseBank(writeScope(actor.principal), id)
  return Response.json({ ok: true, pin: view(id, actor) })
})
