/** Server render and helpers for the tutor requests panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseNudge,
  IncomingRow,
  TutorRequestsPanel,
  askErrorKey,
  askErrorParams,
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
    expect(askErrorKey('paused')).toBe('l9.ask.err.paused')
    expect(askErrorKey('ask_limit')).toBe('l9.ask.err.askLimit')
    expect(askErrorKey(undefined)).toBe('l9.ask.err.generic')
  })
})

describe('CourseNudge', () => {
  it('shows the one line and a way to dismiss it, in both languages', () => {
    for (const locale of ['en', 'ar']) {
      const translator = createTranslator(locale)
      const view = { incoming: [], mine: [], nudge: true }
      const markup = html(React.createElement(CourseNudge, { view, t: translator }))
      expect(markup).toContain(translator.t('l9.ask.nudge'))
      expect(markup).toContain(translator.t('l9.ask.nudgeDismiss'))
      expect(markup).not.toContain('{')
    }
  })

  it('stays away when the server did not ask for it', () => {
    expect(html(React.createElement(CourseNudge, { view: null, t }))).toBe('')
    expect(html(React.createElement(CourseNudge, { view: { incoming: [], mine: [] }, t }))).toBe('')
  })
})

describe('askErrorParams', () => {
  const until = Date.UTC(2026, 11, 16, 9, 0)

  it('names the pause, the count and the date it lifts', () => {
    const params = askErrorParams({ code: 'paused', until, count: 3 }, 'en')
    expect(params?.count).toBe(3)
    expect(String(params?.until)).toContain('2026')
  })

  it('names the ask limit and when it resets', () => {
    const params = askErrorParams(
      { code: 'ask_limit', limit: 10, resetsAt: until, count: 10 },
      'en',
    )
    expect(params?.limit).toBe(10)
    expect(String(params?.resets)).toContain('2026')
  })

  it('adds nothing to a refusal that carries no numbers', () => {
    expect(askErrorParams({ code: 'expired' }, 'en')).toBeUndefined()
    expect(askErrorParams({ code: 'paused' }, 'en')).toBeUndefined()
    expect(askErrorParams(undefined, 'en')).toBeUndefined()
  })

  it('renders both limits in English and Arabic with no placeholder left', () => {
    const cases = [
      { code: 'paused', detail: { code: 'paused', until, count: 3 } },
      { code: 'ask_limit', detail: { code: 'ask_limit', limit: 10, resetsAt: until } },
    ]
    for (const locale of ['en', 'ar']) {
      const translator = createTranslator(locale)
      for (const one of cases) {
        const line = translator.t(askErrorKey(one.code), askErrorParams(one.detail, locale))
        expect(line).not.toContain('{')
        expect(line).not.toBe(askErrorKey(one.code))
      }
    }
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
