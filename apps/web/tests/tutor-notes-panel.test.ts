/** Server render of the notes panel pieces (SOC-404): the learner sees states, the tutor does not. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  FollowupList,
  NoteList,
  TutorNotesPanel,
  followupStateKey,
  noteErrorKey,
  type FollowupView,
} from '../src/components/TutorNotesPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

const proposed: FollowupView = {
  id: 'f1',
  title: 'Practise fractions',
  dueAt: null,
  link: null,
  state: 'proposed',
}

describe('noteErrorKey', () => {
  it('names each refusal and falls back plainly', () => {
    expect(noteErrorKey('empty_note')).toBe('l9.notes.err.empty')
    expect(noteErrorKey('note_too_long')).toBe('l9.notes.err.tooLong')
    expect(noteErrorKey('too_many_followups')).toBe('l9.notes.err.tooMany')
    expect(noteErrorKey('already_decided')).toBe('l9.notes.err.decided')
    expect(noteErrorKey(undefined)).toBe('l9.notes.err.generic')
  })
})

describe('followupStateKey', () => {
  it('gives declined its own wording rather than looking like a proposal', () => {
    expect(followupStateKey('proposed')).toBe('l9.notes.proposed')
    expect(followupStateKey('accepted')).toBe('l9.notes.accepted')
    expect(followupStateKey('declined')).toBe('l9.notes.declined')
  })
})

describe('NoteList', () => {
  it('says there is no note yet, and shows the body and author when there is one', () => {
    expect(html(React.createElement(NoteList, { notes: [], t }))).toContain(
      'No note on this session',
    )
    const out = html(
      React.createElement(NoteList, {
        notes: [{ id: 'n1', author: 'ann', body: 'Bring the sheet', createdAt: 0 }],
        t,
      }),
    )
    expect(out).toContain('Bring the sheet')
    expect(out).toContain('ann')
    expect(out).not.toMatch(/price|rating|\$/)
  })
})

describe('FollowupList', () => {
  const render = (role: 'tutor' | 'learner', followups: FollowupView[]) =>
    html(
      React.createElement(FollowupList, {
        followups,
        role,
        t,
        busy: false,
        onAccept: () => {},
        onDecline: () => {},
      }),
    )

  it('offers accept and decline to the learner on a proposal only', () => {
    const out = render('learner', [proposed])
    expect(out).toContain('Practise fractions')
    expect(out).toContain('Add to my plan')
    expect(out).toContain('No thanks')
    expect(out).toContain('Waiting for your answer')
  })

  it('shows a declined proposal as declined and offers no buttons', () => {
    const out = render('learner', [{ ...proposed, state: 'declined' }])
    expect(out).toContain('Declined')
    expect(out).not.toContain('Add to my plan')
  })

  it('shows the tutor the proposal with no state, no buttons and the delivery line', () => {
    const out = render('tutor', [{ ...proposed, state: 'accepted' }])
    expect(out).toContain('Practise fractions')
    expect(out).toContain('data-testid="tutor-cannot-see-acceptance"')
    expect(out).toContain('You will not see whether it was accepted')
    expect(out).not.toContain('data-testid="followup-state"')
    expect(out).not.toContain('In your plan')
    expect(out).not.toContain('Accepted')
    expect(out).not.toContain('Declined')
    expect(out).not.toContain('Add to my plan')
  })
})

describe('TutorNotesPanel', () => {
  it('shows its intro and a real loading state', () => {
    const out = html(React.createElement(TutorNotesPanel, { sessionId: 's1', role: 'tutor' }))
    expect(out).toContain('Session notes and follow-ups')
    expect(out).toContain('Loading the notes')
  })

  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(TutorNotesPanel, { sessionId: 's1', role: 'learner', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('ملاحظات الجلسة')
  })
})
