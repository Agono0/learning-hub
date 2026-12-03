/**
 * /api/social/tutor-sessions: schedule a session, confirm it, mark it missed, write a note and end
 * it (spec SOC-1104, SOC-1502). Only the two people in a session can act on it, a note reaches the
 * other side only when shared, and there is no price or rating anywhere.
 */
import { z } from 'zod'
import {
  confirmSession,
  endSession,
  listSessionsFor,
  markSessionMissed,
  saveSessionNote,
  scheduleSession,
  sessionView,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

const alias = z.string().trim().min(1).max(60)
const sessionId = z.string().min(1).max(64)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('schedule'),
    alias,
    tutor: alias,
    learner: alias,
    course: z.string().trim().min(1).max(120),
    topic: z.string().trim().max(200).nullish(),
    startsAt: z.number().int().positive(),
    endsAt: z.number().int().positive(),
  }),
  z.object({ action: z.literal('confirm'), alias, sessionId }),
  z.object({ action: z.literal('missed'), alias, sessionId }),
  z.object({
    action: z.literal('note'),
    alias,
    sessionId,
    text: z.string().max(2000),
    shared: z.boolean().default(false),
  }),
  z.object({
    action: z.literal('end'),
    alias,
    sessionId,
    forSafeguarding: z.boolean().default(false),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  not_party: 403,
  bad_time: 400,
  same_person: 400,
  note_too_long: 400,
  cannot_mark_missed: 409,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `ts_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const who = await callerAlias(req)
  const id = url.searchParams.get('id')
  if (id) {
    const view = sessionView(id, who, Date.now())
    return view
      ? Response.json({ ok: true, session: view })
      : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  }
  return Response.json({ ok: true, sessions: listSessionsFor(who, Date.now()) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  const caller = await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )

  if (body.action === 'schedule') {
    // Only the two people in the session schedule it; the caller is one of them.
    if (caller.alias !== body.tutor && caller.alias !== body.learner) {
      return fail({ code: 'not_party' })
    }
    const res = scheduleSession(
      {
        id: newId(),
        tutor: body.tutor,
        learner: body.learner,
        course: body.course,
        topic: body.topic ?? null,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
      },
      now,
    )
    return res.ok ? Response.json({ ok: true, sessionId: res.id }) : fail(res.error)
  }
  if (body.action === 'confirm') {
    const res = confirmSession(body.sessionId, body.alias, now)
    return res.ok ? Response.json({ ok: true, state: res.state }) : fail(res.error)
  }
  if (body.action === 'missed') {
    const res = markSessionMissed(body.sessionId, body.alias, now)
    return res.ok ? Response.json(res) : fail(res.error)
  }
  if (body.action === 'note') {
    const res = saveSessionNote(body.sessionId, body.alias, body.text, body.shared)
    return res.ok ? Response.json(res) : fail(res.error)
  }
  const res = endSession(body.sessionId, body.alias, body.forSafeguarding)
  return res.ok ? Response.json(res) : fail(res.error)
})
