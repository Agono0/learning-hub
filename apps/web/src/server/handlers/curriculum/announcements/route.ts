/**
 * Announcements to a whole course (LMS-192, LMS-193). GET lists the live announcements of one
 * course for anyone signed in, and adds the recipient count and delivery counts for course staff.
 * POST posts, re-sends or withdraws one and is course staff only; `level` is a learner's own setting
 * for the course (LMS-194, LMS-196, LMS-198, LMS-199). The author is the verified caller, never a field.
 */
import { z } from 'zod'
import {
  announcementDeliveryCounts,
  announcementRecipients,
  getCourseNotificationLevel,
  listAnnouncements,
  postAnnouncement,
  resendAnnouncement,
  setCourseNotificationLevel,
  withdrawAnnouncement,
} from '@learning-hub/db/repos/announcements'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isCourseStaff } from '@/server/classroom'
import { COURSE_STAFF_CAPABILITY, courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('post'),
    courseId: z.number().int().positive(),
    title: z.string(),
    body: z.string(),
    important: z.boolean().optional(),
    correctsId: z.number().int().positive().optional(),
    /** `Date#getTimezoneOffset()` of the person posting, so held times use a real day. */
    tzOffsetMinutes: z.number().int().min(-840).max(840).optional(),
  }),
  z.object({ action: z.literal('withdraw'), id: z.number().int().positive() }),
  z.object({
    action: z.literal('resend'),
    id: z.number().int().positive(),
    tzOffsetMinutes: z.number().int().min(-840).max(840).optional(),
  }),
  /** A learner sets their own level. The learner is the verified caller, never a field. */
  z.object({
    action: z.literal('level'),
    courseId: z.number().int().positive(),
    level: z.string().max(20),
  }),
])

const STATUS: Record<string, number> = {
  unknown_course: 404,
  not_found: 404,
  no_recipients: 409,
  window_closed: 409,
  bad_level: 400,
  bad_correction: 400,
  not_allowed: 403,
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const actor = await courseActor(req, 'content.read')
  const raw = new URL(req.url).searchParams.get('courseId')
  const courseId = Number(raw)
  if (raw === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, courseId)
  const staff = isCourseStaff(actor, courseId)
  const announcements = listAnnouncements(courseId)
  return Response.json({
    ok: true,
    staff,
    announcements,
    recipients: staff ? announcementRecipients(courseId) : null,
    // The caller's own level. A teacher is never given anyone else's (LMS-198 rule 6).
    level: getCourseNotificationLevel(courseId, actor.actorId),
    // Delivery counts, for staff only, and only as delivery (LMS-199).
    delivery: staff
      ? Object.fromEntries(announcements.map((a) => [a.id, announcementDeliveryCounts(a.id)]))
      : null,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const body = await readJson(req, bodySchema)
  const actor = await courseActor(req, 'content.read')
  if ('courseId' in body) requireCourseStanding(actor, body.courseId)
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  if (body.action === 'level') {
    const res = setCourseNotificationLevel({
      courseId: body.courseId,
      userId: actor.actorId,
      level: body.level,
    })
    return res.ok ? Response.json({ ok: true, level: res.level }) : fail(res.error)
  }
  // The notification level above is the caller's own row and stays open to a key; posting,
  // resending and withdrawing are staff work, so a key has to hold the capability itself.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  if (!isCourseStaff(actor, body.courseId)) {
    throw new ApiError(403, 'Only course staff may post', undefined, 'staff_only')
  }
  if (body.action === 'post') {
    const res = postAnnouncement(
      {
        courseId: body.courseId,
        authorId: actor.actorId,
        title: body.title,
        body: body.body,
        important: body.important,
        correctsId: body.correctsId,
      },
      undefined,
      undefined,
      { tzOffsetMinutes: body.tzOffsetMinutes },
    )
    return res.ok ? Response.json({ ok: true, announcement: res.announcement }) : fail(res.error)
  }
  if (body.action === 'resend') {
    const res = resendAnnouncement(body.id, undefined, undefined, {
      tzOffsetMinutes: body.tzOffsetMinutes,
    })
    return res.ok
      ? Response.json({ ok: true, sendNo: res.sendNo, recipients: res.recipients })
      : fail(res.error)
  }
  const res = withdrawAnnouncement(body.id)
  return res.ok ? Response.json({ ok: true }) : fail(res.error)
})
