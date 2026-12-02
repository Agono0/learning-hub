/**
 * /api/social/tutors: state your availability, edit your windows, find a tutor for a course, and
 * decline a learner (spec SOC-1101 to 1103). A learner sees a name and a time; nothing here stores
 * or returns a rating, a price or a rank.
 */
import { z } from 'zod'
import {
  addTutorWindow,
  findTutors,
  getTutorProfile,
  blockLearner,
  blockedLearners,
  recordTutorDecline,
  removeTutorWindow,
  resumeTutoring,
  saveTutorProfile,
  stopTutoring,
  unblockLearner,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

const alias = z.string().trim().min(1).max(60)
const course = z.string().trim().min(1).max(120)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('profile'),
    alias,
    zone: z.string().trim().min(1).max(64),
    paused: z.boolean(),
    courses: z.array(course).max(30),
    taughtBefore: z.array(course).max(30),
  }),
  z.object({
    action: z.literal('window-add'),
    alias,
    weekday: z.number().int().min(0).max(6),
    startMin: z.number().int().min(0).max(1440),
    endMin: z.number().int().min(0).max(1440),
  }),
  z.object({ action: z.literal('window-remove'), alias, windowId: z.string().min(1).max(64) }),
  z.object({
    action: z.literal('find'),
    alias,
    courseId: course,
    topic: z.string().trim().max(200).optional(),
  }),
  z.object({ action: z.literal('decline'), alias, learner: alias }),
  z.object({ action: z.literal('stop'), alias }),
  z.object({ action: z.literal('resume'), alias }),
  z.object({ action: z.literal('block'), alias, learner: alias }),
  z.object({ action: z.literal('unblock'), alias, learner: alias }),
])

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `tw_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const who = await callerAlias(req)
  return Response.json({ ok: true, profile: getTutorProfile(who) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: unknown, status: number) =>
    Response.json(
      { ok: false, error: (error as { code?: string }).code ?? 'failed', detail: error },
      { status },
    )

  if (body.action === 'profile') {
    const res = saveTutorProfile({
      alias: body.alias,
      zone: body.zone,
      paused: body.paused,
      courses: body.courses,
      taughtBefore: body.taughtBefore,
      now,
    })
    if (!res.ok) return fail(res.error, 400)
    return Response.json({ ok: true, profile: getTutorProfile(body.alias) })
  }

  if (body.action === 'window-add') {
    const res = addTutorWindow({
      id: newId(),
      alias: body.alias,
      weekday: body.weekday,
      startMin: body.startMin,
      endMin: body.endMin,
    })
    if (!res.ok) {
      const status = res.error.code === 'no_profile' || res.error.code === 'too_many' ? 409 : 400
      return fail(res.error, status)
    }
    return Response.json({ ok: true, profile: getTutorProfile(body.alias) })
  }

  if (body.action === 'window-remove') {
    const gone = removeTutorWindow(body.windowId, body.alias)
    if (!gone) return fail({ code: 'not_found' }, 404)
    return Response.json({ ok: true, profile: getTutorProfile(body.alias) })
  }

  if (body.action === 'stop') {
    const res = stopTutoring({ tutor: body.alias, now })
    if (!res.ok) return fail(res.error, 409)
    return Response.json({
      ok: true,
      declinedCount: res.declinedCount,
      notifiedCount: res.notifiedCount,
      profile: getTutorProfile(body.alias),
    })
  }

  if (body.action === 'resume') {
    const res = resumeTutoring({ tutor: body.alias, now })
    if (!res.ok) return fail(res.error, res.error.code === 'no_windows' ? 409 : 400)
    return Response.json({ ok: true, profile: getTutorProfile(body.alias) })
  }

  if (body.action === 'block') {
    const res = blockLearner({ tutor: body.alias, learner: body.learner, now })
    if (!res.ok) return fail(res.error, 400)
    return Response.json({ ok: true, blocked: blockedLearners(body.alias) })
  }

  if (body.action === 'unblock') {
    const res = unblockLearner({ tutor: body.alias, learner: body.learner })
    return Response.json({ ok: true, removed: res.removed, blocked: blockedLearners(body.alias) })
  }

  if (body.action === 'decline') {
    recordTutorDecline(body.alias, body.learner)
    return Response.json({ ok: true })
  }

  const match = findTutors(
    {
      learnerId: body.alias,
      courseId: body.courseId,
      ...(body.topic ? { topic: body.topic } : {}),
    },
    now,
  )
  return Response.json({ ok: true, shown: match.shown, others: match.others })
})
