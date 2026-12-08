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
import { withAccess } from '@/server/route-access'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { notFound, routeId, type IdContext } from '../../../_shared'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  visibility: 'workspace' as const,
  // Reading a bank you are enrolled in is read; pinning a version to a course is staff.
  capability: { default: 'courses.staff', GET: 'content.read' },
}

const pinSchema = z.object({
  bankId: z.number().int().positive(),
  version: z.number().int().positive().optional(),
})

function view(courseId: number) {
  const pin = courseBankPin(courseId)
  if (!pin) return null
  const bank = getBank(pin.bankId)
  const frozen = examItemsForCourse(courseId)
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

export const GET = withRoute(withAccess(access, async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  await courseActor(req, 'content.read')
  if (!id) return notFound('course')
  return Response.json({ ok: true, pin: view(id) })
}))

export const POST = withRoute(withAccess(access, async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  const body = await readCourseJson(req, pinSchema, 'courses.staff')
  const actor = await courseActor(req, 'courses.staff')
  if (!id) return notFound('course')
  if (actor.role === 'learner') {
    throw new ApiError(403, 'Course staff only', undefined, 'staff_only')
  }
  const res = pinCourseBank({
    courseId: id,
    bankId: body.bankId,
    version: body.version,
    by: actor.actorId,
  })
  if (!res.ok) throw new ApiError(404, 'Not found', undefined, res.error.code)
  return Response.json({ ok: true, pin: view(id) })
}))

export const DELETE = withRoute(withAccess(access, async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  const actor = await courseActor(req, 'courses.staff')
  if (!id) return notFound('course')
  if (actor.role === 'learner') {
    throw new ApiError(403, 'Course staff only', undefined, 'staff_only')
  }
  unpinCourseBank(id)
  return Response.json({ ok: true, pin: view(id) })
}))
