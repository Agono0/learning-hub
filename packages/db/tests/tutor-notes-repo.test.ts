/** Session notes and follow-ups (SOC-404): nothing enters the planner before the learner accepts. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let N: typeof import('../src/repos/tutor-notes')
let db: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')

const NOW = Date.UTC(2026, 11, 20, 9, 0)
const SID = 's1'

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tnotes-')), 'a.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  schema = await import('../src/schema')
  for (const t of [
    schema.sessionNotes,
    schema.sessionFollowups,
    schema.tutorSessions,
    schema.tutorStopNotices,
    schema.tutorStops,
  ]) {
    db.delete(t).run()
  }
  db.insert(schema.tutorSessions)
    .values({
      id: SID,
      tutor: 'tom',
      learner: 'lee',
      course: 'Math',
      startsAt: NOW - 3_600_000,
      endsAt: NOW - 1_800_000,
      createdAt: NOW - 86_400_000,
    })
    .run()
  N = await import('../src/repos/tutor-notes')
})

const note = (body: string, author = 'tom', id = 'n1') =>
  N.addTutorSessionNote({ id, sessionId: SID, author, body, now: NOW }, db)

const followup = (id = 'f1', title = 'Practise fractions', tutor = 'tom') =>
  N.addSessionFollowup({ id, sessionId: SID, tutor, title, now: NOW }, db)

describe('session notes', () => {
  it('takes a note from either side and shows it to both', () => {
    expect(note('Bring the fractions sheet')).toEqual({ ok: true, id: 'n1' })
    const asTutor = N.listTutorSessionNotes(SID, 'tom', db)
    const asLearner = N.listTutorSessionNotes(SID, 'lee', db)
    expect(asTutor.ok && asTutor.notes[0]).toMatchObject({
      author: 'tom',
      body: 'Bring the fractions sheet',
    })
    expect(asLearner.ok && asLearner.notes).toHaveLength(1)
  })

  it('refuses an empty note, a note past the limit, and anyone outside the session', () => {
    expect(note('   ')).toEqual({ ok: false, error: { code: 'empty_note' } })
    expect(note('a'.repeat(1001))).toEqual({ ok: false, error: { code: 'note_too_long' } })
    expect(note('hi', 'zed')).toEqual({ ok: false, error: { code: 'not_party' } })
    expect(N.listTutorSessionNotes(SID, 'zed', db)).toEqual({
      ok: false,
      error: { code: 'not_party' },
    })
    expect(N.listTutorSessionNotes('missing', 'tom', db)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
  })
})

describe('follow-up proposals', () => {
  it('arrives as a proposal: no task id, and nothing is created yet', () => {
    const create = vi.fn()
    expect(followup()).toEqual({ ok: true, id: 'f1' })
    const rows = db.select().from(schema.sessionFollowups).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ state: 'proposed', taskId: null, learner: 'lee' })
    expect(create).not.toHaveBeenCalled()
  })

  it('is proposed by the tutor only, and at most three per session', () => {
    expect(followup('f1', 'One', 'lee')).toEqual({ ok: false, error: { code: 'not_party' } })
    expect(followup('f1')).toEqual({ ok: true, id: 'f1' })
    expect(followup('f2')).toEqual({ ok: true, id: 'f2' })
    expect(followup('f3')).toEqual({ ok: true, id: 'f3' })
    expect(followup('f4')).toEqual({ ok: false, error: { code: 'too_many_followups' } })
  })

  it('needs a title', () => {
    expect(followup('f1', '   ')).toEqual({ ok: false, error: { code: 'bad_title' } })
  })
})

describe('the tutor cannot see acceptance', () => {
  it('reads proposals with no state and no task id, before and after a decision', () => {
    followup()
    const before = N.followupsForTutor(SID, 'tom', db)
    expect(before.ok && before.followups[0]).toEqual({
      id: 'f1',
      title: 'Practise fractions',
      dueAt: null,
      link: null,
    })
    N.decideSessionFollowup(
      {
        id: 'f1',
        learner: 'lee',
        action: 'accept',
        now: NOW,
        createTask: () => 7,
      },
      db,
    )
    const after = N.followupsForTutor(SID, 'tom', db)
    expect(after.ok && after.followups[0]).toEqual({
      id: 'f1',
      title: 'Practise fractions',
      dueAt: null,
      link: null,
    })
    expect(JSON.stringify(after)).not.toContain('accepted')
    expect(JSON.stringify(after)).not.toContain('taskId')
  })
})

describe('deciding a follow-up', () => {
  it('accepting creates the task and keeps the session link on the row', () => {
    followup()
    const createTask = vi.fn(
      (_proposal: {
        title: string
        dueAt: number | null
        link: string | null
        sessionId: string
      }) => 99,
    )
    const res = N.decideSessionFollowup(
      { id: 'f1', learner: 'lee', action: 'accept', now: NOW, createTask },
      db,
    )
    expect(res).toEqual({ ok: true, state: 'accepted', taskId: 99 })
    expect(createTask).toHaveBeenCalledTimes(1)
    expect(createTask.mock.calls[0]![0]).toMatchObject({
      title: 'Practise fractions',
      sessionId: SID,
    })
    const row = db.select().from(schema.sessionFollowups).all()[0]
    expect(row).toMatchObject({ state: 'accepted', taskId: 99, sessionId: SID, decidedAt: NOW })
  })

  it('declining leaves no task and keeps declined as its own visible state', () => {
    followup()
    const createTask = vi.fn(
      (_proposal: {
        title: string
        dueAt: number | null
        link: string | null
        sessionId: string
      }) => 99,
    )
    const res = N.decideSessionFollowup(
      { id: 'f1', learner: 'lee', action: 'decline', now: NOW, createTask },
      db,
    )
    expect(res).toEqual({ ok: true, state: 'declined', taskId: null })
    expect(createTask).not.toHaveBeenCalled()
    const asLearner = N.followupsForLearner(SID, 'lee', db)
    expect(asLearner.ok && asLearner.followups[0]).toMatchObject({
      state: 'declined',
      taskId: null,
    })
  })

  it('answers once only, and only the learner answers', () => {
    followup()
    expect(
      N.decideSessionFollowup({ id: 'f1', learner: 'tom', action: 'accept', now: NOW }, db),
    ).toEqual({ ok: false, error: { code: 'not_party' } })
    N.decideSessionFollowup({ id: 'f1', learner: 'lee', action: 'decline', now: NOW }, db)
    expect(
      N.decideSessionFollowup({ id: 'f1', learner: 'lee', action: 'accept', now: NOW }, db),
    ).toEqual({ ok: false, error: { code: 'already_decided' } })
  })
})
