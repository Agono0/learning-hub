/**
 * Announcements to a whole course (LMS-192, LMS-193). GET lists the live announcements of one
 * course for anyone signed in, and adds the recipient count for course staff. POST posts or
 * withdraws one and is course staff only. The author is the verified caller, never a field.
 */
import { z } from 'zod'
import {
  announcementRecipients,
  listAnnouncements,
  postAnnouncement,
  withdrawAnnouncement,
} from '@learning-hub/db/repos/announcements'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('post'),
    courseId: z.number().int().positive(),
    title: z.string(),
    body: z.string(),
  }),
  z.object({ action: z.literal('withdraw'), id: z.number().int().positive() }),
])

const STATUS: Record<string, number> = {
  unknown_course: 404,
  not_found: 404,
  no_recipients: 409,
  not_allowed: 403,
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const actor = await courseActor(req)
  const raw = new URL(req.url).searchParams.get('courseId')
  const courseId = Number(raw)
  if (raw === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const staff = actor.role === 'publisher'
  return Response.json({
    ok: true,
    staff,
    announcements: listAnnouncements(courseId),
    recipients: staff ? announcementRecipients(courseId) : null,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const actor = await courseActor(req)
  if (actor.role !== 'publisher') {
    throw new ApiError(403, 'Only course staff may post', undefined, 'staff_only')
  }
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  if (body.action === 'post') {
    const res = postAnnouncement({
      courseId: body.courseId,
      authorId: actor.actorId,
      title: body.title,
      body: body.body,
    })
    return res.ok ? Response.json({ ok: true, announcement: res.announcement }) : fail(res.error)
  }
  const res = withdrawAnnouncement(body.id)
  return res.ok ? Response.json({ ok: true }) : fail(res.error)
})
