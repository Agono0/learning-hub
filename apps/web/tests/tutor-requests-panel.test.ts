/** Server render and helpers for the tutor requests panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  IncomingRow,
  TutorRequestsPanel,
  askErrorKey,
  rangeFromInputs,
  type RequestView,
} from '../src/components/TutorRequestsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const request: RequestView = {
  id: 'tr_1',
  learner: 'ann',
  tutor: 'tom',
  course: 'Math',
  topic: 'Fractions',
  rangeStart: Date.UTC(2026, 11, 2, 16, 0),
  rangeEnd: Date.UTC(2026, 11, 2, 17, 0),
  mode: 'single',
  state: 'pending',
  declineReason: null,
  createdAt: Date.UTC(2026, 11, 1, 9, 0),
}

describe('askErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(askErrorKey('not_tutor')).toBe('l9.ask.err.notTutor')
    expect(askErrorKey('already_answered')).toBe('l9.ask.err.alreadyAnswered')
    expect(askErrorKey('expired')).toBe('l9.ask.err.expired')
    expect(askErrorKey('declined_twice')).toBe('l9.ask.err.declinedTwice')
    expect(askErrorKey(undefined)).toBe('l9.ask.err.generic')
  })
})

describe('rangeFromInputs', () => {
  it('turns the picked times into milliseconds', () => {
    const { start, end } = rangeFromInputs('2026-12-02T16:00', '2026-12-02T17:00')
    expect(end - start).toBe(3_600_000)
  })
})

describe('IncomingRow', () => {
  it('shows the course and topic, and offers accept and decline with a reason', () => {
    const out = html(
      React.createElement(IncomingRow, {
        request,
        t,
        reason: 'busy',
        busy: false,
        onReason: () => {},
        onAnswer: () => {},
      }),
    )
    expect(out).toContain('Math')
    expect(out).toContain('Fractions')
    expect(out).toContain(t.t('l9.ask.accept'))
    expect(out).toContain(t.t('l9.ask.decline'))
    expect(out).toContain(t.t('l9.ask.reason.busy'))
  })
})

describe('TutorRequestsPanel', () => {
  it('shows a real loading state', () => {
    const out = html(React.createElement(TutorRequestsPanel, { alias: 'ann' }))
    expect(out).toContain(t.t('l9.ask.title'))
    expect(out).toContain(t.t('l9.ask.loading'))
  })

  it('mirrors for Arabic', () => {
    const out = html(React.createElement(TutorRequestsPanel, { alias: 'ann', locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
  })
})
