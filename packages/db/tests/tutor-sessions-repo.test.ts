/** Tutoring session records (SOC-1104, SOC-1502). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MISSED_WINDOW_MS, SESSION_NOTE_MAX } from '@learning-hub/core/tutoring'
import {
  confirmSession,
  endSession,
  initDb,
  listSessionsFor,
  markSessionMissed,
  saveSessionNote,
  scheduleSession,
  sessionView,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-sess-')), 's.db') })
  setDb(db)
})

const START = 1_000_000
const END = START + 30 * 60_000

describe('scheduling', () => {
  it('refuses a bad time and the same person on both sides', () => {
    const base = { id: 'x', tutor: 'ann', learner: 'bob', course: 'Math', topic: null }
    expect(scheduleSession({ ...base, startsAt: END, endsAt: START }, 1)).toEqual({
      ok: false,
      error: { code: 'bad_time' },
    })
    expect(
      scheduleSession({ ...base, tutor: 'ann', learner: 'ann', startsAt: START, endsAt: END }, 1),
    ).toEqual({ ok: false, error: { code: 'same_person' } })
    expect(scheduleSession({ ...base, startsAt: Number.NaN, endsAt: END }, 1)).toEqual({
      ok: false,
      error: { code: 'bad_time' },
    })
  })

  it('lists a session for both sides with their own role and a scheduled state', () => {
    expect(
      scheduleSession(
        {
          id: 's1',
          tutor: 'ann',
          learner: 'bob',
          course: 'Math',
          topic: 'Fractions',
          startsAt: START,
          endsAt: END,
        },
        1,
      ),
    ).toEqual({ ok: true, id: 's1' })
    const asTutor = listSessionsFor('ann', START)[0]!
    expect(asTutor).toMatchObject({ id: 's1', role: 'tutor', other: 'bob', state: 'scheduled' })
    const asLearner = listSessionsFor('bob', START)[0]!
    expect(asLearner).toMatchObject({ role: 'learner', other: 'ann' })
    expect(listSessionsFor('someone', START)).toEqual([])
  })
})

describe('state', () => {
  it('is held once both sides confirm, and held by time when nobody marks it missed', () => {
    expect(confirmSession('s1', 'ann', START)).toEqual({ ok: true, state: 'scheduled' })
    expect(confirmSession('s1', 'bob', START)).toEqual({ ok: true, state: 'held' })
    expect(listSessionsFor('ann', END + 1)[0]!.state).toBe('held')
    expect(confirmSession('s1', 'stranger', START)).toEqual({
      ok: false,
      error: { code: 'not_party' },
    })
    expect(confirmSession('nope', 'ann', START)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
  })

  it('marks missed only after the end and inside the window, and then reads as missed', () => {
    scheduleSession(
      {
        id: 's2',
        tutor: 'ann',
        learner: 'cat',
        course: 'Physics',
        topic: null,
        startsAt: START,
        endsAt: END,
      },
      1,
    )
    expect(markSessionMissed('s2', 'ann', START)).toEqual({
      ok: false,
      error: { code: 'cannot_mark_missed' },
    })
    expect(markSessionMissed('s2', 'ann', END + 1_000)).toEqual({ ok: true })
    expect(listSessionsFor('cat', END + 2_000).find((s) => s.id === 's2')!.state).toBe('missed')
    expect(markSessionMissed('s2', 'cat', END + MISSED_WINDOW_MS + 1)).toEqual({
      ok: false,
      error: { code: 'cannot_mark_missed' },
    })
  })
})

describe('notes', () => {
  it('hides the other note until its author shares it', () => {
    expect(saveSessionNote('s2', 'ann', 'Bring the sheet', false)).toEqual({ ok: true })
    const hidden = sessionView('s2', 'cat', END + 1_000)!
    expect(hidden.notes).toEqual({ mine: '', theirs: null })
    expect(saveSessionNote('s2', 'ann', 'Bring the sheet', true)).toEqual({ ok: true })
    expect(sessionView('s2', 'cat', END + 1_000)!.notes.theirs).toBe('Bring the sheet')
    expect(sessionView('s2', 'ann', END + 1_000)!.notes.mine).toBe('Bring the sheet')
  })

  it('keeps a long note out and refuses a stranger', () => {
    expect(saveSessionNote('s2', 'ann', 'x'.repeat(SESSION_NOTE_MAX + 1), false)).toEqual({
      ok: false,
      error: { code: 'note_too_long' },
    })
    expect(saveSessionNote('s2', 'stranger', 'hi', false)).toEqual({
      ok: false,
      error: { code: 'not_party' },
    })
    expect(sessionView('s2', 'stranger', 1)).toBeNull()
  })
})

describe('ending', () => {
  it('records who ended it and whether it was for safeguarding', () => {
    expect(endSession('s2', 'cat', true)).toEqual({ ok: true })
    expect(listSessionsFor('ann', END + 1_000).find((s) => s.id === 's2')!.reportFiled).toBe(true)
  })
})
