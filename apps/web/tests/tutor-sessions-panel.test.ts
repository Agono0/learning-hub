/** Server render and helpers for the tutoring sessions panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { MISSED_WINDOW_MS } from '@learning-hub/core/tutoring'
import {
  SessionRow,
  TutorSessionsPanel,
  canOfferMissed,
  sessionErrorKey,
  type SessionView,
} from '../src/components/TutorSessionsPanel'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const session: SessionView = {
  id: 's1',
  role: 'learner',
  other: 'ann',
  course: 'Math',
  topic: 'Fractions',
  startsAt: Date.UTC(2026, 11, 1, 16, 0),
  endsAt: Date.UTC(2026, 11, 1, 16, 30),
  state: 'scheduled',
  reportFiled: false,
}

describe('sessionErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(sessionErrorKey('not_party')).toBe('l9.sessions.err.notParty')
    expect(sessionErrorKey('bad_time')).toBe('l9.sessions.err.badTime')
    expect(sessionErrorKey('cannot_mark_missed')).toBe('l9.sessions.err.cannotMiss')
    expect(sessionErrorKey('note_too_long')).toBe('l9.sessions.err.noteTooLong')
    expect(sessionErrorKey(undefined)).toBe('l9.sessions.err.generic')
  })
})

describe('canOfferMissed', () => {
  it('is true only just after the end time and only while not already missed', () => {
    const end = session.endsAt
    expect(canOfferMissed(session, end - 1, MISSED_WINDOW_MS)).toBe(false)
    expect(canOfferMissed(session, end + 1, MISSED_WINDOW_MS)).toBe(true)
    expect(canOfferMissed(session, end + MISSED_WINDOW_MS + 1, MISSED_WINDOW_MS)).toBe(false)
    expect(canOfferMissed({ ...session, state: 'missed' }, end + 1, MISSED_WINDOW_MS)).toBe(false)
  })
})

describe('SessionRow', () => {
  it('says who is tutoring whom, the times and the state, with no figure beside them', () => {
    const out = html(
      React.createElement(SessionRow, {
        session,
        t,
        locale: 'en',
        busy: false,
        onConfirm: () => {},
        onMissed: () => {},
        onNote: () => {},
        onEnd: () => {},
      }),
    )
    expect(out).toContain('ann is tutoring you')
    expect(out).toContain('Math · Fractions')
    expect(out).toContain('Scheduled')
    expect(out).toContain('Confirm')
    expect(out).toContain('Show this to the other person')
    expect(out).not.toMatch(/price|rating|\$/)
  })

  it('says a session the tutor stopped tutoring was cancelled, and holds nothing against the learner', () => {
    const out = html(
      React.createElement(SessionRow, {
        session: { ...session, state: 'cancelled', cancelledBy: 'tutor' },
        t,
        locale: 'en',
        busy: false,
        onConfirm: () => {},
        onMissed: () => {},
        onNote: () => {},
        onEnd: () => {},
      }),
    )
    expect(out).toContain('data-testid="session-cancelled-by-tutor"')
    expect(out).toContain('Your tutor stopped tutoring, so this session was cancelled')
    expect(out).toContain('Nothing is held against you')
    expect(out).not.toMatch(/price|rating|\$/)
  })

  it('does not claim a tutor cancellation on a session cancelled any other way', () => {
    const out = html(
      React.createElement(SessionRow, {
        session: { ...session, state: 'cancelled', cancelledBy: 'learner' },
        t,
        locale: 'en',
        busy: false,
        onConfirm: () => {},
        onMissed: () => {},
        onNote: () => {},
        onEnd: () => {},
      }),
    )
    expect(out).not.toContain('data-testid="session-cancelled-by-tutor"')
    expect(out).not.toContain('Your tutor stopped tutoring')
  })
})

describe('TutorSessionsPanel', () => {
  it('shows its intro and a real loading state', () => {
    const out = html(React.createElement(TutorSessionsPanel, { alias: 'bob' }))
    expect(out).toContain(en('l9.sessions.intro'))
    expect(out).toContain('Loading your sessions')
  })

  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(TutorSessionsPanel, { alias: 'bob', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('جلساتك')
  })
})
