/**
 * /api/social/tutor-sessions: schedule a session, confirm it, mark it missed, write a note and end
 * it (spec SOC-1104, SOC-1502). Only the two people in a session can act on it, a note reaches the
 * other side only when shared, and there is no price or rating anywhere.
 */
import { z } from 'zod'
import { createTaskItem } from '@learning-hub/db/repos/tasks'
import {
  addSessionFollowup,
  addTutorSessionNote,
  decideSessionFollowup,
  followupsForLearner,
  followupsForTutor,
  listTutorSessionNotes,
} from '@learning-hub/db/repos/tutor-notes'
import {
  confirmSession,
  learnerRatingAggregate,
  rateSession,
  endSession,
  listSessionsFor,
  markSessionMissed,
  saveSessionNote,
  scheduleSession,
  sessionView,
  tutorRatingAggregate,
} from '@learning-hub/db/repos/tutor-sessions'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor' } as const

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
    action: z.literal('note-add'),
    alias,
    sessionId,
    body: z.string().max(2000),
  }),
  z.object({
    action: z.literal('followup-add'),
    alias,
    sessionId,
    title: z.string().trim().max(200),
    dueAt: z.number().int().positive().nullish(),
    link: z.string().trim().max(500).nullish(),
  }),
  z.object({
    action: z.literal('rate'),
    alias,
    sessionId,
    score: z.number().int().min(1).max(5),
    comment: z.string().max(300).nullish(),
  }),
  z.object({ action: z.literal('followup-accept'), alias, followupId: z.string().min(1).max(64) }),
  z.object({ action: z.literal('followup-decline'), alias, followupId: z.string().min(1).max(64) }),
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
  empty_note: 400,
  bad_title: 400,
  too_many_followups: 409,
  already_decided: 409,
  bad_score: 400,
  comment_too_long: 400,
  not_after_session: 409,
  edit_window_closed: 409,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `ts_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const who = await callerAlias(req)
  if (url.searchParams.get('ratings')) {
    // Only an aggregate leaves here, and only from the minimum count up (SOC-403 rule 5).
    return Response.json({
      ok: true,
      tutor: tutorRatingAggregate(who),
      learner: learnerRatingAggregate(who),
    })
  }
  const notesOf = url.searchParams.get('notes')
  if (notesOf) {
    const res = listTutorSessionNotes(notesOf, who)
    return res.ok
      ? Response.json({ ok: true, notes: res.notes })
      : Response.json(
          { ok: false, error: res.error.code },
          { status: STATUS[res.error.code] ?? 400 },
        )
  }
  const followupsOf = url.searchParams.get('followups')
  if (followupsOf) {
    // The same route answers both sides: the tutor's read never carries an outcome (SOC-404 rule 4).
    const asTutor = followupsForTutor(followupsOf, who)
    if (asTutor.ok) return Response.json({ ok: true, followups: asTutor.followups })
    const asLearner = followupsForLearner(followupsOf, who)
    return asLearner.ok
      ? Response.json({ ok: true, followups: asLearner.followups })
      : Response.json(
          { ok: false, error: asLearner.error.code },
          { status: STATUS[asLearner.error.code] ?? 400 },
        )
  }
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
  if (body.action === 'rate') {
    const res = rateSession({
      id: body.sessionId,
      by: body.alias,
      score: body.score,
      comment: body.comment ?? null,
      now,
    })
    return res.ok ? Response.json({ ok: true, ratedAt: res.ratedAt }) : fail(res.error)
  }
  if (body.action === 'note-add') {
    const res = addTutorSessionNote({
      id: newId().replace(/^ts_/, 'sn_'),
      sessionId: body.sessionId,
      author: body.alias,
      body: body.body,
      now,
    })
    return res.ok ? Response.json({ ok: true, noteId: res.id }) : fail(res.error)
  }
  if (body.action === 'followup-add') {
    const res = addSessionFollowup({
      id: newId().replace(/^ts_/, 'fu_'),
      sessionId: body.sessionId,
      tutor: body.alias,
      title: body.title,
      dueAt: body.dueAt ?? null,
      link: body.link ?? null,
      now,
    })
    return res.ok ? Response.json({ ok: true, followupId: res.id }) : fail(res.error)
  }
  if (body.action === 'followup-accept' || body.action === 'followup-decline') {
    const res = decideSessionFollowup({
      id: body.followupId,
      learner: body.alias,
      action: body.action === 'followup-accept' ? 'accept' : 'decline',
      now,
      createTask: ({ title, dueAt, link, sessionId }) =>
        createTaskItem({
          title,
          notes: `From tutoring session ${sessionId}${link ? ` · ${link}` : ''}`,
          ...(dueAt ? { due: new Date(dueAt).toISOString() } : {}),
        }).id,
    })
    return res.ok ? Response.json(res) : fail(res.error)
  }
  const res = endSession(body.sessionId, body.alias, body.forSafeguarding)
  return res.ok ? Response.json(res) : fail(res.error)
})
